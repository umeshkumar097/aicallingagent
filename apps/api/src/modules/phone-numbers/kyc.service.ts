import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { KycStatus } from '@prisma/client';

@Injectable()
export class KycService {
  private readonly logger = new Logger(KycService.name);

  constructor(private prisma: PrismaService) {}

  async getStatus(orgId: string): Promise<{ status: KycStatus; kyc?: any }> {
    const kyc = await this.prisma.kycDocument.findFirst({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
    return {
      status: kyc?.status || 'NOT_SUBMITTED',
      kyc: kyc || null,
    };
  }

  async submit(orgId: string, data: {
    businessName: string;
    businessType?: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    gstin?: string;
    pan?: string;
    documentUrl?: string;
    businessDocumentUrl?: string;
  }, role?: string) {
    const existing = await this.prisma.kycDocument.findFirst({
      where: { organizationId: orgId, status: 'PENDING' },
    });
    if (existing) {
      throw new Error('KYC already submitted and pending review');
    }

    const isAdmin = role === 'ADMIN';
    const status = isAdmin ? 'APPROVED' : 'PENDING';

    return this.prisma.kycDocument.create({
      data: {
        ...data,
        organizationId: orgId,
        status,
        reviewedAt: isAdmin ? new Date() : null,
      },
    });
  }

  async review(id: string, orgId: string, status: 'APPROVED' | 'REJECTED', notes?: string) {
    const kyc = await this.prisma.kycDocument.findFirst({
      where: { id, organizationId: orgId },
    });
    if (!kyc) throw new NotFoundException('KYC not found');

    return this.prisma.kycDocument.update({
      where: { id },
      data: { status, notes, reviewedAt: new Date() },
    });
  }

  async getHistory(orgId: string) {
    return this.prisma.kycDocument.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
  }
}