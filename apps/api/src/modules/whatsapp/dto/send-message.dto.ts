import {
  IsString,
  IsOptional,
  IsEnum,
  IsIn,
  ValidateIf,
} from 'class-validator';

export class SendMessageDto {
  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  @IsIn(['text', 'image', 'audio', 'document', 'template', 'interactive'])
  type?: string = 'text';

  @IsOptional()
  @IsString()
  templateName?: string;

  @IsOptional()
  @IsString()
  mediaUrl?: string;

  @ValidateIf((o) => o.type === 'template')
  @IsString()
  language?: string;

  @ValidateIf((o) => o.type === 'template')
  @IsOptional()
  headerParams?: Record<string, string>;

  @ValidateIf((o) => o.type === 'template')
  @IsOptional()
  bodyParams?: Record<string, string>;
}
