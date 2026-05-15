import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { CallOrchestratorService } from './services/call-orchestrator.service';
import { AiAgentService } from './services/ai-agent.service';
import { SarvamSttService } from './services/sarvam-stt.service';
import { SarvamTtsService } from './services/sarvam-tts.service';
import { StorageService } from '../storage/storage.service';
import { InitiateCallDto } from './dto/initiate-call.dto';
import { BulkCallDto } from './dto/bulk-call.dto';
import { SingleCallDto } from './dto/single-call.dto';
import { CsvCallDto } from './dto/csv-call.dto';
import { WebhookCallDto } from './dto/webhook-call.dto';
import { CallStatus } from '@prisma/client';
import twilio from 'twilio';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { v4 as uuid } from 'uuid';

const TTS_DIR = '/tmp/sarvam-tts';

@Injectable()
export class CallsService {
  private readonly logger = new Logger(CallsService.name);

  constructor(
    private prisma: PrismaService,
    private orchestrator: CallOrchestratorService,
    private aiAgentService: AiAgentService,
    private configService: ConfigService,
    private sarvamStt: SarvamSttService,
    private sarvamTts: SarvamTtsService,
    private storageService: StorageService,
  ) {
    if (!existsSync(TTS_DIR)) {
      mkdirSync(TTS_DIR, { recursive: true });
    }
  }

  async initiate(orgId: string, userId: string, dto: InitiateCallDto) {
    return this.orchestrator.initiateCall(dto.leadId, orgId, userId, {
      phoneNumber: dto.phoneNumber,
      language: dto.language,
      agentId: dto.agentId,
      campaignId: dto.campaignId,
    });
  }

  async bulk(orgId: string, userId: string, dto: BulkCallDto) {
    const results = { queued: 0, failed: 0, errors: [] as string[] };

    for (const leadId of dto.leadIds) {
      try {
        await this.orchestrator.initiateCall(leadId, orgId, userId, {
          language: dto.language,
          agentId: dto.agentId,
          campaignId: dto.campaignId,
        });
        results.queued++;
      } catch (err) {
        results.failed++;
        results.errors.push(`Lead ${leadId}: ${err.message}`);
      }
    }

    return results;
  }

