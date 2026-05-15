import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  async handleFacebookLeads(body: any, query: any) {
    const verifyToken = this.configService.get<string>('webhooks.facebookVerifyToken');

    if (query['hub_mode'] === 'subscribe' && query['hub_verify_token'] === verifyToken) {
      return query['hub_challenge'];
    }

    if (body?.entry) {
      for (const entry of body.entry) {
        for (const change of entry.changes || []) {
          if (change.field === 'leadgen') {
            await this.processFacebookLead(change.value);
          }
        }
      }
    }

    return { status: 'received' };
  }

  private async processFacebookLead(leadData: any) {
    try {
      const fieldData = leadData.field_data || [];

      const getField = (name: string): string | undefined => {
        const field = fieldData.find(
          (f: any) => f.name?.toLowerCase() === name.toLowerCase(),
        );
        return field?.values?.[0];
      };

      const firstName = getField('first_name') || getField('full_name') || 'Facebook Lead';
      const lastName = getField('last_name') || '';
      const phone = getField('phone_number') || getField('phone') || getField('mobile');
      const email = getField('email');
      const company = getField('company_name') || getField('company');

      if (!phone && !email) {
        this.logger.warn('Facebook lead has no phone or email, skipping');
        return;
      }

      let formattedPhone = phone || '';
      if (formattedPhone) {
        formattedPhone = formattedPhone.replace(/[\s-]/g, '');
        if (!formattedPhone.startsWith('+')) {
          if (formattedPhone.startsWith('91') && formattedPhone.length === 12) {
            formattedPhone = `+${formattedPhone}`;
          } else if (formattedPhone.length === 10 && /^[6-9]/.test(formattedPhone)) {
            formattedPhone = `+91${formattedPhone}`;
          } else {
            formattedPhone = `+91${formattedPhone}`;
          }
        }
      }

      const org = await this.prisma.organization.findFirst({ orderBy: { createdAt: 'asc' } });
      if (!org) {
        this.logger.error('No organization found for Facebook lead');
        return;
      }

      const existingPhone = formattedPhone
        ? await this.prisma.lead.findFirst({
            where: { phone: formattedPhone, organizationId: org.id },
          })
        : null;

      const existingEmail = email
        ? await this.prisma.lead.findFirst({
            where: { email, organizationId: org.id },
          })
        : null;

      if (existingPhone || existingEmail) {
        this.logger.log('Facebook lead already exists, updating');
        const existing = existingPhone || existingEmail;
        await this.prisma.lead.update({
          where: { id: existing!.id },
          data: {
            ...(firstName && { firstName }),
            ...(lastName && { lastName }),
            ...(email && { email }),
            ...(company && { company }),
          },
        });
        return;
      }

      await this.prisma.lead.create({
        data: {
          firstName: firstName || 'Facebook Lead',
          lastName,
          phone: formattedPhone || `+91${Date.now()}`,
          email,
          company,
          source: 'FACEBOOK_ADS',
          organizationId: org.id,
        },
      });

      this.logger.log(`Facebook lead created: ${firstName} ${lastName}`);
    } catch (err) {
      this.logger.error('Failed to process Facebook lead', err);
    }
  }

  async handleGoogleForm(body: any, headers: any) {
    const secret = this.configService.get<string>('webhooks.googleFormsSecret');
    const providedSecret = headers['x-webhook-secret'] || headers['X-Webhook-Secret'];

    if (secret && providedSecret !== secret) {
      throw new BadRequestException('Invalid webhook secret');
    }

    try {
      const formData = body;

      if (Array.isArray(formData)) {
        for (const response of formData) {
          await this.processGoogleFormResponse(response);
        }
      } else {
        await this.processGoogleFormResponse(formData);
      }

      return { status: 'processed' };
    } catch (err) {
      this.logger.error('Failed to process Google Form submission', err);
      throw new BadRequestException('Failed to process form');
    }
  }

  private async processGoogleFormResponse(data: any) {
    const firstName = data.name || data.Name || data.full_name || data.firstName || 'Form Lead';
    const phone = data.phone || data.Phone || data.mobile || data['Phone Number'] || '';
    const email = data.email || data.Email || data['Email Address'];
    const company = data.company || data.Company || data['Company Name'];

    let formattedPhone = phone.toString().replace(/[\s-]/g, '');
    if (formattedPhone && !formattedPhone.startsWith('+')) {
      if (formattedPhone.startsWith('91') && formattedPhone.length === 12) {
        formattedPhone = `+${formattedPhone}`;
      } else if (formattedPhone.length === 10 && /^[6-9]/.test(formattedPhone)) {
        formattedPhone = `+91${formattedPhone}`;
      } else {
        formattedPhone = `+91${formattedPhone}`;
      }
    }

    const org = await this.prisma.organization.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!org) return;

    if (formattedPhone && /^\+91[6-9]\d{9}$/.test(formattedPhone)) {
      const existing = await this.prisma.lead.findFirst({
        where: { phone: formattedPhone, organizationId: org.id },
      });
      if (existing) {
        await this.prisma.lead.update({
          where: { id: existing.id },
          data: { email, company },
        });
        return;
      }
    }

    const customFields: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (!['name', 'phone', 'email', 'company', 'Name', 'Phone', 'Email', 'Company'].includes(key)) {
        customFields[key] = value;
      }
    }

    await this.prisma.lead.create({
      data: {
        firstName: typeof firstName === 'string' ? firstName : 'Form Lead',
        phone: formattedPhone || `+91${Date.now()}`,
        email,
        company,
        source: 'GOOGLE_FORM',
        organizationId: org.id,
        customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
      },
    });
  }
}
