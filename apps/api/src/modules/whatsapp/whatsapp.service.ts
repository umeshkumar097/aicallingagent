import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { SendMessageDto } from './dto/send-message.dto';
import { CreateTemplateDto } from './dto/create-template.dto';
import axios from 'axios';

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);
  private readonly baseUrl = 'https://graph.facebook.com/v21.0';

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  private getPhoneNumberId(): string {
    return this.configService.get<string>('whatsapp.phoneNumberId') || '';
  }

  private getApiKey(): string {
    return this.configService.get<string>('whatsapp.apiKey') || '';
  }

  private getHeaders() {
    return {
      Authorization: `Bearer ${this.getApiKey()}`,
      'Content-Type': 'application/json',
    };
  }

  async getInbox(orgId: string, query?: { page?: number; limit?: number; search?: string }) {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {
      lead: { organizationId: orgId },
    };

    if (query?.search) {
      where.lead = {
        organizationId: orgId,
        OR: [
          { firstName: { contains: query.search, mode: 'insensitive' } },
          { lastName: { contains: query.search, mode: 'insensitive' } },
          { phone: { contains: query.search } },
        ],
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { lastMessageAt: { sort: 'desc', nulls: 'last' } },
        include: {
          lead: {
             select: { id: true, firstName: true, lastName: true, phone: true },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          _count: { select: { messages: true } },
        },
      }),
      this.prisma.conversation.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getConversation(orgId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        lead: { organizationId: orgId },
      },
      include: {
        lead: {
           select: { id: true, firstName: true, lastName: true, phone: true, company: true },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        },
      },
    });

    if (!conversation) throw new NotFoundException('Conversation not found');

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { unread: 0 },
    });

    return conversation;
  }

  async sendMessage(orgId: string, userId: string, dto: SendMessageDto) {
    let conversationId = dto.conversationId;
    let leadId = dto.leadId;

    if (!conversationId && !leadId) {
      throw new BadRequestException('Either conversationId or leadId is required');
    }

    if (!conversationId && leadId) {
      const conversation = await this.prisma.conversation.findFirst({
        where: { leadId, lead: { organizationId: orgId } },
      });
      if (conversation) {
        conversationId = conversation.id;
      } else {
        const conv = await this.prisma.conversation.create({
          data: { leadId },
        });
        conversationId = conv.id;
      }
    }

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { lead: true },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');

    const phoneNumberId = this.getPhoneNumberId();
    const recipientPhone = conversation.lead.phone.replace('+', '');

    let waMessageId: string | null = null;

    if (dto.type === 'template') {
      waMessageId = await this.sendTemplateMessage(phoneNumberId, recipientPhone, dto);
    } else {
      const messageData: any = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipientPhone,
        type: dto.type || 'text',
      };

      if (dto.type === 'text' || !dto.type) {
        messageData.text = { body: dto.content || '' };
      } else if (dto.type === 'image') {
        messageData.image = { link: dto.mediaUrl, caption: dto.content };
      } else if (dto.type === 'audio') {
        messageData.audio = { link: dto.mediaUrl };
      } else if (dto.type === 'document') {
        messageData.document = { link: dto.mediaUrl, caption: dto.content };
      } else if (dto.type === 'interactive') {
        messageData.interactive = JSON.parse(dto.content || '{}');
      }

      try {
        const response = await axios.post(
          `${this.baseUrl}/${phoneNumberId}/messages`,
          messageData,
          { headers: this.getHeaders() },
        );
        waMessageId = response.data?.messages?.[0]?.id || null;
      } catch (err) {
        this.logger.error('WhatsApp send failed', err.response?.data || err.message);
        throw new BadRequestException(
          `WhatsApp send failed: ${err.response?.data?.error?.message || err.message}`,
        );
      }
    }

    const message = await this.prisma.message.create({
      data: {
        waMessageId,
        conversationId: conversationId!,
        leadId: conversation.leadId,
        userId,
        direction: 'OUTBOUND',
        type: (dto.type as any) || 'TEXT',
        content: dto.content || '',
        mediaUrl: dto.mediaUrl,
      },
    });

    await this.prisma.conversation.update({
      where: { id: conversationId! },
      data: { lastMessageAt: new Date() },
    });

    return message;
  }

  private async sendTemplateMessage(
    phoneNumberId: string,
    to: string,
    dto: SendMessageDto,
  ): Promise<string | null> {
    const templateData: any = {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: dto.templateName,
        language: { code: dto.language || 'en' },
      },
    };

    const components: any[] = [];

    if (dto.headerParams) {
      components.push({
        type: 'header',
        parameters: Object.values(dto.headerParams).map((v) => ({ type: 'text', text: v })),
      });
    }

    if (dto.bodyParams) {
      components.push({
        type: 'body',
        parameters: Object.values(dto.bodyParams).map((v) => ({ type: 'text', text: v })),
      });
    }

    if (components.length > 0) {
      templateData.template.components = components;
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/${phoneNumberId}/messages`,
        templateData,
        { headers: this.getHeaders() },
      );
      return response.data?.messages?.[0]?.id || null;
    } catch (err) {
      this.logger.error('Template send failed', err.response?.data || err.message);
      throw new BadRequestException(
        `Template send failed: ${err.response?.data?.error?.message || err.message}`,
      );
    }
  }

  async createTemplate(orgId: string, dto: CreateTemplateDto) {
    const phoneNumberId = this.getPhoneNumberId();

    let waTemplateId: string | null = null;
    let waStatus: string | null = null;

    try {
      const templateData: any = {
        name: dto.name,
        language: dto.language,
        category: dto.category.toUpperCase(),
        components: [
          {
            type: 'BODY',
            text: dto.body,
          },
        ],
      };

      if (dto.headerType && dto.headerContent) {
        templateData.components.unshift({
          type: dto.headerType.toUpperCase(),
          [dto.headerType === 'image' || dto.headerType === 'video' ? 'example' : 'text']:
            dto.headerType === 'text'
              ? { text: dto.headerContent }
              : { header_handle: [dto.headerContent] },
        });
      }

      if (dto.footerText) {
        templateData.components.push({
          type: 'FOOTER',
          text: dto.footerText,
        });
      }

      if (dto.buttons && dto.buttons.length > 0) {
        templateData.components.push({
          type: 'BUTTONS',
          buttons: dto.buttons,
        });
      }

      const response = await axios.post(
        `${this.baseUrl}/${phoneNumberId}/message_templates`,
        templateData,
        { headers: this.getHeaders() },
      );
      waTemplateId = response.data?.id;
      waStatus = response.data?.status;
    } catch (err) {
      this.logger.warn('Could not create template on WhatsApp Cloud API', err.response?.data || err.message);
    }

    const template = await this.prisma.messageTemplate.create({
      data: {
        organizationId: orgId,
        name: dto.name,
        category: dto.category,
        language: dto.language,
        body: dto.body,
        headerType: dto.headerType,
        headerContent: dto.headerContent,
        footerText: dto.footerText,
        buttons: dto.buttons || undefined,
        waTemplateId,
        waStatus,
        isApproved: false,
      },
    });

    return template;
  }

  async getTemplates(orgId: string) {
    return this.prisma.messageTemplate.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async handleWebhook(body: any) {
    const entry = body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;

    if (!value) return { status: 'ignored' };

    const messages = value.messages || [];
    const metadata = value.metadata;

    for (const msg of messages) {
      try {
        const fromNumber = `+${msg.from}`;
        const lead = await this.prisma.lead.findFirst({
          where: { phone: fromNumber },
        });

        let leadId: string;
        if (lead) {
          leadId = lead.id;
        } else {
          const org = await this.prisma.organization.findFirst({ orderBy: { createdAt: 'asc' } });
          if (!org) continue;
          const newLead = await this.prisma.lead.create({
            data: {
              firstName: `WA-${msg.from.slice(-4)}`,
              phone: fromNumber,
              source: 'WHATSAPP',
              organizationId: org.id,
            },
          });
          leadId = newLead.id;
        }

        let conversation = await this.prisma.conversation.findFirst({
          where: { leadId },
        });
        if (!conversation) {
          conversation = await this.prisma.conversation.create({
            data: {
              leadId,
              waConvId: msg.id,
            },
          });
        }

        let contentType: string = 'TEXT';
        let content = '';
        let mediaUrl: string | null = null;

        if (msg.type === 'text') {
          content = msg.text?.body || '';
        } else if (msg.type === 'image') {
          contentType = 'IMAGE';
          content = msg.image?.caption || '';
          mediaUrl = msg.image?.id
            ? await this.getMediaUrl(msg.image.id)
            : null;
        } else if (msg.type === 'audio') {
          contentType = 'AUDIO';
          mediaUrl = msg.audio?.id
            ? await this.getMediaUrl(msg.audio.id)
            : null;
        } else if (msg.type === 'document') {
          contentType = 'DOCUMENT';
          content = msg.document?.caption || '';
          mediaUrl = msg.document?.id
            ? await this.getMediaUrl(msg.document.id)
            : null;
        } else if (msg.type === 'interactive') {
          contentType = 'INTERACTIVE';
          content = msg.interactive?.button_reply?.title ||
                    msg.interactive?.list_reply?.title ||
                    JSON.stringify(msg.interactive);
        } else if (msg.type === 'button') {
          content = msg.button?.text || '';
        }

        await this.prisma.message.create({
          data: {
            waMessageId: msg.id,
            conversationId: conversation.id,
            leadId,
            direction: 'INBOUND',
            type: contentType as any,
            content,
            mediaUrl,
          },
        });

        await this.prisma.conversation.update({
          where: { id: conversation.id },
          data: {
            lastMessageAt: new Date(),
            unread: { increment: 1 },
          },
        });

        await this.prisma.lead.update({
          where: { id: leadId },
          data: { lastContactedAt: new Date() },
        });
      } catch (err) {
        this.logger.error('Failed to process WhatsApp webhook message', err);
      }
    }

    return { status: 'processed' };
  }

  private async getMediaUrl(mediaId: string): Promise<string | null> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/${mediaId}`,
        { headers: this.getHeaders() },
      );
      return response.data?.url || null;
    } catch {
      return null;
    }
  }

  async handleWebhookVerification(mode: string, token: string, challenge: string) {
    const verifyToken = this.configService.get<string>('whatsapp.webhookVerifyToken');

    if (mode === 'subscribe' && token === verifyToken) {
      return challenge;
    }
    throw new BadRequestException('Verification failed');
  }

  async sendBulk(orgId: string, userId: string, dto: { leadIds: string[]; content: string; type?: string; templateName?: string }) {
    const results = { sent: 0, failed: 0, errors: [] as string[] };

    for (const leadId of dto.leadIds) {
      try {
        await this.sendMessage(orgId, userId, {
          leadId,
          content: dto.content,
          type: dto.type || 'text',
          templateName: dto.templateName,
        });
        results.sent++;
      } catch (err) {
        results.failed++;
        results.errors.push(`Lead ${leadId}: ${err.message}`);
      }
    }

    return results;
  }
}