  async findAll(
    orgId: string,
    query: {
      page?: number;
      limit?: number;
      status?: CallStatus;
      leadId?: string;
      userId?: string;
      dateFrom?: string;
      dateTo?: string;
    },
  ) {
    const page = parseInt(String(query.page)) || 1;
    const limit = parseInt(String(query.limit)) || 20;
    const skip = (page - 1) * limit;

    const where: any = { lead: { organizationId: orgId } };
    if (query.status) where.status = query.status;
    if (query.leadId) where.leadId = query.leadId;
    if (query.userId) where.userId = query.userId;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) where.createdAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.createdAt.lte = new Date(query.dateTo);
    }

    const [data, total] = await Promise.all([
      this.prisma.call.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          lead: { select: { id: true, firstName: true, lastName: true, phone: true } },
          user: { select: { id: true, name: true } },
        },
      }),
      this.prisma.call.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(orgId: string, id: string) {
    const call = await this.prisma.call.findFirst({
      where: { id, lead: { organizationId: orgId } },
      include: {
        lead: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!call) throw new NotFoundException('Call not found');
    return call;
  }

  async getTranscript(orgId: string, id: string) {
    const call = await this.prisma.call.findFirst({
      where: { id, lead: { organizationId: orgId } },
      select: { id: true, transcript: true, transcriptJson: true, aiSummary: true },
    });
    if (!call) throw new NotFoundException('Call not found');
    return call;
  }

  async getRecording(orgId: string, id: string) {
    const call = await this.prisma.call.findFirst({
      where: { id, lead: { organizationId: orgId } },
      select: { id: true, recordingUrl: true, provider: true, callSid: true },
    });
    if (!call) throw new NotFoundException('Call not found');
    return call;
  }

  async retry(orgId: string, userId: string, id: string) {
    const call = await this.prisma.call.findFirst({ where: { id, lead: { organizationId: orgId } } });
    if (!call) throw new NotFoundException('Call not found');

    if (call.status !== 'FAILED' && call.status !== 'NO_ANSWER' && call.status !== 'BUSY') {
      throw new Error('Only failed, no-answer, or busy calls can be retried');
    }

    const newCall = await this.orchestrator.initiateCall(call.leadId, orgId, userId, {
      phoneNumber: call.toNumber,
      provider: call.provider.toLowerCase(),
    });

    await this.prisma.call.update({
      where: { id: call.id },
      data: { retryCount: { increment: 1 } },
    });

    return newCall;
  }

  async initiateSingle(orgId: string, userId: string, dto: SingleCallDto) {
    // Find or create lead for the phone number
    let lead = await this.prisma.lead.findFirst({
      where: { phone: dto.phoneNumber, organizationId: orgId },
    });

    if (!lead) {
      lead = await this.prisma.lead.create({
        data: {
          firstName: dto.name || `Caller-${dto.phoneNumber.replace(/\D/g, '').slice(-4)}`,
          phone: dto.phoneNumber,
          source: 'MANUAL_DIAL',
          organizationId: orgId,
        },
      });
    }

    return this.orchestrator.initiateCall(lead.id, orgId, userId, {
      phoneNumber: dto.phoneNumber,
      language: dto.language,
      agentId: dto.agentId,
      campaignId: dto.campaignId,
    });
  }

  async initiateCsvBulk(orgId: string, userId: string, dto: CsvCallDto) {
    const results = { queued: 0, failed: 0, errors: [] as string[], created: 0 };
    const numbers = dto.phoneNumbers || [];

    for (const phoneNumber of numbers) {
      try {
        // Find or create lead
        let lead = await this.prisma.lead.findFirst({
          where: { phone: phoneNumber, organizationId: orgId },
        });

        if (!lead) {
          lead = await this.prisma.lead.create({
            data: {
              firstName: `CSV-${phoneNumber.replace(/\D/g, '').slice(-4)}`,
              phone: phoneNumber,
              source: 'CSV_BULK',
              organizationId: orgId,
            },
          });
          results.created++;
        }

        await this.orchestrator.initiateCall(lead.id, orgId, userId, {
          phoneNumber,
          language: dto.language,
          agentId: dto.agentId,
          campaignId: dto.campaignName ? `${dto.campaignName}-${Date.now()}` : undefined,
        });

        results.queued++;
      } catch (err) {
        results.failed++;
        results.errors.push(`${phoneNumber}: ${err.message}`);
      }
    }

    return results;
  }

  async initiateWebhook(dto: WebhookCallDto) {
    const results = { queued: 0, failed: 0, errors: [] as string[] };

    // Find agent by ID or use default
    const agent = dto.agentId
      ? await this.prisma.agent.findUnique({ where: { id: dto.agentId } })
      : await this.prisma.agent.findFirst({ where: { isActive: true } });

    if (!agent) {
      throw new Error('No active agent found');
    }

    // Find or create lead
    let lead = await this.prisma.lead.findFirst({
      where: { phone: dto.phoneNumber, organizationId: agent.organizationId },
    });

    if (!lead) {
      lead = await this.prisma.lead.create({
        data: {
          firstName: dto.name || `Webhook-${dto.phoneNumber.replace(/\D/g, '').slice(-4)}`,
          phone: dto.phoneNumber,
          source: 'WEBHOOK',
          organizationId: agent.organizationId,
        },
      });
    }

    try {
      await this.orchestrator.initiateCall(lead.id, agent.organizationId, null, {
        phoneNumber: dto.phoneNumber,
        language: dto.language,
        agentId: agent.id,
        campaignId: dto.campaignId,
      });
      results.queued++;
    } catch (err) {
      results.failed++;
      results.errors.push(`${dto.phoneNumber}: ${err.message}`);
    }

    return results;
  }

  async handleTwilioVoice(body: any): Promise<string> {
    const VoiceResponse = (twilio as any).twiml.VoiceResponse;
    const twiml = new VoiceResponse();

    const direction = body.Direction || 'inbound';
    const fromNumber = body.From;
    const toNumber = body.To;
    const callSid = body.CallSid;

    let agent: any = null;

    if (direction === 'inbound') {
      agent = await this.prisma.agent.findFirst({
        where: { fromNumber: toNumber, isActive: true },
        include: { organization: true },
      });

      if (agent) {
        let lead = await this.prisma.lead.findFirst({
          where: { phone: fromNumber, organizationId: agent.organizationId },
        });

        if (!lead) {
          lead = await this.prisma.lead.create({
            data: {
              firstName: `Caller-${fromNumber.replace(/\D/g, '').slice(-4)}`,
              phone: fromNumber,
              source: 'AI_CALL',
              organizationId: agent.organizationId,
            },
          });
        }

        await this.prisma.call.create({
          data: {
            leadId: lead.id,
            agentId: agent.id,
            toNumber: fromNumber,
            fromNumber: toNumber,
            direction: 'inbound',
            status: 'IN_PROGRESS',
            callSid,
            provider: 'TWILIO',
            startedAt: new Date(),
          },
        });

        this.logger.log(`Inbound call from ${fromNumber} routed to agent "${agent.name}"`);
      }
    }

    const agentLanguage = agent?.language || 'hinglish';
    const greeting = agent
      ? `Hello, you have reached ${agent.name}. This is an AI assistant. How can I assist you today?`
      : 'Hello, thank you for calling Aiclex. This is an AI assistant. How can I help you today?';

    twiml.say({ language: agentLanguage === 'hi' ? 'hi-IN' : agentLanguage === 'hinglish' ? 'hi-IN' : 'en-US' }, greeting);

    if (!callSid) {
      twiml.hangup();
      return twiml.toString();
    }

    twiml.record({
      action: `/api/v1/calls/twilio-record-complete`,
      method: 'POST',
      maxLength: 30,
      timeout: 3,
      playBeep: false,
      transcribe: false,
    });

    return twiml.toString();
  }

  async handleTwilioRecordComplete(body: any): Promise<string> {
    const VoiceResponse = (twilio as any).twiml.VoiceResponse;
    const twiml = new VoiceResponse();

    const recordingUrl = body.RecordingUrl as string | undefined;
    const callSid = body.CallSid as string | undefined;

    if (!recordingUrl || !callSid) {
      this.logger.warn(`No recording or callSid in webhook: callSid=${callSid}`);
      twiml.say('Thank you for calling. Goodbye.');
      twiml.hangup();
      return twiml.toString();
    }

    this.logger.log(`Processing recording for call ${callSid}`);

    let transcript = '';
    let detectedLanguage: string | undefined;
    let savedRecordingUrl: string | undefined;

    // Download recording and transcribe with Sarvam STT
    try {
      const accountSid = this.configService.get<string>('twilio.accountSid');
      const authToken = this.configService.get<string>('twilio.authToken');

      if (!accountSid || !authToken) {
        throw new Error('Twilio credentials not configured');
      }

      const audioUrl = recordingUrl + '.wav';
      const response = await fetch(audioUrl, {
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to download recording: ${response.status}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = Buffer.from(arrayBuffer);

      const r2Record = await this.storageService.upload(audioBuffer, `recording-${callSid}.wav`, 'audio/wav', 'recordings');
      savedRecordingUrl = r2Record.url;

      const sttResult = await this.sarvamStt.transcribeWithAutoDetect(audioBuffer, 'recording.wav', 'audio/wav');
      transcript = sttResult.transcript;
      detectedLanguage = sttResult.detectedAppLanguage;

      this.logger.log(`Transcribed: "${transcript.slice(0, 100)}" (lang: ${detectedLanguage})`);
    } catch (err) {
      this.logger.error('Failed to process recording with Sarvam STT', err.message);
    }

    if (!transcript) {
      twiml.say('I did not catch that. Could you please repeat?');
      twiml.record({
        action: `/api/v1/calls/twilio-record-complete`,
        method: 'POST',
        maxLength: 30,
        timeout: 3,
        playBeep: false,
        transcribe: false,
      });
      return twiml.toString();
    }

    // Find the call record
    const call = await this.prisma.call.findFirst({
      where: { callSid },
      include: { lead: true, agent: true },
    });

    if (!call) {
      twiml.say('Thank you for calling. Goodbye.');
      twiml.hangup();
      return twiml.toString();
    }

    const language = call.agent?.language || 'hinglish';
    const agentId = call.agentId || undefined;
    const leadInfo = call.lead
      ? { firstName: call.lead.firstName, lastName: call.lead.lastName, company: call.lead.company }
      : undefined;

    // Append user transcript to call record
    const existingTranscript = call.transcript || '';
    const updatedTranscript = existingTranscript
      ? existingTranscript + `\nUser: ${transcript}`
      : `User: ${transcript}`;

    await this.prisma.call.update({
      where: { id: call.id },
      data: { transcript: updatedTranscript, recordingUrl: savedRecordingUrl },
    });
    const conversation = [{ role: 'user' as const, content: transcript }];
    const result = await this.aiAgentService.processConversation(
      conversation, language, leadInfo, agentId, detectedLanguage,
    );

    const responseText = result.response || 'I apologize, I did not understand that.';

    // Append AI response to transcript
    await this.prisma.call.update({
      where: { id: call.id },
      data: { transcript: updatedTranscript + `\nAI: ${responseText}` },
    });

    const effectiveLang = detectedLanguage || language;
    const agentVoice = call.agent?.voiceId || 'shubh';

    // Generate Sarvam TTS audio and serve via <Play>
    let usedSarvamTts = false;
    try {
      const audioBuffer = await this.sarvamTts.textToSpeech(responseText, effectiveLang, agentVoice);
      if (audioBuffer) {
        const filename = `${callSid}-${uuid()}.wav`;
        const ttsFile = await this.storageService.upload(audioBuffer, filename, 'audio/wav', 'tts');
        twiml.play(ttsFile.url);
        usedSarvamTts = true;
        this.logger.log(`Sarvam TTS: played ${filename} for call ${callSid}`);
      }
    } catch (err) {
      this.logger.warn('Sarvam TTS failed, falling back to Twilio Say', err);
    }

    if (!usedSarvamTts) {
      const sayLanguage = effectiveLang === 'hi' || effectiveLang === 'hinglish'
        ? 'hi-IN'
        : 'en-US';
      twiml.say({ language: sayLanguage }, responseText);
    }

    // Continue conversation with next recording
    twiml.record({
      action: `/api/v1/calls/twilio-record-complete`,
      method: 'POST',
      maxLength: 30,
      timeout: 3,
      playBeep: false,
      transcribe: false,
    });

    return twiml.toString();
  }

  async getActiveCalls(orgId: string) {
    const where: any = {
      lead: { organizationId: orgId },
      status: { in: ['QUEUED', 'RINGING', 'IN_PROGRESS'] as any },
    };

    const data = await this.prisma.call.findMany({
      where,
      include: {
        lead: { select: { id: true, firstName: true, lastName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { data, total: data.length };
  }

  async updateStatus(id: string, status: CallStatus, eventData?: any) {
    const call = await this.prisma.call.findUnique({ where: { id } });
    if (!call) throw new NotFoundException('Call not found');

    const updateData: any = { status };

    if (status === 'IN_PROGRESS') {
      updateData.startedAt = new Date();
    }
    if (['COMPLETED', 'FAILED', 'BUSY', 'NO_ANSWER', 'CANCELLED'].includes(status)) {
      updateData.endedAt = new Date();
    }
    if (eventData) {
      updateData.providerData = eventData;
    }

    const updated = await this.prisma.call.update({
      where: { id },
      data: updateData,
    });

    if (status === 'COMPLETED') {
      this.orchestrator.handleCallCompleted(id).catch((err) =>
        this.logger.error(`Failed to process completed call ${id}`, err),
      );
    }

    if (['FAILED', 'BUSY', 'NO_ANSWER'].includes(status)) {
      this.orchestrator.handleCallFailed(id).catch((err) =>
        this.logger.error(`Failed to process failed call ${id}`, err),
      );
    }

    return updated;
  }
}
