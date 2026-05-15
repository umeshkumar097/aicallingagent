import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PhoneNumbersController, PhoneNumbersWebhookController } from './phone-numbers.controller';
import { PhoneNumbersService } from './phone-numbers.service';
import { PhoneRenewalService } from './phone-renewal.service';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { PlivoProvider } from './providers/plivo.provider';
import { ProviderFactory } from './providers/provider-factory.service';
import { StripeService } from './stripe.service';
import { DocumentValidatorService } from './services/document-validator.service';
import { PlivoWebhookController } from './plivo-webhook.controller';
import { WalletModule } from '../wallet/wallet.module';
import { CallsModule } from '../calls/calls.module';

@Module({
  imports: [WalletModule, CallsModule, ScheduleModule.forRoot()],
  controllers: [PhoneNumbersController, KycController, PhoneNumbersWebhookController, PlivoWebhookController],
  providers: [PhoneNumbersService, PhoneRenewalService, KycService, PlivoProvider, ProviderFactory, StripeService, DocumentValidatorService],
  exports: [PhoneNumbersService, KycService, PlivoProvider, ProviderFactory, StripeService],
})
export class PhoneNumbersModule {}
