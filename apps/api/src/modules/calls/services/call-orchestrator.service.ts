import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { CallProviderFactory } from '../providers/provider.factory';
import { SpeechService } from './speech.service';
import { AiAgentService } from './ai-agent.service';
import { VoiceService } from './voice.service';
import { CallStatus, Prisma } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class CallOrchestratorService {
  private readonly logger = new Logger(CallOrchestratorService.name);

  constructor(
    private prisma: PrismaService,
    private providerFactory: CallProviderFactory,
    private speechService: SpeechService,
    private aiAgentService: AiAgentService,
    private voiceService: VoiceService,
    private configService: ConfigService,
  ) {}

  async initiateCall(
    leadId: string,
    organizationId: string,
    userId: string | null,
    options?: { phoneNumber?: string; language?: string; agentId?: string; campaignId?: string; provider?: string },
  ) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organizationId },
    });
    if (!lead) throw new Error('Lead not found');

    const phoneNumber = options?.phoneNumber || lead.phone;
    const language = options?.language || 'hinglish';

    const call = await this.prisma.call.create({
      data: {
        leadId,
        userId,
        agentId: options?.agentId || null,
        toNumber: phoneNumber,
        fromNumber: this.configService.get<string>('plivo.phoneNumber') || '',
        status: 'QUEUED' as any,
        direction: 'outbound',
        provider: 'PLIVO' as any,
      },
    });

    const provider = this.providerFactory.getProvider();
    const from = this.configService.get<string>('plivo.phoneNumber') || '';

    try {
      const baseUrl = this.configService.get<string>('apiUrl') || this.configService.get<string>('frontendUrl');
      const result = await provider.initiateCall(phoneNumber, from, {
        statusCallback: `${baseUrl}/api/v1/calls/${call.id}/status`,
      });

      await this.prisma.call.update({
        where: { id: call.id },
        data: {
          callSid: result.callSid,
          status: 'RINGING' as any,
          providerData: result.providerData || Prisma.JsonNull,
          startedAt: new Date(),
        },
      });

      return { ...call, callSid: result.callSid };
    } catch (err) {
      await this.prisma.call.update({
        where: { id: call.id },
        data: { status: 'FAILED' as any },
      });
      throw err;
    }
  }

  async handleCallConnected(callId: string, eventData: any) {
    const call = await this.prisma.call.findUnique({ where: { id: callId } });
    if (!call) return;

    await this.prisma.call.update({
      where: { id: callId },
      data: {
        status: 'IN_PROGRESS' as any,
        providerData: eventData || Prisma.JsonNull,
      },
    });

    this.logger.log(`Call ${callId} connected, starting AI pipeline`);
  }

  async handleCallCompleted(callId: string) {
    const call = await this.prisma.call.findUnique({
      where: { id: callId },
      include: { lead: true, agent: true },
    });
    if (!call) return;

    const provider = this.providerFactory.getProvider(call.provider.toLowerCase());
    const recordingUrl = call.callSid ? await provider.getRecordingUrl(call.callSid) : null;

    let aiSummary: any = null;
    if (call.transcript) {
      aiSummary = await this.aiAgentService.generateSummary(call.transcript);
    }

    const duration = call.startedAt
      ? Math.floor((Date.now() - call.startedAt.getTime()) / 1000)
      : 0;

    await this.prisma.call.update({
      where: { id: callId },
      data: {
        status: 'COMPLETED' as any,
        recordingUrl,
        endedAt: new Date(),
        duration,
        aiSummary: aiSummary?.summary || null,
        sentimentScore: aiSummary?.sentiment === 'positive' ? 0.8 : aiSummary?.sentiment === 'negative' ? 0.2 : 0.5,
        sentimentLabel: aiSummary?.sentiment || 'neutral',
        leadScore: aiSummary?.leadScore || null,
      },
    });

    if (call.lead) {
      const updateData: any = {
        lastContactedAt: new Date(),
      };

      if (aiSummary?.leadScore) {
        updateData.score = aiSummary.leadScore;
      }

      await this.prisma.lead.update({
        where: { id: call.leadId },
        data: updateData,
      });

      await this.prisma.leadActivity.create({
        data: {
          leadId: call.leadId,
          userId: call.userId,
          type: 'ai_call_completed',
          description: `AI call completed. Duration: ${duration}s. Summary: ${aiSummary?.summary || ''}`,
          metadata: { callId, duration, sentiment: aiSummary?.sentiment, leadScore: aiSummary?.leadScore },
        },
      });
    }

    // Fire agent webhook if configured
    if (call.agent?.webhookUrl) {
      this.fireAgentWebhook(call.agent, call, aiSummary, duration, recordingUrl).catch((err) =>
        this.logger.error(`Agent webhook failed for call ${callId}`, err),
      );
    }

    return { recordingUrl, aiSummary };
  }

  private async fireAgentWebhook(agent: any, call: any, aiSummary: any, duration: number, recordingUrl: string | null) {
    const payload = {
      event: 'call.completed',
      agentId: agent.id,
      agentName: agent.name,
      call: {
        id: call.id,
        status: 'COMPLETED',
        duration,
        toNumber: call.toNumber,
        fromNumber: call.fromNumber,
        recordingUrl,
        transcript: call.transcript,
        aiSummary: aiSummary?.summary || null,
        sentimentScore: call.sentimentScore,
        sentimentLabel: call.sentimentLabel,
        leadScore: call.leadScore,
        startedAt: call.startedAt,
        endedAt: new Date().toISOString(),
      },
      lead: call.lead ? {
        id: call.lead.id,
        firstName: call.lead.firstName,
        lastName: call.lead.lastName,
        phone: call.lead.phone,
        email: call.lead.email,
        company: call.lead.company,
      } : null,
    };

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (agent.webhookHeaders) {
      const whHeaders = typeof agent.webhookHeaders === 'string'
        ? JSON.parse(agent.webhookHeaders)
        : agent.webhookHeaders;
      Object.assign(headers, whHeaders);
    }

    await axios.post(agent.webhookUrl, payload, { headers, timeout: 10000 });
    this.logger.log(`Webhook fired for call ${call.id} to ${agent.webhookUrl}`);
  }

  async handleCallFailed(callId: string, error?: string) {
    await this.prisma.call.update({
      where: { id: callId },
      data: {
        status: 'FAILED' as any,
        endedAt: new Date(),
      },
    });

    const call = await this.prisma.call.findUnique({ where: { id: callId } });
    if (call) {
      await this.prisma.leadActivity.create({
        data: {
          leadId: call.leadId,
          userId: call.userId,
          type: 'ai_call_failed',
          description: `AI call failed: ${error || 'Unknown error'}`,
          metadata: { callId, error },
        },
      });
    }
  }

  async processTranscriptSegment(callId: string, text: string, isFinal: boolean) {
    if (!isFinal) return;

    const call = await this.prisma.call.findUnique({ where: { id: callId } });
    if (!call) return;

    const existingTranscript = call.transcript || '';
    const updatedTranscript = existingTranscript
      ? `${existingTranscript}\n${text}`
      : text;

    await this.prisma.call.update({
      where: { id: callId },
      data: { transcript: updatedTranscript },
    });
  }
}
