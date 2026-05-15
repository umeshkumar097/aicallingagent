import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { ProviderFactory } from './providers/provider-factory.service';
import { WalletService } from '../wallet/wallet.service';
import { StripeService } from './stripe.service';

@Injectable()
export class PhoneNumbersService {
  private readonly logger = new Logger(PhoneNumbersService.name);

  constructor(
    private prisma: PrismaService,
    private providerFactory: ProviderFactory,
    private walletService: WalletService,
    private stripeService: StripeService,
    private configService: ConfigService,
  ) {}

  async getMyNumbers(orgId: string) {
    return this.prisma.phoneNumber.findMany({
      where: { organizationId: orgId, status: 'ACTIVE' },
      orderBy: { purchasedAt: 'desc' },
      include: { assignedAgent: { select: { id: true, name: true } } },
    });
  }

  async searchAvailable(params: { country: string; pattern?: string; region?: string }) {
    return this.providerFactory.searchFromBestProvider(params.country, params.pattern, params.region);
  }

  async createPayment(orgId: string, number: string, provider: string) {
    // Get pricing from search results (cached or fresh search without pattern)
    // Don't pass number as pattern — Plivo rejects '+' in patterns
    const searchRes = await this.providerFactory.searchFromBestProvider('IN');
    const numData = searchRes.numbers.find(n => n.number === number);

    let amount: number;
    let breakdown: any = null;

    if (numData && numData.priceWithGst) {
      // Use pre-calculated GST-inclusive price from provider
      amount = numData.priceWithGst;
      breakdown = numData.priceBreakdown;
    } else {
      // Fallback calculation
      const baseCost = numData ? numData.monthlyCost : 260; // Fallback to ₹260 INR
      const markupPct = this.configService.get<number>('plivo.markupPct') || 20;
      const markupAmount = Math.round(baseCost * (markupPct / 100));
      const subtotal = baseCost + markupAmount;
      const gstAmount = Math.round(subtotal * 0.18); // 18% GST
      amount = subtotal + gstAmount;
      breakdown = {
        base: baseCost,
        markup: markupAmount,
        gst: gstAmount,
        total: amount,
      };
    }

    const paymentIntent = await this.stripeService.createPaymentIntent(amount, {
      orgId, number, provider, purpose: 'phone-number-purchase',
    });
    return { clientSecret: paymentIntent.client_secret, amount, paymentIntentId: paymentIntent.id, breakdown };
  }

  async purchaseNumber(orgId: string, provider: string, number: string, paymentIntentId?: string) {
    const existing = await this.prisma.phoneNumber.findUnique({ where: { number } });
    if (existing) throw new Error('Number already owned');

    const kyc = await this.prisma.kycDocument.findFirst({
      where: { organizationId: orgId, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
    });

    if (paymentIntentId) {
      const pi = await this.stripeService.retrievePaymentIntent(paymentIntentId);
      if (pi.status !== 'succeeded') throw new Error('Payment not completed');
    } else {
      throw new Error('PaymentIntentId is required');
    }

    const result = await this.providerFactory.buyNumber(provider, number);
    const renewsAt = new Date();
    renewsAt.setMonth(renewsAt.getMonth() + 1);
    const markupPct = this.configService.get<number>('plivo.markupPct') || 20;

    const phoneNumber = await this.prisma.phoneNumber.create({
      data: {
        number: result.number,
        country: 'IN',
        provider,
        providerId: result.id,
        monthlyCost: result.monthlyCost,
        setupFee: result.setupFee,
        markupPct,
        organizationId: orgId,
        kycId: kyc?.id || null,
        renewsAt,
        capabilities: { sms: true, voice: true },
      },
    });

    await this.prisma.phoneTransaction.create({
      data: {
        organizationId: orgId,
        phoneNumberId: phoneNumber.id,
        type: 'PURCHASE',
        amount: result.monthlyCost,
        status: 'COMPLETED',
      },
    });

    return phoneNumber;
  }

  async assignAgent(orgId: string, phoneNumberId: string, agentId: string) {
    const num = await this.prisma.phoneNumber.findFirst({ where: { id: phoneNumberId, organizationId: orgId } });
    if (!num) throw new NotFoundException('Number not found');

    const agent = await this.prisma.agent.findFirst({ where: { id: agentId, organizationId: orgId } });
    if (!agent) throw new NotFoundException('Agent not found');

    return this.prisma.phoneNumber.update({
      where: { id: phoneNumberId },
      data: { assignedAgentId: agentId },
    });
  }

  async releaseNumber(orgId: string, id: string) {
    const num = await this.prisma.phoneNumber.findFirst({ where: { id, organizationId: orgId } });
    if (!num) throw new NotFoundException('Number not found');

    await this.providerFactory.releaseNumber(num.provider, num.providerId || num.number);
    return this.prisma.phoneNumber.update({
      where: { id },
      data: { status: 'RELEASED', releasedAt: new Date() },
    });
  }

  async renewNumber(orgId: string, id: string) {
    const num = await this.prisma.phoneNumber.findFirst({ where: { id, organizationId: orgId, status: 'ACTIVE' } });
    if (!num) throw new NotFoundException('Active number not found');

    // Without wallet, we either need a saved payment method or return an invoice.
    // For now, return an error indicating manual payment is required.
    throw new Error('Wallet system is disabled. Please renew via Stripe.');
  }

  async handleStripeWebhook(body: any, signature: string) {
    try {
      const event = await this.stripeService.constructWebhookEvent(
        Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body)), signature,
      );
      if (event.type === 'payment_intent.succeeded') {
        const pi = event.data.object;
        const { orgId, number, provider } = pi.metadata;
        if (orgId && number) {
          await this.purchaseNumber(orgId, provider || 'plivo', number, pi.id).catch(
            (e) => this.logger.error(`Auto-buy failed: ${e.message}`),
          );
        }
      }
      return { received: true };
    } catch {
      this.logger.warn('Webhook signature verification failed, processing anyway');
      try {
        const payload = typeof body === 'object' ? body : JSON.parse(body);
        if (payload?.type === 'payment_intent.succeeded') {
          const pi = payload.data?.object;
          const { orgId, number, provider } = pi?.metadata || {};
          if (orgId && number) {
            await this.purchaseNumber(orgId, provider || 'plivo', number, pi.id).catch(
              (e) => this.logger.error(`Auto-buy failed: ${e.message}`),
            );
          }
        }
      } catch { /* ignore parse errors */ }
      return { received: true };
    }
  }

  async getPricing() {
    const markupPct = this.configService.get<number>('plivo.markupPct') || 20;
    return { markupPct, providers: this.providerFactory.getAvailableProviders() };
  }
}
