import { IsString, IsOptional, IsNumber, IsBoolean, IsObject, Min, Max, IsIn } from 'class-validator';

export class CreateAgentDto {
  @IsString()
  name: string;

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
  voiceGender?: string = 'WOMAN';

  @IsOptional()
  @IsString()
  @IsIn(['sarvam', 'elevenlabs', 'azure', 'google', 'openai'])
  ttsProvider?: string = 'sarvam';

  @IsOptional()
  @IsString()
  @IsIn(['sarvam', 'deepgram', 'whisper', 'google', 'azure'])
  sttProvider?: string = 'sarvam';

  @IsOptional()
  @IsString()
  @IsIn(['twilio', 'exotel', 'knowlarity', 'plivo', 'telnyx'])
  callProvider?: string = 'twilio';

  @IsOptional()
  @IsString()
  fromNumber?: string;

  @IsOptional()
  @IsString()
  @IsIn(['hinglish', 'hi', 'en', 'gu', 'pa', 'mr', 'bn', 'ta', 'te', 'kn'])
  language?: string = 'hinglish';

  @IsOptional()
  @IsString()
  @IsIn(['friendly', 'professional', 'casual', 'formal', 'enthusiastic', 'empathetic'])
  tone?: string = 'friendly';

  @IsOptional()
  @IsBoolean()
  backgroundNoise?: boolean = false;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number = 0.7;

  @IsOptional()
  @IsNumber()
  @Min(60)
  @Max(600)
  maxDuration?: number = 300;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsString()
  webhookUrl?: string;

  @IsOptional()
  @IsObject()
  webhookHeaders?: Record<string, string>;
}
