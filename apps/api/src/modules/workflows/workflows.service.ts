import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateWorkflowDto } from './dto/create-workflow.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Prisma } from '@prisma/client';

@Injectable()
export class WorkflowsService {
  private readonly logger = new Logger(WorkflowsService.name);

  constructor(
    private prisma: PrismaService,
    @InjectQueue('workflows') private workflowQueue: Queue,
  ) {}

  async findAll(orgId: string, query?: { page?: number; limit?: number }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.workflow.findMany({
        where: { organizationId: orgId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.workflow.count({ where: { organizationId: orgId } }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(orgId: string, id: string) {
    const workflow = await this.prisma.workflow.findFirst({
      where: { id, organizationId: orgId },
      include: {
        logs: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { user: { select: { id: true, name: true } } },
        },
      },
    });
    if (!workflow) throw new NotFoundException('Workflow not found');
    return workflow;
  }

  async create(orgId: string, dto: CreateWorkflowDto) {
    if (!dto.actions || dto.actions.length === 0) {
      throw new BadRequestException('At least one action is required');
    }

    const workflow = await this.prisma.workflow.create({
      data: {
        name: dto.name,
        description: dto.description,
        isActive: dto.isActive ?? true,
        triggerType: dto.triggerType,
        triggerConfig: dto.triggerConfig || Prisma.JsonNull,
        actions: dto.actions as any,
        organizationId: orgId,
      },
    });

    return workflow;
  }

  async update(orgId: string, id: string, dto: Partial<CreateWorkflowDto>) {
    const workflow = await this.prisma.workflow.findFirst({ where: { id, organizationId: orgId } });
    if (!workflow) throw new NotFoundException('Workflow not found');

    const updated = await this.prisma.workflow.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        isActive: dto.isActive,
        triggerType: dto.triggerType,
        triggerConfig: dto.triggerConfig as any,
        actions: dto.actions as any,
      },
    });

    return updated;
  }

  async delete(orgId: string, id: string) {
    const workflow = await this.prisma.workflow.findFirst({ where: { id, organizationId: orgId } });
    if (!workflow) throw new NotFoundException('Workflow not found');

    await this.prisma.workflow.delete({ where: { id } });
    return { message: 'Workflow deleted' };
  }

  async trigger(workflowId: string, eventData: any, orgId?: string) {
    const where: any = { id: workflowId };
    if (orgId) where.organizationId = orgId;

    const workflow = await this.prisma.workflow.findFirst({ where });
    if (!workflow || !workflow.isActive) return;

    await this.workflowQueue.add('execute-workflow', {
      workflowId: workflow.id,
      triggerType: workflow.triggerType,
      actions: workflow.actions,
      eventData,
      orgId: workflow.organizationId,
    });

    this.logger.log(`Workflow ${workflow.id} triggered for ${workflow.triggerType}`);
  }

  async testRun(orgId: string, id: string, eventData?: any) {
    const workflow = await this.prisma.workflow.findFirst({ where: { id, organizationId: orgId } });
    if (!workflow) throw new NotFoundException('Workflow not found');

    const startTime = Date.now();
    const results: any[] = [];

    for (const action of (workflow.actions as any[]) || []) {
      try {
        const result = await this.executeAction(workflow, action, eventData || {});
        results.push({ action: action.type, status: 'success', result });
      } catch (err) {
        results.push({ action: action.type, status: 'failed', error: err.message });
      }
    }

    const duration = Date.now() - startTime;

    await this.prisma.workflowLog.create({
      data: {
        workflowId: id,
        event: 'test_run',
        status: results.some((r) => r.status === 'failed') ? 'partial' : 'success',
        input: eventData || {},
        output: results as any,
        duration,
      },
    });

    return { workflowId: id, results, duration };
  }

  async getLogs(orgId: string, id: string, query?: { page?: number; limit?: number }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.workflowLog.findMany({
        where: { workflowId: id, workflow: { organizationId: orgId } },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true } } },
      }),
      this.prisma.workflowLog.count({
        where: { workflowId: id, workflow: { organizationId: orgId } },
      }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  private async executeAction(workflow: any, action: any, eventData: any): Promise<any> {
    const { type, config } = action;

    switch (type) {
      case 'SEND_WHATSAPP':
        return { action: 'SEND_WHATSAPP', message: 'WhatsApp action queued', config };

      case 'TRIGGER_AI_CALL':
        return { action: 'TRIGGER_AI_CALL', queued: true, config, message: `AI call queued for lead ${eventData?.leadId || 'unknown'}` };

      case 'ASSIGN_TEAM_MEMBER':
        if (config.userId && eventData.leadId) {
          await this.prisma.lead.update({
            where: { id: eventData.leadId },
            data: { assignedToId: config.userId },
          });
          return { action: 'ASSIGN_TEAM_MEMBER', leadId: eventData.leadId, userId: config.userId };
        }
        return { action: 'ASSIGN_TEAM_MEMBER', skipped: true };

      case 'MOVE_LEAD_STAGE':
        if (config.stage && eventData.leadId) {
          await this.prisma.lead.update({
            where: { id: eventData.leadId },
            data: { stage: config.stage },
          });
          return { action: 'MOVE_LEAD_STAGE', leadId: eventData.leadId, stage: config.stage };
        }
        return { action: 'MOVE_LEAD_STAGE', skipped: true };

      case 'ADD_LABEL':
        if (config.label && eventData.leadId) {
          await this.prisma.leadLabel.create({
            data: { name: config.label, leadId: eventData.leadId },
          });
          return { action: 'ADD_LABEL', leadId: eventData.leadId, label: config.label };
        }
        return { action: 'ADD_LABEL', skipped: true };

      case 'NOTIFY_MANAGER':
        return { action: 'NOTIFY_MANAGER', notified: true, config };

      default:
        return { action: type, status: 'unknown_action' };
    }
  }
}
