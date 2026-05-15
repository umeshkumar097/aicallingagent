import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { CallsService } from './calls.service';

@Processor('calls')
export class CallsProcessor extends WorkerHost {
  private readonly logger = new Logger(CallsProcessor.name);

  constructor(private callsService: CallsService) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    this.logger.log(`Processing call job ${job.id}: ${job.name}`);

    switch (job.name) {
      case 'initiate-call':
        return this.handleInitiateCall(job);
      case 'bulk-calls':
        return this.handleBulkCalls(job);
      case 'process-transcript':
        return this.handleProcessTranscript(job);
      case 'generate-summary':
        return this.handleGenerateSummary(job);
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }

  private async handleInitiateCall(job: Job) {
    const { orgId, userId, leadId, phoneNumber, language, campaignId } = job.data;
    try {
      const result = await this.callsService.initiate(orgId, userId, {
        leadId,
        phoneNumber,
        language,
        campaignId,
      });
      return result;
    } catch (err) {
      this.logger.error(`Failed to initiate call for lead ${leadId}`, err);
      throw err;
    }
  }

  private async handleBulkCalls(job: Job) {
    const { orgId, userId, leadIds, language, campaignId } = job.data;
    const results = { queued: 0, failed: 0, errors: [] as string[] };

    for (const leadId of leadIds) {
      try {
        const result = await this.callsService.initiate(orgId, userId, {
          leadId,
          language,
          campaignId,
        });

        await job.updateProgress({
          completed: results.queued + results.failed,
          total: leadIds.length,
        });

        results.queued++;
      } catch (err) {
        results.failed++;
        results.errors.push(`Lead ${leadId}: ${err.message}`);
      }
    }

    return results;
  }

  private async handleProcessTranscript(job: Job) {
    const { callId, text, isFinal } = job.data;
    return { callId, processed: true };
  }

  private async handleGenerateSummary(job: Job) {
    const { callId } = job.data;
    return { callId, summarized: true };
  }
}
