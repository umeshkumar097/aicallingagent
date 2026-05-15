import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import crypto from 'crypto';

@Injectable()
export class IntegrationsService {
  private readonly logger = new Logger(IntegrationsService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  async findAll(orgId: string) {
    return this.prisma.integration.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async configureFacebook(orgId: string, config: {
    pageId?: string;
    accessToken?: string;
    appId?: string;
    appSecret?: string;
    leadGenWebhookUrl?: string;
  }) {
    const existing = await this.prisma.integration.findFirst({
      where: { organizationId: orgId, provider: 'facebook' },
    });

    if (existing) {
      return this.prisma.integration.update({
        where: { id: existing.id },
        data: {
          config: config as any,
          isActive: true,
          lastUsedAt: new Date(),
        },
      });
    }

    return this.prisma.integration.create({
      data: {
        provider: 'facebook',
        config: config as any,
        organizationId: orgId,
        isActive: true,
      },
    });
  }

  async configureGoogleForms(orgId: string, config: {
    formId?: string;
    webhookUrl?: string;
    secret?: string;
    fieldMapping?: Record<string, string>;
  }) {
    if (!config.secret) {
      config.secret = crypto.randomBytes(16).toString('hex');
    }

    const existing = await this.prisma.integration.findFirst({
      where: { organizationId: orgId, provider: 'google-forms' },
    });

    if (existing) {
      return this.prisma.integration.update({
        where: { id: existing.id },
        data: { config: config as any, isActive: true, lastUsedAt: new Date() },
      });
    }

    return this.prisma.integration.create({
      data: {
        provider: 'google-forms',
        config: config as any,
        organizationId: orgId,
        isActive: true,
      },
    });
  }

  async remove(orgId: string, id: string) {
    const integration = await this.prisma.integration.findFirst({
      where: { id, organizationId: orgId },
    });
    if (!integration) throw new NotFoundException('Integration not found');

    await this.prisma.integration.delete({ where: { id } });
    return { message: 'Integration removed' };
  }

  async testConnection(orgId: string, id: string) {
    const integration = await this.prisma.integration.findFirst({
      where: { id, organizationId: orgId },
    });
    if (!integration) throw new NotFoundException('Integration not found');

    const config = integration.config as any;

    try {
      switch (integration.provider) {
        case 'facebook': {
          if (config.accessToken) {
            const response = await axios.get(
              `https://graph.facebook.com/v21.0/me?access_token=${config.accessToken}`,
            );
            return {
              success: true,
              message: `Connected as ${response.data.name || 'Facebook user'}`,
            };
          }
          return { success: false, message: 'No access token configured' };
        }

        case 'google-forms': {
          return {
            success: true,
            message: `Webhook URL: ${config.webhookUrl || 'Not configured'}`,
          };
        }

        default:
          return { success: false, message: `Unknown provider: ${integration.provider}` };
      }
    } catch (err) {
      return {
        success: false,
        message: `Connection failed: ${err.response?.data?.error?.message || err.message}`,
      };
    }
  }
}
