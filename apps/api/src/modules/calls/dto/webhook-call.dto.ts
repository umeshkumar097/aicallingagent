import { IsString, IsOptional, IsIn } from 'class-validator';

export class WebhookCallDto {
  @IsString()
  phoneNumber: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  agentId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['hinglish', 'hi', 'en', 'gu', 'pa', 'mr', 'bn', 'ta', 'te', 'kn'])
  language?: string = 'hinglish';

  @IsOptional()
  @IsString()
  campaignId?: string;

  @IsOptional()
  @IsString()
  webhookSecret?: string;
}
