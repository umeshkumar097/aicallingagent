import { IsString, IsOptional, IsArray, IsObject, IsIn } from 'class-validator';

export class CreateTemplateDto {
  @IsString()
  name: string;

  @IsString()
  @IsIn(['MARKETING', 'UTILITY', 'AUTHENTICATION'])
  category: string;

  @IsString()
  language: string;

  @IsString()
  body: string;

  @IsOptional()
  @IsString()
  headerType?: string;

  @IsOptional()
  @IsString()
  headerContent?: string;

  @IsOptional()
  @IsString()
  footerText?: string;

  @IsOptional()
  @IsArray()
  buttons?: any[];

  @IsOptional()
  @IsObject()
  bodyParams?: Record<string, string>;
}
