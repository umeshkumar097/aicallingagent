import { IsArray, IsString, IsOptional, IsIn } from 'class-validator';

export class BulkCallDto {
  @IsArray()
  @IsString({ each: true })
  leadIds: string[];

  @IsOptional()
  @IsString()
  campaignId?: string;

  @IsOptional()
  @IsString()
  agentId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['hinglish', 'hi', 'en', 'gu', 'pa', 'mr', 'bn', 'ta', 'te', 'kn'])
  language?: string = 'hinglish';
}
