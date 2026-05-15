import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, Headers, Req } from '@nestjs/common';
import { PhoneNumbersService } from './phone-numbers.service';
import { StripeService } from './stripe.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Request } from 'express';

@UseGuards(JwtAuthGuard)
@Controller('phone-numbers')
export class PhoneNumbersController {
  constructor(
    private phoneNumbersService: PhoneNumbersService,
    private stripeService: StripeService,
  ) {}

  @Get()
  getMyNumbers(@CurrentUser('organizationId') orgId: string) {
    return this.phoneNumbersService.getMyNumbers(orgId);
  }

  @Get('search')
  searchAvailable(
    @Query('country') country: string = 'IN',
    @Query('pattern') pattern?: string,
    @Query('region') region?: string,
  ) {
    return this.phoneNumbersService.searchAvailable({ country, pattern, region });
  }

  @Post('create-payment')
  createPayment(
    @CurrentUser('organizationId') orgId: string,
    @Body('number') number: string,
    @Body('provider') provider: string = 'plivo',
  ) {
    return this.phoneNumbersService.createPayment(orgId, number, provider);
  }

  @Post('purchase')
  purchaseNumber(
    @CurrentUser('organizationId') orgId: string,
    @Body('number') number: string,
    @Body('provider') provider: string = 'plivo',
    @Body('paymentIntentId') paymentIntentId?: string,
  ) {
    return this.phoneNumbersService.purchaseNumber(orgId, provider, number, paymentIntentId);
  }

  @Post('assign-agent')
  assignAgent(
    @CurrentUser('organizationId') orgId: string,
    @Body('phoneNumberId') phoneNumberId: string,
    @Body('agentId') agentId: string,
  ) {
    return this.phoneNumbersService.assignAgent(orgId, phoneNumberId, agentId);
  }

  @Delete(':id')
  releaseNumber(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.phoneNumbersService.releaseNumber(orgId, id);
  }

  @Post(':id/renew')
  renewNumber(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.phoneNumbersService.renewNumber(orgId, id);
  }

  @Get('pricing')
  getPricing() {
    return this.phoneNumbersService.getPricing();
  }

  @Get('stripe-key')
  getStripeKey() {
    return { publishableKey: this.stripeService.getPublishableKey() };
  }
}

@Controller('phone-numbers/webhook')
export class PhoneNumbersWebhookController {
  constructor(private phoneNumbersService: PhoneNumbersService) {}

  @Post('stripe')
  async handleStripeWebhook(
    @Req() req: Request,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.phoneNumbersService.handleStripeWebhook(req.body, signature);
  }
}
