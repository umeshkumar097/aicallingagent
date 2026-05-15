import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { StripeService } from '../phone-numbers/stripe.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(
    private walletService: WalletService,
    private stripeService: StripeService,
  ) {}

  @Get()
  getBalance(@CurrentUser('organizationId') orgId: string) {
    return this.walletService.getBalance(orgId);
  }

  @Post('create-topup')
  async createTopUp(
    @CurrentUser('organizationId') orgId: string,
    @Body('amount') amount: number,
  ) {
    const pi = await this.stripeService.createPaymentIntent(amount, {
      orgId,
      purpose: 'wallet-topup',
    });
    return { clientSecret: pi.client_secret, amount, paymentIntentId: pi.id };
  }

  @Post('confirm-topup')
  async confirmTopUp(
    @CurrentUser('organizationId') orgId: string,
    @Body('paymentIntentId') paymentIntentId: string,
  ) {
    const pi = await this.stripeService.retrievePaymentIntent(paymentIntentId);
    if (pi.status !== 'succeeded') throw new Error('Payment not completed');

    const amount = pi.amount / 100;
    return this.walletService.addFunds(orgId, amount, 'stripe', paymentIntentId);
  }

  @Get('transactions')
  getTransactions(@CurrentUser('organizationId') orgId: string) {
    return this.walletService.getTransactions(orgId);
  }

  @Post('auto-renew')
  setAutoRenew(
    @CurrentUser('organizationId') orgId: string,
    @Body('autoRenew') autoRenew: boolean,
  ) {
    return this.walletService.setAutoRenew(orgId, autoRenew);
  }
}
