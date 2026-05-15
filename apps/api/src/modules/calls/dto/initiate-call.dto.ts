import { IsString, IsOptional, IsIn } from 'class-validator';

export class InitiateCallDto {
  @IsString()
  leadId: string;

  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @IsOptional()
  @IsString()
  @IsIn(['hinglish', 'hi', 'en', 'gu', 'pa', 'mr', 'bn', 'ta', 'te', 'kn'])
  language?: string = 'hinglish';

  @IsOptional()
  @IsString()
  agentId?: string;

  @IsOptional()
  @IsString()
  campaignId?: string;
}
