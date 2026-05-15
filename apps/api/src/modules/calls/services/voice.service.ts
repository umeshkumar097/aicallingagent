import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SarvamTtsService } from './sarvam-tts.service';

@Injectable()
export class VoiceService {
  private readonly logger = new Logger(VoiceService.name);
  private readonly elevenlabsBaseUrl = 'https://api.elevenlabs.io/v1';

  constructor(
    private configService: ConfigService,
    private sarvamTts: SarvamTtsService,
  ) {}

  private getElevenlabsVoiceId(language: string): string {
    const voiceMap: Record<string, string> = {
      hi: 'OD4bfEe1vHzaNM3PEqM3',
      en: '21m00Tcm4TlvDq8ikWAM',
      hinglish: 'OD4bfEe1vHzaNM3PEqM3',
      gu: 'OD4bfEe1vHzaNM3PEqM3',
      pa: 'OD4bfEe1vHzaNM3PEqM3',
      mr: 'OD4bfEe1vHzaNM3PEqM3',
    };
    return voiceMap[language] || this.configService.get<string>('elevenlabs.voiceId') || '21m00Tcm4TlvDq8ikWAM';
  }

  async textToSpeech(text: string, language: string = 'hinglish', voice?: string): Promise<Buffer | null> {
    const sarvamKey = this.configService.get<string>('sarvam.apiKey');
    if (sarvamKey) {
      const result = await this.sarvamTts.textToSpeech(text, language, voice);
      if (result) {
        this.logger.log(`Sarvam TTS: generated ${result.length} bytes for lang=${language} voice=${voice || 'default'}`);
        return result;
      }
    }

    const elevenlabsKey = this.configService.get<string>('elevenlabs.apiKey');
    if (!elevenlabsKey) {
      this.logger.warn('No TTS provider configured');
      return null;
    }

    const voiceId = this.getElevenlabsVoiceId(language);

    try {
      const response = await fetch(`${this.elevenlabsBaseUrl}/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': elevenlabsKey,
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.3,
            use_speaker_boost: true,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`ElevenLabs TTS failed: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (err) {
      this.logger.error('ElevenLabs TTS conversion failed', err);
      return null;
    }
  }
}
