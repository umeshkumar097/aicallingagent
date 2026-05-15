import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private prisma: PrismaService) {}

  async getUsers(query?: { page?: number; limit?: number; search?: string; role?: string }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query?.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search } },
      ];
    }
    if (query?.role) where.role = query.role;

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          organization: { select: { id: true, name: true } },
          _count: { select: { assignedLeads: true, calls: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: data.map(({ passwordHash, ...u }) => u),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async updateUser(userId: string, dto: { isActive?: boolean; role?: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        isActive: dto.isActive,
        role: dto.role as any,
      },
    });

    const { passwordHash, ...profile } = updated;
    return profile;
  }

  async getAllSubscriptions(query?: { page?: number; limit?: number; status?: string }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query?.status) where.status = query.status;

    const [data, total] = await Promise.all([
      this.prisma.subscription.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          organization: { select: { id: true, name: true, email: true } },
        },
      }),
      this.prisma.subscription.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getRevenue() {
    const [totalInvoices, paidInvoices, failedInvoices, monthlyRevenue, planDistribution] =
      await Promise.all([
        this.prisma.invoice.aggregate({
          _sum: { totalAmount: true },
          _count: { id: true },
        }),
        this.prisma.invoice.aggregate({
          where: { status: 'SUCCEEDED' },
          _sum: { totalAmount: true },
          _count: { id: true },
        }),
        this.prisma.invoice.aggregate({
          where: { status: 'FAILED' },
          _sum: { totalAmount: true },
          _count: { id: true },
        }),
        this.prisma.invoice.groupBy({
          by: ['createdAt'],
          where: {
            status: 'SUCCEEDED',
            createdAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
          },
          _sum: { totalAmount: true },
        }),
        this.prisma.subscription.groupBy({
          by: ['planType'],
          _count: { id: true },
        }),
      ]);

    const monthlyMap = new Map<string, number>();
    monthlyRevenue.forEach((r) => {
      const key = r.createdAt.toISOString().split('T')[0].slice(0, 7);
      monthlyMap.set(key, (monthlyMap.get(key) || 0) + (r._sum.totalAmount || 0));
    });

    return {
      totalRevenue: totalInvoices._sum.totalAmount || 0,
      totalInvoices: totalInvoices._count.id,
      paidRevenue: paidInvoices._sum.totalAmount || 0,
      paidInvoices: paidInvoices._count.id,
      failedRevenue: failedInvoices._sum.totalAmount || 0,
      failedInvoices: failedInvoices._count.id,
      monthlyTrend: Array.from(monthlyMap.entries()).map(([month, amount]) => ({
        month,
        amount,
      })),
      planDistribution,
    };
  }

  async getUsage(query?: { page?: number; limit?: number }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.subscription.findMany({
        skip,
        take: limit,
        orderBy: { aiMinutesUsed: 'desc' },
        include: {
          organization: { select: { id: true, name: true } },
        },
      }),
      this.prisma.subscription.count(),
    ]);

    return {
      data: data.map((s) => ({
        organization: s.organization,
        aiMinutesUsed: s.aiMinutesUsed,
        aiMinutesLimit: s.aiMinutesLimit,
        aiUsagePercent: s.aiMinutesLimit > 0
          ? Math.round((s.aiMinutesUsed / s.aiMinutesLimit) * 100)
          : 0,
        whatsappMessagesUsed: s.whatsappMessagesUsed,
        whatsappMessagesLimit: s.whatsappMessagesLimit,
        waUsagePercent: s.whatsappMessagesLimit > 0
          ? Math.round((s.whatsappMessagesUsed / s.whatsappMessagesLimit) * 100)
          : 0,
        planType: s.planType,
      })),
      meta: { total, page, limit },
    };
  }

  async getAuditLogs(query?: { page?: number; limit?: number; action?: string; userId?: string }) {
    const page = query?.page || 1;
    const limit = query?.limit || 50;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query?.action) where.action = { contains: query.action, mode: 'insensitive' };
    if (query?.userId) where.userId = query.userId;

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async updateSystemSettings(dto: Record<string, any>) {
    const allowedKeys = ['defaultCallProvider', 'maxOtpAttempts', 'maintenanceMode'];
    const updates: Record<string, any> = {};
    for (const key of Object.keys(dto)) {
      if (allowedKeys.includes(key)) updates[key] = dto[key];
    }
    return { updated: updates };
  }

  async getWallets(query?: { page?: number; limit?: number; search?: string }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query?.search) {
      where.organization = {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { companyName: { contains: query.search, mode: 'insensitive' } },
        ],
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.wallet.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          organization: { select: { id: true, name: true, companyName: true, email: true } },
          transactions: { take: 5, orderBy: { createdAt: 'desc' }, select: { amount: true, type: true, description: true, createdAt: true } },
        },
      }),
      this.prisma.wallet.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getAllKyc(query?: { page?: number; limit?: number; status?: string }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query?.status) where.status = query.status;

    const [data, total] = await Promise.all([
      this.prisma.kycDocument.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          organization: { select: { id: true, name: true, companyName: true, email: true } },
          numbers: { select: { id: true, number: true } },
        },
      }),
      this.prisma.kycDocument.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async reviewKyc(id: string, status: 'APPROVED' | 'REJECTED', notes?: string) {
    const kyc = await this.prisma.kycDocument.findUnique({ where: { id } });
    if (!kyc) throw new NotFoundException('KYC not found');

    return this.prisma.kycDocument.update({
      where: { id },
      data: { status, notes, reviewedAt: new Date() },
    });
  }

  async addWalletFunds(orgId: string, amount: number, note?: string) {
    let wallet = await this.prisma.wallet.findUnique({ where: { organizationId: orgId } });
    if (!wallet) {
      wallet = await this.prisma.wallet.create({ data: { organizationId: orgId } });
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: amount } },
      }),
      this.prisma.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount,
          type: 'CREDIT',
          description: note || `Admin added ₹${amount}`,
          status: 'COMPLETED',
        },
      }),
    ]);

    return updated;
  }
}
