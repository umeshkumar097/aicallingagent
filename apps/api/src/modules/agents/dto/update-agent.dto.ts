import { IsOptional, IsString, IsNumber, IsBoolean, IsObject, Min, Max, IsIn } from 'class-validator';

export class UpdateAgentDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  systemPrompt?: string;

  @IsOptional()
  @IsString()
  voiceId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['WOMAN', 'MAN'])
  voiceGender?: string;

  @IsOptional()
  @IsString()
  @IsIn(['sarvam', 'elevenlabs', 'azure', 'google', 'openai'])
  ttsProvider?: string;

  @IsOptional()
  @IsString()
  @IsIn(['sarvam', 'deepgram', 'whisper', 'google', 'azure'])
  sttProvider?: string;

  @IsOptional()
  @IsString()
  @IsIn(['twilio', 'exotel', 'knowlarity', 'plivo', 'telnyx'])
  callProvider?: string;

  @IsOptional()
  @IsString()
  fromNumber?: string;

  @IsOptional()
  @IsString()
  @IsIn(['hinglish', 'hi', 'en', 'gu', 'pa', 'mr', 'bn', 'ta', 'te', 'kn'])
  language?: string;

  @IsOptional()
  @IsString()
  @IsIn(['friendly', 'professional', 'casual', 'formal', 'enthusiastic', 'empathetic'])
  tone?: string;

  @IsOptional()
  @IsBoolean()
  backgroundNoise?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @IsOptional()
  @IsNumber()
  @Min(60)
  @Max(600)
  maxDuration?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  webhookUrl?: string;

  @IsOptional()
  @IsObject()
  webhookHeaders?: Record<string, string>;
}
