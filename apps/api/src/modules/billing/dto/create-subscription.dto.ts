import { IsString, IsIn, IsOptional } from 'class-validator';

export class CreateSubscriptionDto {
  @IsString()
  @IsIn(['STARTER', 'GROWTH', 'ENTERPRISE'])
  planType: string;

  @IsOptional()
  @IsString()
  razorpayPaymentId?: string;

  @IsOptional()
  @IsString()
  razorpaySubscriptionId?: string;
}
