import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CallsService } from '../calls/calls.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';

@Processor('campaigns')
export class CampaignsProcessor extends WorkerHost {
  private readonly logger = new Logger(CampaignsProcessor.name);

  constructor(
    private prisma: PrismaService,
    private callsService: CallsService,
    private whatsAppService: WhatsAppService,
  ) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    this.logger.log(`Processing campaign job ${job.id}`);

    switch (job.name) {
      case 'execute-campaign':
        return this.executeCampaign(job);
      default:
        this.logger.warn(`Unknown job: ${job.name}`);
    }
  }

  private async executeCampaign(job: Job) {
    const { campaignId, orgId, userId, type, language } = job.data;

    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        campaignLeads: {
          where: { status: 'PENDING' },
          include: { lead: true },
        },
      },
    });

    if (!campaign) {
      this.logger.error(`Campaign ${campaignId} not found`);
      return;
    }

    this.logger.log(`Executing campaign ${campaign.name} with ${campaign.campaignLeads.length} leads`);

    let processed = 0;
    let failed = 0;

    for (const cl of campaign.campaignLeads) {
      try {
        if (campaign.type === 'AI_CALL') {
          await this.callsService.initiate(orgId, userId, {
            leadId: cl.leadId,
            language: language || 'hinglish',
            campaignId,
          });
        } else if (campaign.type === 'WHATSAPP') {
          const templateConfig = (campaign.config as any)?.template;
          await this.whatsAppService.sendMessage(orgId, userId, {
            leadId: cl.leadId,
            content: templateConfig?.body || 'Hello! This is a message from Aiclex.',
            type: templateConfig?.name ? 'template' : 'text',
            templateName: templateConfig?.name,
          });
        }

        await this.prisma.campaignLead.update({
          where: { id: cl.id },
          data: { status: 'DELIVERED', deliveredAt: new Date() },
        });

        processed++;
      } catch (err) {
        this.logger.error(`Failed to process campaign lead ${cl.id}`, err);
        await this.prisma.campaignLead.update({
          where: { id: cl.id },
          data: { status: 'FAILED', metadata: { error: err.message } },
        });
        failed++;
      }

      await job.updateProgress({
        processed,
        failed,
        total: campaign.campaignLeads.length,
      });
    }

    await this.prisma.campaign.update({
      where: { id: campaignId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    return { campaignId, processed, failed, total: campaign.campaignLeads.length };
  }
}
