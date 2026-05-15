import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, LiveTranscriptionEvents } from '@deepgram/sdk';
import { SarvamSttService } from './sarvam-stt.service';

@Injectable()
export class SpeechService {
  private readonly logger = new Logger(SpeechService.name);
  private deepgram: any;

  constructor(
    private configService: ConfigService,
    private sarvamStt: SarvamSttService,
  ) {
    const apiKey = this.configService.get<string>('deepgram.apiKey');
    if (apiKey) {
      this.deepgram = createClient(apiKey);
    }
  }

  private getLanguageCode(language: string): string {
    const langMap: Record<string, string> = {
      hi: 'hi',
      en: 'en',
      hinglish: 'hi',
      gu: 'gu',
      pa: 'pa-in',
      mr: 'mr',
      bn: 'bn',
      ta: 'ta',
      te: 'te',
      kn: 'kn',
    };
    return langMap[language] || 'hi';
  }

  async transcribeAudio(
    audioBuffer: Buffer,
    language: string = 'hinglish',
  ): Promise<{ transcript: string; detectedLanguage?: string }> {
    const sarvamKey = this.configService.get<string>('sarvam.apiKey');
    if (sarvamKey) {
      const result = await this.sarvamStt.transcribeWithAutoDetect(audioBuffer);

      if (result.transcript) {
        this.logger.log(`Sarvam STT: detected lang=${result.languageCode}, appLang=${result.detectedAppLanguage}`);
        return {
          transcript: result.transcript,
          detectedLanguage: result.detectedAppLanguage,
        };
      }
    }

    if (!this.deepgram) {
      this.logger.warn('No STT provider configured, returning empty transcription');
      return { transcript: '' };
    }

    try {
      const lang = this.getLanguageCode(language);
      const response = await this.deepgram.listen.prerecorded.transcribeFile(
        { buffer: audioBuffer, mimetype: 'audio/wav' },
        {
          model: 'nova-2',
          language: lang,
          smart_format: true,
          punctuate: true,
          diarize: true,
          tier: 'enhanced' as any,
        },
      );

      const transcript = response?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
      return { transcript };
    } catch (err) {
      this.logger.error('Deepgram transcription failed', err);
      return { transcript: '' };
    }
  }

  async transcribeWithProvider(
    audioBuffer: Buffer,
    provider: string,
    language: string = 'hinglish',
  ): Promise<{ transcript: string; detectedLanguage?: string }> {
    this.logger.log(`Transcribing with provider=${provider}, lang=${language}`);

    if (provider === 'sarvam') {
      const result = await this.sarvamStt.transcribeWithAutoDetect(audioBuffer);
      if (result.transcript) {
        this.logger.log(`Sarvam STT: ${result.transcript}`);
        return result;
      }
    }

    if (provider === 'deepgram' && this.deepgram) {
      try {
        const lang = this.getLanguageCode(language);
        const response = await this.deepgram.listen.prerecorded.transcribeFile(
          { buffer: audioBuffer, mimetype: 'audio/wav' },
          { model: 'nova-2', language: lang, smart_format: true, punctuate: true },
        );
        const transcript = response?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
        if (transcript) {
          this.logger.log(`Deepgram STT: ${transcript}`);
          return { transcript };
        }
      } catch (err) {
        this.logger.error('Deepgram failed, falling back', err);
      }
    }

    // Fallback chain: sarvam -> deepgram
    const sarvamKey = this.configService.get<string>('sarvam.apiKey');
    if (sarvamKey) {
      const result = await this.sarvamStt.transcribeWithAutoDetect(audioBuffer);
      if (result.transcript) return result;
    }

    if (this.deepgram) {
      try {
        const lang = this.getLanguageCode(language);
        const response = await this.deepgram.listen.prerecorded.transcribeFile(
          { buffer: audioBuffer, mimetype: 'audio/wav' },
          { model: 'nova-2', language: lang },
        );
        const transcript = response?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
        if (transcript) return { transcript };
      } catch (err) {
        this.logger.error('Deepgram fallback failed', err);
      }
    }

    this.logger.warn('All STT providers failed, returning empty transcript');
    return { transcript: '' };
  }

  createLiveTranscription(ws: any, language: string = 'hinglish') {
    if (!this.deepgram) return null;

    const lang = this.getLanguageCode(language);
    const connection = this.deepgram.listen.live({
      model: 'nova-2',
      language: lang,
      smart_format: true,
      punctuate: true,
      interim_results: true,
      endpointing: 500,
    });

    connection.on(LiveTranscriptionEvents.Open, () => {
      this.logger.log('Deepgram live connection opened');
    });

    connection.on(LiveTranscriptionEvents.Transcript, (data: any) => {
      const transcript = data?.channel?.alternatives?.[0]?.transcript;
      if (transcript && ws?.readyState === 1) {
        ws.send(JSON.stringify({
          type: 'transcript',
          text: transcript,
          isFinal: data.is_final,
        }));
      }
    });

    connection.on(LiveTranscriptionEvents.Error, (err: any) => {
      this.logger.error('Deepgram live error', err);
    });

    connection.on(LiveTranscriptionEvents.Close, () => {
      this.logger.log('Deepgram live connection closed');
    });

    return connection;
  }
}
