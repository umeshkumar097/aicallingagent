import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SarvamTtsService {
  private readonly logger = new Logger(SarvamTtsService.name);
  private readonly baseUrl = 'https://api.sarvam.ai';

  constructor(private configService: ConfigService) {}

  private getApiKey(): string | undefined {
    return this.configService.get<string>('sarvam.apiKey');
  }

  private toSarvamLanguageCode(appLanguage: string): string {
    const map: Record<string, string> = {
      hi: 'hi-IN',
      en: 'en-IN',
      hinglish: 'hi-IN',
      gu: 'gu-IN',
      pa: 'pa-IN',
      mr: 'mr-IN',
      bn: 'bn-IN',
      ta: 'ta-IN',
      te: 'te-IN',
      kn: 'kn-IN',
      ml: 'ml-IN',
      od: 'od-IN',
    };
    return map[appLanguage] || 'hi-IN';
  }

  private speakersCache: { name: string; label: string }[] | null = null;
  private speakersCacheTime = 0;

  async fetchSpeakers(): Promise<{ name: string; label: string }[]> {
    if (this.speakersCache && Date.now() - this.speakersCacheTime < 300000) {
      return this.speakersCache;
    }

    const apiKey = this.getApiKey();
    if (!apiKey) return [];

    try {
      const response = await fetch(`${this.baseUrl}/text-to-speech`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': apiKey,
        },
        body: JSON.stringify({
          text: 'test',
          target_language_code: 'hi-IN',
          speaker: '__invalid_speaker_name__',
          model: 'bulbul:v3',
        }),
      });

      const errorBody = await response.text();
      const match = errorBody.match(/Available speakers are: ([^.]+)/);
      if (match) {
        const names = match[1].split(',').map((s: string) => s.trim());
        this.speakersCache = names.map((name: string) => ({
          name,
          label: name.charAt(0).toUpperCase() + name.slice(1),
        }));
        this.speakersCacheTime = Date.now();
      }
    } catch (err) {
      this.logger.error('Failed to fetch Sarvam speakers', err);
    }

    return this.speakersCache || [];
  }

  async textToSpeech(
    text: string,
    language: string = 'hinglish',
    voice?: string,
  ): Promise<Buffer | null> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      this.logger.warn('Sarvam API key not configured');
      return null;
    }

    const speaker = voice || this.configService.get<string>('sarvam.ttsVoice') || 'shubh';
    const model = this.configService.get<string>('sarvam.ttsModel') || 'bulbul:v3';
    const targetLang = this.toSarvamLanguageCode(language);

    try {
      const response = await fetch(`${this.baseUrl}/text-to-speech`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': apiKey,
        },
        body: JSON.stringify({
          text,
          target_language_code: targetLang,
          speaker,
          model,
          pace: 1.0,
          output_audio_codec: 'wav',
          speech_sample_rate: '24000',
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Sarvam TTS failed: ${response.status} ${errorBody}`);
      }

      const data = await response.json();

      if (!data.audios || !data.audios.length) {
        throw new Error('Sarvam TTS returned no audio');
      }

      const base64Audio = data.audios[0];
      const audioBuffer = Buffer.from(base64Audio, 'base64');
      return audioBuffer;
    } catch (err) {
      this.logger.error('Sarvam TTS request failed', err);
      return null;
    }
  }
}
