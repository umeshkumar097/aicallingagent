import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { PrismaService } from '../../prisma/prisma.service';

@Processor('workflows')
export class WorkflowsProcessor extends WorkerHost {
  private readonly logger = new Logger(WorkflowsProcessor.name);

  constructor(
    private prisma: PrismaService,
    @InjectQueue('calls') private callsQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    this.logger.log(`Processing workflow job ${job.id}`);

    const { workflowId, actions, eventData, orgId } = job.data;

    const startTime = Date.now();
    const results: any[] = [];

    for (const action of actions || []) {
      try {
        const result = await this.executeAction(action, eventData, orgId);
        results.push({ action: action.type, status: 'success', result });
      } catch (err) {
        this.logger.error(`Workflow action ${action.type} failed`, err);
        results.push({ action: action.type, status: 'failed', error: err.message });
      }
    }

    const duration = Date.now() - startTime;

    await this.prisma.workflow.update({
      where: { id: workflowId },
      data: {
        executionCount: { increment: 1 },
        lastExecutedAt: new Date(),
      },
    });

    await this.prisma.workflowLog.create({
      data: {
        workflowId,
        event: 'executed',
        status: results.some((r) => r.status === 'failed') ? 'partial' : 'success',
        input: eventData || {},
        output: results as any,
        duration,
      },
    });

    return { workflowId, results, duration };
  }

  private async executeAction(action: any, eventData: any, orgId: string): Promise<any> {
    const { type, config } = action;

    switch (type) {
      case 'TRIGGER_AI_CALL':
        if (eventData.leadId) {
          await this.callsQueue.add('initiate-call', {
            leadId: eventData.leadId,
            orgId,
            userId: eventData.userId,
            agentId: config?.agentId || null,
            language: config?.language || 'hinglish',
          });
          return { queued: true, leadId: eventData.leadId, agentId: config?.agentId };
        }
        return { skipped: true, reason: 'No leadId in event data' };

      case 'ASSIGN_TEAM_MEMBER':
        if (config.userId && eventData.leadId) {
          await this.prisma.lead.update({
            where: { id: eventData.leadId },
            data: { assignedToId: config.userId },
          });
          return { assigned: true, leadId: eventData.leadId, userId: config.userId };
        }
        break;

      case 'MOVE_LEAD_STAGE':
        if (config.stage && eventData.leadId) {
          await this.prisma.lead.update({
            where: { id: eventData.leadId },
            data: { stage: config.stage },
          });
          return { moved: true, leadId: eventData.leadId, stage: config.stage };
        }
        break;

      case 'ADD_LABEL':
        if (config.label && eventData.leadId) {
          await this.prisma.leadLabel.create({
            data: { name: config.label, leadId: eventData.leadId },
          });
          return { labeled: true, leadId: eventData.leadId, label: config.label };
        }
        break;
    }

    return { skipped: true, reason: 'Missing required data or unknown action type' };
  }
}
