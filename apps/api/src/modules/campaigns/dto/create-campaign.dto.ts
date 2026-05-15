import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsObject,
  IsArray,
  IsIn,
} from 'class-validator';
import { CampaignType } from '@prisma/client';

export class CreateCampaignDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(CampaignType)
  type: CampaignType;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @IsOptional()
  @IsObject()
  config?: Record<string, any>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  leadIds?: string[];

  @IsOptional()
  @IsString()
  @IsIn(['hinglish', 'hi', 'en', 'gu', 'pa', 'mr'])
  language?: string;
}
