import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SarvamSttResult {
  transcript: string;
  languageCode: string | null;
  languageProbability: number | null;
}

@Injectable()
export class SarvamSttService {
  private readonly logger = new Logger(SarvamSttService.name);
  private readonly baseUrl = 'https://api.sarvam.ai';

  constructor(private configService: ConfigService) {}

  private getApiKey(): string | undefined {
    return this.configService.get<string>('sarvam.apiKey');
  }

  private mapLanguageCode(code: string | null): string {
    if (!code) return 'hi-IN';
    const map: Record<string, string> = {
      'hi-IN': 'hi-IN',
      'en-IN': 'en-IN',
      'gu-IN': 'gu-IN',
      'pa-IN': 'pa-IN',
      'mr-IN': 'mr-IN',
      'bn-IN': 'bn-IN',
      'ta-IN': 'ta-IN',
      'te-IN': 'te-IN',
      'kn-IN': 'kn-IN',
      'ml-IN': 'ml-IN',
      'od-IN': 'od-IN',
      'as-IN': 'as-IN',
      'ur-IN': 'ur-IN',
      'ne-IN': 'ne-IN',
    };
    return map[code] || 'hi-IN';
  }

  private toAppLanguage(sarvamCode: string | null): string {
    if (!sarvamCode) return 'hinglish';
    const map: Record<string, string> = {
      'hi-IN': 'hi',
      'en-IN': 'en',
      'gu-IN': 'gu',
      'pa-IN': 'pa',
      'mr-IN': 'mr',
      'bn-IN': 'bn',
      'ta-IN': 'ta',
      'te-IN': 'te',
      'kn-IN': 'kn',
    };
    return map[sarvamCode] || 'hinglish';
  }

  async transcribe(
    audioBuffer: Buffer,
    language?: string,
    filename: string = 'audio.wav',
    mimeType: string = 'audio/wav',
  ): Promise<SarvamSttResult> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      this.logger.warn('Sarvam API key not configured, returning mock transcription');
      return { transcript: 'Mock transcription - Sarvam API key not configured', languageCode: null, languageProbability: null };
    }

    const model = this.configService.get<string>('sarvam.sttModel') || 'saaras:v3';

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(audioBuffer)], { type: mimeType });
    formData.append('file', blob, filename);
    formData.append('model', model);

    if (language && language !== 'unknown') {
      const langCode = this.mapLanguageCode(language + '-IN');
      formData.append('language_code', langCode);
    } else {
      formData.append('language_code', 'unknown');
    }

    try {
      const response = await fetch(`${this.baseUrl}/speech-to-text`, {
        method: 'POST',
        headers: {
          'api-subscription-key': apiKey,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Sarvam STT failed: ${response.status} ${errorBody}`);
      }

      const data = await response.json();

      return {
        transcript: data.transcript || '',
        languageCode: data.language_code || null,
        languageProbability: data.language_probability ?? null,
      };
    } catch (err) {
      this.logger.error('Sarvam STT request failed', err);
      return { transcript: '', languageCode: null, languageProbability: null };
    }
  }

  async transcribeWithAutoDetect(audioBuffer: Buffer, filename?: string, mimeType?: string): Promise<SarvamSttResult & { detectedAppLanguage: string }> {
    const result = await this.transcribe(audioBuffer, 'unknown', filename, mimeType);
    return {
      ...result,
      detectedAppLanguage: this.toAppLanguage(result.languageCode),
    };
  }
}
