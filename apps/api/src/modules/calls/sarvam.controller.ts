import { Controller, Get, Post, Body, Res, HttpCode, HttpStatus, Header, Param, StreamableFile } from '@nestjs/common';
import { SarvamTtsService } from './services/sarvam-tts.service';
import { SarvamSttService } from './services/sarvam-stt.service';
import { Public } from '../../common/decorators/public.decorator';
import { Response } from 'express';
import { createReadStream, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { v4 as uuid } from 'uuid';

const TTS_DIR = '/tmp/sarvam-tts';

@Controller('sarvam')
export class SarvamController {
  constructor(
    private sarvamTts: SarvamTtsService,
    private sarvamStt: SarvamSttService,
  ) {
    if (!existsSync(TTS_DIR)) {
      mkdirSync(TTS_DIR, { recursive: true });
    }
  }

  @Public()
  @Get('voices')
  async getVoices() {
    const speakers = await this.sarvamTts.fetchSpeakers();
    return { voices: speakers };
  }

  @Public()
  @Post('tts')
  @HttpCode(HttpStatus.OK)
  @Header('Content-Type', 'audio/wav')
  @Header('Cache-Control', 'no-cache')
  async textToSpeech(
    @Body('text') text: string,
    @Body('language') language: string,
    @Body('voice') voice: string,
    @Res() res: Response,
  ) {
    if (!text) {
      res.status(400).json({ error: 'text is required' });
      return;
    }

    const audioBuffer = await this.sarvamTts.textToSpeech(text, language || 'hinglish', voice || 'shubh');
    if (!audioBuffer) {
      res.status(500).json({ error: 'TTS generation failed' });
      return;
    }

    res.end(audioBuffer);
  }

  @Public()
  @Get('tts/:filename')
  async serveAudio(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = join(TTS_DIR, filename);
    if (!existsSync(filePath)) {
      res.status(404).json({ error: 'Audio not found' });
      return;
    }
    res.setHeader('Content-Type', 'audio/wav');
    createReadStream(filePath).pipe(res);
  }
}