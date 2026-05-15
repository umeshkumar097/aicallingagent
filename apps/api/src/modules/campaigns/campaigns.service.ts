import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { CampaignStatus } from '@prisma/client';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name);

  constructor(
    private prisma: PrismaService,
    @InjectQueue('campaigns') private campaignQueue: Queue,
  ) {}

  async findAll(orgId: string, query?: { page?: number; limit?: number; status?: CampaignStatus }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { organizationId: orgId };
    if (query?.status) where.status = query?.status;

    const [data, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          createdBy: { select: { id: true, name: true } },
          _count: { select: { campaignLeads: true } },
        },
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(orgId: string, id: string) {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id, organizationId: orgId },
      include: {
        createdBy: { select: { id: true, name: true } },
        campaignLeads: {
          include: {
            lead: { select: { id: true, firstName: true, lastName: true, phone: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
    return campaign;
  }

  async create(orgId: string, userId: string, dto: CreateCampaignDto) {
    const campaign = await this.prisma.campaign.create({
      data: {
        name: dto.name,
        description: dto.description,
        type: dto.type,
        status: dto.scheduledAt ? 'SCHEDULED' : 'DRAFT',
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        config: dto.config || undefined,
        organizationId: orgId,
        createdById: userId,
      },
    });

    if (dto.leadIds && dto.leadIds.length > 0) {
      await this.addLeads(orgId, campaign.id, dto.leadIds);
    }

    if (dto.scheduledAt) {
      const delay = new Date(dto.scheduledAt).getTime() - Date.now();
      if (delay > 0) {
        await this.campaignQueue.add(
          'execute-campaign',
          { campaignId: campaign.id, orgId, userId, language: dto.language },
          { delay, jobId: `campaign-${campaign.id}` },
        );
      }
    }

    return campaign;
  }

  async update(orgId: string, id: string, dto: Partial<CreateCampaignDto>) {
    const campaign = await this.prisma.campaign.findFirst({ where: { id, organizationId: orgId } });
    if (!campaign) throw new NotFoundException('Campaign not found');

    if (campaign.status === 'RUNNING' || campaign.status === 'COMPLETED') {
      throw new BadRequestException('Cannot update a running or completed campaign');
    }

    const updated = await this.prisma.campaign.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        config: dto.config,
        status: dto.scheduledAt ? 'SCHEDULED' : undefined,
      },
    });

    return updated;
  }

  async delete(orgId: string, id: string) {
    const campaign = await this.prisma.campaign.findFirst({ where: { id, organizationId: orgId } });
    if (!campaign) throw new NotFoundException('Campaign not found');

    await this.campaignQueue.remove(`campaign-${campaign.id}`).catch(() => {});

    await this.prisma.campaign.delete({ where: { id } });
    return { message: 'Campaign deleted' };
  }

  async start(orgId: string, id: string, userId: string) {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id, organizationId: orgId },
      include: { campaignLeads: true },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    if (campaign.status === 'RUNNING') {
      throw new BadRequestException('Campaign is already running');
    }
    if (campaign.campaignLeads.length === 0) {
      throw new BadRequestException('Campaign has no leads to process');
    }

    await this.prisma.campaign.update({
      where: { id },
      data: { status: 'RUNNING', startedAt: new Date() },
    });

    await this.campaignQueue.add('execute-campaign', {
      campaignId: id,
      orgId,
      userId,
      type: campaign.type,
    });

    return { message: 'Campaign started' };
  }

  async pause(orgId: string, id: string) {
    const campaign = await this.prisma.campaign.findFirst({ where: { id, organizationId: orgId } });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (campaign.status !== 'RUNNING') throw new BadRequestException('Campaign is not running');

    await this.prisma.campaign.update({
      where: { id },
      data: { status: 'PAUSED' },
    });

    await this.campaignQueue.remove(`campaign-${campaign.id}`).catch(() => {});

    return { message: 'Campaign paused' };
  }

  async addLeads(orgId: string, campaignId: string, leadIds: string[]) {
    const campaign = await this.prisma.campaign.findFirst({ where: { id: campaignId, organizationId: orgId } });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const existing = await this.prisma.campaignLead.findMany({
      where: { campaignId, leadId: { in: leadIds } },
      select: { leadId: true },
    });
    const existingIds = new Set(existing.map((e) => e.leadId));

    const newLeadIds = leadIds.filter((id) => !existingIds.has(id));

    if (newLeadIds.length > 0) {
      await this.prisma.campaignLead.createMany({
        data: newLeadIds.map((leadId) => ({ campaignId, leadId })),
        skipDuplicates: true,
      });
    }

    return { added: newLeadIds.length, skipped: leadIds.length - newLeadIds.length };
  }

  async getStats(orgId: string, id: string) {
    const campaign = await this.prisma.campaign.findFirst({ where: { id, organizationId: orgId } });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const leads = await this.prisma.campaignLead.findMany({
      where: { campaignId: id },
      select: { status: true, deliveredAt: true, openedAt: true, clickedAt: true },
    });

    return {
      totalLeads: leads.length,
      delivered: leads.filter((l) => l.deliveredAt).length,
      opened: leads.filter((l) => l.openedAt).length,
      clicked: leads.filter((l) => l.clickedAt).length,
      pending: leads.filter((l) => l.status === 'PENDING').length,
    };
  }
}
