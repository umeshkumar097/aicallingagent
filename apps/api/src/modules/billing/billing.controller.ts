import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Headers,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { BillingService } from './billing.service';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('billing')
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Public()
  @Get('plans')
  getPlans() {
    return this.billingService.getPlans();
  }

  @UseGuards(JwtAuthGuard)
  @Get('subscription')
  getSubscription(@CurrentUser('organizationId') orgId: string) {
    return this.billingService.getSubscription(orgId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('subscription/create')
  createSubscription(
    @CurrentUser('organizationId') orgId: string,
    @Body() dto: CreateSubscriptionDto,
  ) {
    return this.billingService.createSubscription(orgId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('subscription/cancel')
  cancelSubscription(@CurrentUser('organizationId') orgId: string) {
    return this.billingService.cancelSubscription(orgId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('subscription/upgrade')
  upgradeSubscription(
    @CurrentUser('organizationId') orgId: string,
    @Body() dto: CreateSubscriptionDto,
  ) {
    return this.billingService.upgradeSubscription(orgId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('invoices')
  getInvoices(@CurrentUser('organizationId') orgId: string) {
    return this.billingService.getInvoices(orgId);
  }

  @Public()
  @Post('razorpay-webhook')
  @HttpCode(HttpStatus.OK)
  handleRazorpayWebhook(
    @Body() body: any,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    return this.billingService.handleRazorpayWebhook(body, signature);
  }

  @UseGuards(JwtAuthGuard)
  @Post('gst-details')
  saveGstDetails(
    @CurrentUser('organizationId') orgId: string,
    @Body() dto: { gstNumber: string; billingAddress?: string },
  ) {
    return this.billingService.saveGstDetails(orgId, dto);
  }
}
