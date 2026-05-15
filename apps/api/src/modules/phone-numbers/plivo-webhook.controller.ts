import { Controller, Post, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { AiAgentService } from '../calls/services/ai-agent.service';
import { SpeechService } from '../calls/services/speech.service';

interface CallSession {
  callUUID: string;
  from: string;
  to: string;
  agentId: string;
  agentName: string;
  agentLanguage: string;
  agentSttProvider: string;
  agentTtsProvider: string;
  agentTone: string;
  agentBackgroundNoise: boolean;
  conversation: { role: 'system' | 'user' | 'assistant'; content: string }[];
  turnCount: number;
  lastResponse: string;
  silentCount: number;
  callRecordId?: string;
}

@Controller('webhooks/plivo')
export class PlivoWebhookController {
  private sessions = new Map<string, CallSession>();

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
    private aiAgentService: AiAgentService,
    private speechService: SpeechService,
  ) {}

  private getBaseUrl(req: Request): string {
    const host = req.headers.host || 'localhost:4000';
    const protocol = req.headers['x-forwarded-proto'] === 'https' || (req.connection as any).encrypted ? 'https' : 'http';
    return `${protocol}://${host}`;
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private async findAgent(toNumber: string) {
    try {
      const phoneNum = await this.prisma.phoneNumber.findUnique({
        where: { number: toNumber },
        include: { assignedAgent: true },
      });
      if (phoneNum?.assignedAgent) {
        return {
          id: phoneNum.assignedAgent.id,
          name: phoneNum.assignedAgent.name,
          language: phoneNum.assignedAgent.language || 'hinglish',
          prompt: phoneNum.assignedAgent.systemPrompt || '',
          sttProvider: phoneNum.assignedAgent.sttProvider || 'sarvam',
          ttsProvider: phoneNum.assignedAgent.ttsProvider || 'sarvam',
          tone: phoneNum.assignedAgent.tone || 'friendly',
          backgroundNoise: phoneNum.assignedAgent.backgroundNoise || false,
        };
      }
      const agent = await this.prisma.agent.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
      });
      if (agent) {
        return {
          id: agent.id,
          name: agent.name,
          language: agent.language || 'hinglish',
          prompt: agent.systemPrompt || '',
          sttProvider: agent.sttProvider || 'sarvam',
          ttsProvider: agent.ttsProvider || 'sarvam',
          tone: agent.tone || 'friendly',
          backgroundNoise: agent.backgroundNoise || false,
        };
      }
    } catch (err) {
      console.error('[Plivo] findAgent error:', err);
    }
    return null;
  }

  private buildSpeakXml(text: string, session: CallSession, baseUrl: string): string {
    const safe = this.escapeXml(text);
    const lang = session.agentLanguage === 'hi' || session.agentLanguage === 'hinglish' ? 'hi-IN' : 'en-US';
    const recordUrl = `${baseUrl}/api/v1/webhooks/plivo/record`;

    // Hang up after too many turns or repeated silence (avoids beep loop)
    if (session.turnCount >= 10 || session.silentCount >= 2) {
      const goodbye = session.agentLanguage === 'hi' || session.agentLanguage === 'hinglish'
        ? 'Aapse baat karke acha laga. Dhanyawaad!'
        : 'Thank you for calling. Goodbye!';
      return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Speak language="${lang}">${safe}</Speak>
  <Speak language="${lang}">${this.escapeXml(goodbye)}</Speak>
  <Hangup/>
</Response>`;
    }

    // Natural Vapi-like flow: AI speaks, silent recording starts, auto stops after 6 sec
    // Background noise option for realism (subtle office ambiance)
    const backgroundNoise = session.agentBackgroundNoise 
      ? `<Play>https://actions.google.com/sounds/v1/ambiences/office.ogg</Play>`
      : '';
    
    return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  ${backgroundNoise}
  <Speak language="${lang}">${safe}</Speak>
  <Record action="${recordUrl}" maxLength="6" />
</Response>`;
  }

  private async getAiResponse(session: CallSession): Promise<string> {
    try {
      const result = await this.aiAgentService.processConversation(
        session.conversation,
        session.agentLanguage,
        undefined,
        session.agentId,
        undefined,
        session.agentTone,
      );
      let text = result.response || 'I apologize, could you please repeat that?';
      text = text.replace(/\{[^}]*\}/g, '').trim();
      if (!text) text = 'Could you please say that again?';
      return text;
    } catch (err) {
      console.error('[Plivo AI] Error:', err);
      return session.agentLanguage === 'hi' || session.agentLanguage === 'hinglish'
        ? 'Maaf kijiye, kripya dobara boliye.'
        : 'I apologize, could you please repeat that?';
    }
  }

  @Post('answer')
  async answerCall(@Req() req: Request, @Res() res: Response) {
    try {
      const { From, To, CallUUID } = req.body;
      console.log('[Plivo Answer] from=', From, 'to=', To, 'uuid=', CallUUID);
      console.log('[Plivo Answer] body=', JSON.stringify(req.body));

      const baseUrl = this.getBaseUrl(req);
      console.log('[Plivo Answer] baseUrl=', baseUrl);

      const agent = await this.findAgent(To);
      console.log('[Plivo Answer] agent=', agent?.name || 'null');

      if (!agent) {
        res.set('Content-Type', 'application/xml');
        res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Speak>Hello, thank you for calling. No agent is assigned to this number. Please contact support.</Speak>
  <Hangup/>
</Response>`);
        return;
      }

      // Create incoming call record in database
      const callRecord = await this.prisma.call.create({
        data: {
          id: CallUUID,
          direction: 'inbound',
          status: 'IN_PROGRESS',
          provider: 'PLIVO',
          toNumber: To,
          fromNumber: From,
          agentId: agent.id,
          startedAt: new Date(),
          userId: (await this.prisma.agent.findUnique({ where: { id: agent.id } }))?.organizationId || '',
          leadId: '', // Will be updated if lead is identified
          cost: 0,
          duration: 0,
        },
      }).catch(err => {
        console.error('[Plivo Answer] Failed to create call record:', err);
        return null;
      });

      const session: CallSession = {
        callUUID: CallUUID,
        from: From,
        to: To,
        agentId: agent.id,
        agentName: agent.name,
        agentLanguage: agent.language,
        agentSttProvider: agent.sttProvider || 'sarvam',
        agentTtsProvider: agent.ttsProvider || 'sarvam',
        agentTone: agent.tone || 'friendly',
        agentBackgroundNoise: agent.backgroundNoise || false,
        conversation: [],
        turnCount: 0,
        lastResponse: '',
        silentCount: 0,
        callRecordId: callRecord?.id,
      };

      session.conversation.push({
        role: 'user',
        content: `This is a real incoming phone call. You are ${agent.name}. Start the call with a warm, natural greeting. Introduce yourself briefly. Keep it under 15 seconds.`,
      });

      let greeting = await this.getAiResponse(session);
      if (greeting.includes('technical issue') || greeting.includes('Maaf kijiye') || greeting.includes('apologize')) {
        console.log('[Plivo Answer] AI failed, using static greeting');
        if (agent.language === 'hi' || agent.language === 'hinglish') {
          greeting = `Namaste, main ${agent.name} bol raha hoon Aiclex se. Aapka swagat hai. Main aapki kya madad kar sakta hoon?`;
        } else {
          greeting = `Hello, this is ${agent.name} from Aiclex. Welcome! How can I help you today?`;
        }
      }
      session.conversation.push({ role: 'assistant', content: greeting });
      session.lastResponse = greeting;
      this.sessions.set(CallUUID, session);

      const xml = this.buildSpeakXml(greeting, session, baseUrl);
      console.log('[Plivo Answer] XML=', xml);

      res.set('Content-Type', 'application/xml');
      res.send(xml);
    } catch (err) {
      console.error('[Plivo Answer] CRITICAL ERROR:', err);
      res.set('Content-Type', 'application/xml');
      res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Speak>Hello, thank you for calling Aiclex. Please try again later.</Speak>
  <Hangup/>
</Response>`);
    }
  }

  @Post('record')
  async handleRecord(@Req() req: Request, @Res() res: Response) {
    console.log('[Plivo Record] Full body:', JSON.stringify(req.body));
    const { CallUUID, RecordUrl, RecordingUrl, RecordingDuration } = req.body;
    const actualUrl = RecordUrl || RecordingUrl;
    console.log('[Plivo Record] uuid=', CallUUID, 'url=', actualUrl, 'duration=', RecordingDuration);

    const baseUrl = this.getBaseUrl(req);
    const session = this.sessions.get(CallUUID);

    if (!session) {
      console.log('[Plivo Record] Session not found');
      res.set('Content-Type', 'application/xml');
      res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Speak>Session expired.</Speak>
  <Hangup/>
</Response>`);
      return;
    }

    // If no recording or too short
    if (!actualUrl || parseInt(RecordingDuration || '0') < 1) {
      session.silentCount++;
      console.log('[Plivo Record] No recording, silentCount=', session.silentCount);
      res.set('Content-Type', 'application/xml');
      res.send(this.buildSpeakXml(session.lastResponse, session, baseUrl));
      return;
    }

    try {
      // Save recording URL to database
      if (session.callRecordId) {
        await this.prisma.call.update({
          where: { id: session.callRecordId },
          data: {
            recordingUrl: actualUrl,
            duration: parseInt(RecordingDuration || '0'),
          },
        }).catch(err => console.error('[Plivo Record] Failed to update recording URL:', err));
      }

      // Download recording from Plivo
      console.log('[Plivo Record] Downloading recording:', actualUrl);
      const audioRes = await fetch(actualUrl);
      if (!audioRes.ok) {
        throw new Error(`Failed to download recording: ${audioRes.status}`);
      }
      const audioBuffer = Buffer.from(await audioRes.arrayBuffer());
      console.log('[Plivo Record] Downloaded', audioBuffer.length, 'bytes');

      // Transcribe with agent's configured STT provider
      console.log('[Plivo Record] Transcribing with provider=', session.agentSttProvider);
      const transcriptResult = await this.speechService.transcribeWithProvider(audioBuffer, session.agentSttProvider, session.agentLanguage);
      const userText = transcriptResult.transcript || '';
      console.log('[Plivo Record] Transcript:', userText);

      if (!userText || userText.includes('Mock') || userText.includes('no STT')) {
        session.silentCount++;
        console.log('[Plivo Record] No transcript, silentCount=', session.silentCount);
        res.set('Content-Type', 'application/xml');
        res.send(this.buildSpeakXml('I could not understand. Please say that again.', session, baseUrl));
        return;
      }

      // Valid speech detected - reset silence counter
      session.silentCount = 0;
      session.turnCount++;
      session.conversation.push({ role: 'user', content: userText });

      const aiResponse = await this.getAiResponse(session);
      session.conversation.push({ role: 'assistant', content: aiResponse });
      session.lastResponse = aiResponse;

      res.set('Content-Type', 'application/xml');
      res.send(this.buildSpeakXml(aiResponse, session, baseUrl));
    } catch (err) {
      console.error('[Plivo Record] Error:', err);
      res.set('Content-Type', 'application/xml');
      res.send(this.buildSpeakXml('Sorry, I could not hear that. Please try again.', session, baseUrl));
    }
  }

  @Post('input')
  async handleInput(@Req() req: Request, @Res() res: Response) {
    console.log('[Plivo Input] Full body:', JSON.stringify(req.body));
    const { CallUUID, Speech, Digits } = req.body;
    const userInput = (Speech || Digits || '').trim();
    console.log('[Plivo Input] uuid=', CallUUID, 'input=', userInput);

    const baseUrl = this.getBaseUrl(req);
    const session = this.sessions.get(CallUUID);

    if (!session) {
      res.set('Content-Type', 'application/xml');
      res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Speak>Session expired.</Speak>
  <Hangup/>
</Response>`);
      return;
    }

    if (!userInput) {
      res.set('Content-Type', 'application/xml');
      res.send(this.buildSpeakXml(session.lastResponse, session, baseUrl));
      return;
    }

    session.turnCount++;
    session.conversation.push({ role: 'user', content: userInput });

    const aiResponse = await this.getAiResponse(session);
    session.conversation.push({ role: 'assistant', content: aiResponse });
    session.lastResponse = aiResponse;

    res.set('Content-Type', 'application/xml');
    res.send(this.buildSpeakXml(aiResponse, session, baseUrl));
  }

  @Post('fallback')
  async fallbackAnswer(@Req() req: Request, @Res() res: Response) {
    console.log('[Plivo Fallback] body:', JSON.stringify(req.body));
    res.set('Content-Type', 'application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Speak>We are experiencing technical difficulties. Please try again later.</Speak>
  <Hangup/>
</Response>`);
  }

  @Post('hangup')
  async hangupCall(@Req() req: Request, @Res() res: Response) {
    const { CallUUID, CallStatus, Duration } = req.body;
    console.log('[Plivo Hangup] uuid=', CallUUID, 'status=', CallStatus, 'duration=', Duration);
    const session = this.sessions.get(CallUUID);
    if (session) {
      console.log('[Plivo Hangup] turns=', session.turnCount, 'conversation=', JSON.stringify(session.conversation, null, 2));
      
      // Update call record as completed
      if (session.callRecordId) {
        await this.prisma.call.update({
          where: { id: session.callRecordId },
          data: {
            status: 'COMPLETED',
            duration: parseInt(Duration || '0'),
            endedAt: new Date(),
          },
        }).catch(err => console.error('[Plivo Hangup] Failed to update call record:', err));
      }
      
      this.sessions.delete(CallUUID);
    }
    res.sendStatus(200);
  }

  @Post('dtmf')
  async handleDtmf(@Req() req: Request, @Res() res: Response) {
    const { CallUUID, Digits } = req.body;
    console.log('[Plivo DTMF] uuid=', CallUUID, 'digits=', Digits);
    res.set('Content-Type', 'application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Speak>You pressed ${Digits}.</Speak>
</Response>`);
  }
}
