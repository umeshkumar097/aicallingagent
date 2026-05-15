import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { PLAN_LIMITS } from '@aiclex/shared';
import Razorpay from 'razorpay';
import crypto from 'crypto';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private razorpay: Razorpay;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const keyId = this.configService.get<string>('razorpay.keyId');
    const keySecret = this.configService.get<string>('razorpay.keySecret');
    if (keyId && keySecret) {
      this.razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    }
  }

  async getPlans() {
    return PLAN_LIMITS;
  }

  async getSubscription(orgId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId: orgId },
    });
    if (!subscription) throw new NotFoundException('No subscription found');
    return subscription;
  }

  async createSubscription(orgId: string, dto: CreateSubscriptionDto) {
    const existing = await this.prisma.subscription.findUnique({
      where: { organizationId: orgId },
    });

    const limits = PLAN_LIMITS[dto.planType as keyof typeof PLAN_LIMITS];
    if (!limits) throw new BadRequestException('Invalid plan type');

    let razorpaySubscriptionId: string | null = dto.razorpaySubscriptionId || null;
    let razorpayOrderId: string | null = null;

    if (this.razorpay && !dto.razorpayPaymentId && !dto.razorpaySubscriptionId) {
      try {
        const order = await this.razorpay.orders.create({
          amount: limits.price * 100,
          currency: 'INR',
          receipt: `sub_${orgId}_${Date.now()}`,
          notes: { organizationId: orgId, planType: dto.planType },
        });
        razorpayOrderId = order.id;
      } catch (err) {
        this.logger.error('Razorpay order creation failed', err);
      }
    }

    if (existing) {
      const updated = await this.prisma.subscription.update({
        where: { organizationId: orgId },
        data: {
          planType: dto.planType as any,
          status: dto.razorpayPaymentId ? 'ACTIVE' as const : 'TRIAL' as const,
          razorpaySubscriptionId,
          razorpayOrderId,
          aiMinutesLimit: limits.aiMinutes,
          whatsappMessagesLimit: limits.whatsappMessages,
          teamMembersLimit: limits.teamMembers,
          leadsLimit: limits.leads,
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      if (dto.razorpayPaymentId) {
        await this.createInvoice(updated.id, limits.price, dto.razorpayPaymentId);
      }

      return updated;
    }

    const subscription = await this.prisma.subscription.create({
      data: {
        organizationId: orgId,
        planType: dto.planType as any,
        status: dto.razorpayPaymentId ? 'ACTIVE' as const : 'TRIAL' as const,
        razorpaySubscriptionId,
        razorpayOrderId,
        aiMinutesLimit: limits.aiMinutes,
        whatsappMessagesLimit: limits.whatsappMessages,
        teamMembersLimit: limits.teamMembers,
        leadsLimit: limits.leads,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    if (dto.razorpayPaymentId) {
      await this.createInvoice(subscription.id, limits.price, dto.razorpayPaymentId);
    }

    return subscription;
  }

  async cancelSubscription(orgId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId: orgId },
    });
    if (!subscription) throw new NotFoundException('No subscription found');

    if (subscription.razorpaySubscriptionId && this.razorpay) {
      try {
        await this.razorpay.subscriptions.cancel(subscription.razorpaySubscriptionId);
      } catch (err) {
        this.logger.error('Razorpay cancel failed', err);
      }
    }

    return this.prisma.subscription.update({
      where: { organizationId: orgId },
      data: { status: 'CANCELLED' },
    });
  }

  async upgradeSubscription(orgId: string, dto: CreateSubscriptionDto) {
    const existing = await this.prisma.subscription.findUnique({
      where: { organizationId: orgId },
    });
    if (!existing) throw new NotFoundException('No subscription found');

    const limits = PLAN_LIMITS[dto.planType as keyof typeof PLAN_LIMITS];
    if (!limits) throw new BadRequestException('Invalid plan type');

    const updated = await this.prisma.subscription.update({
      where: { organizationId: orgId },
      data: {
        planType: dto.planType as any,
        razorpaySubscriptionId: dto.razorpayPaymentId || undefined,
        aiMinutesLimit: limits.aiMinutes,
        whatsappMessagesLimit: limits.whatsappMessages,
        teamMembersLimit: limits.teamMembers,
        leadsLimit: limits.leads,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    if (dto.razorpayPaymentId) {
      const priceDiff = limits.price - PLAN_LIMITS[existing.planType as keyof typeof PLAN_LIMITS].price;
      if (priceDiff > 0) {
        await this.createInvoice(updated.id, priceDiff, dto.razorpayPaymentId);
      }
    }

    return updated;
  }

  async getInvoices(orgId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId: orgId },
    });
    if (!subscription) return { data: [] };

    const invoices = await this.prisma.invoice.findMany({
      where: { subscriptionId: subscription.id },
      orderBy: { createdAt: 'desc' },
    });

    return { data: invoices };
  }

  async handleRazorpayWebhook(body: any, signature: string) {
    const webhookSecret = this.configService.get<string>('razorpay.webhookSecret');
    if (!webhookSecret) throw new BadRequestException('Webhook not configured');

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(body))
      .digest('hex');

    if (signature !== expectedSignature) {
      throw new BadRequestException('Invalid webhook signature');
    }

    const event = body.event;
    const payload = body.payload;

    this.logger.log(`Razorpay webhook: ${event}`);

    if (event === 'payment.captured' || event === 'order.paid') {
      const payment = payload.payment?.entity;
      if (payment) {
        const orgId = payment.notes?.organizationId;
        if (orgId) {
          const subscription = await this.prisma.subscription.findUnique({
            where: { organizationId: orgId },
          });
          if (subscription) {
            await this.prisma.subscription.update({
              where: { organizationId: orgId },
              data: { status: 'ACTIVE' },
            });
            await this.createInvoice(
              subscription.id,
              (payment.amount || 0) / 100,
              payment.id,
            );
          }
        }
      }
    }

    if (event === 'subscription.charged') {
      const sub = payload.subscription?.entity;
      if (sub) {
        await this.prisma.subscription.updateMany({
          where: { razorpaySubscriptionId: sub.id },
          data: { status: 'ACTIVE' },
        });
      }
    }

    if (event === 'subscription.cancelled') {
      const sub = payload.subscription?.entity;
      if (sub) {
        await this.prisma.subscription.updateMany({
          where: { razorpaySubscriptionId: sub.id },
          data: { status: 'CANCELLED' },
        });
      }
    }

    return { status: 'processed', event };
  }

  async saveGstDetails(orgId: string, dto: { gstNumber: string; billingAddress?: string }) {
    return this.prisma.organization.update({
      where: { id: orgId },
      data: {
        gstNumber: dto.gstNumber,
        address: dto.billingAddress,
      },
    });
  }

  private async createInvoice(subscriptionId: string, amount: number, razorpayPaymentId: string) {
    const count = await this.prisma.invoice.count();
    const invoiceNumber = `INV-${String(count + 1).padStart(5, '0')}`;
    const gstRate = 0.18;
    const gstAmount = Math.round(amount * gstRate * 100) / 100;

    return this.prisma.invoice.create({
      data: {
        invoiceNumber,
        amount,
        gstAmount,
        totalAmount: amount + gstAmount,
        status: 'SUCCEEDED',
        razorpayPaymentId,
        paidAt: new Date(),
        subscriptionId,
      },
    });
  }
}
