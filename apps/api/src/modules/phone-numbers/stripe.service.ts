import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);
  private stripe: any;

  constructor(private configService: ConfigService) {
    const secretKey = this.configService.get<string>('stripe.secretKey');
    if (!secretKey) {
      this.logger.warn('Stripe secret key not configured, payment disabled');
      return;
    }
    try {
      this.stripe = new Stripe(secretKey);
    } catch (e) {
      this.logger.warn('Failed to initialize Stripe, payment disabled');
    }
  }

  async createPaymentIntent(amount: number, metadata: Record<string, string>) {
    if (!this.stripe) throw new Error('Stripe not configured');
    return this.stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'inr',
      metadata,
    });
  }

  async retrievePaymentIntent(paymentIntentId: string) {
    if (!this.stripe) throw new Error('Stripe not configured');
    return this.stripe.paymentIntents.retrieve(paymentIntentId);
  }

  async constructWebhookEvent(payload: Buffer, signature: string) {
    if (!this.stripe) throw new Error('Stripe not configured');
    const webhookSecret = this.configService.get<string>('stripe.webhookSecret');
    if (!webhookSecret) throw new Error('Stripe webhook secret not configured');
    return this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  }

  getPublishableKey(): string | null {
    return this.configService.get<string>('stripe.publishableKey') || null;
  }
}
