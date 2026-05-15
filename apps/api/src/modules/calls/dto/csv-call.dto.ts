import { IsString, IsOptional, IsIn, IsArray } from 'class-validator';

export class CsvCallDto {
  @IsString()
  @IsOptional()
  campaignName?: string;

  @IsOptional()
  @IsString()
  agentId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['hinglish', 'hi', 'en', 'gu', 'pa', 'mr', 'bn', 'ta', 'te', 'kn'])
  language?: string = 'hinglish';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  phoneNumbers?: string[];
}
