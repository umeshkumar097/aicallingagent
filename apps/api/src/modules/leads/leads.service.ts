import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { LeadQueryDto } from './dto/lead-query.dto';
import { BulkActionDto } from './dto/bulk-action.dto';
import { LeadStage, Prisma } from '@prisma/client';

@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);

  constructor(private prisma: PrismaService) {}

  async findAll(orgId: string, query: LeadQueryDto) {
    const {
      page = 1,
      limit = 20,
      stage,
      source,
      assignedToId,
      dateFrom,
      dateTo,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Prisma.LeadWhereInput = { organizationId: orgId };

    if (stage) where.stage = stage;
    if (source) where.source = source;
    if (assignedToId) where.assignedToId = assignedToId;

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }

    if (search) {
      const term = `%${search}%`;
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
          createdBy: { select: { id: true, name: true } },
          labels: true,
          _count: { select: { activities: true, followUps: true, calls: true, messages: true } },
        },
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    };
  }

  async findOne(orgId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, organizationId: orgId },
      include: {
        assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
        createdBy: { select: { id: true, name: true } },
        labels: true,
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { user: { select: { id: true, name: true } } },
        },
        followUps: {
          orderBy: { dueDate: 'asc' },
          include: { user: { select: { id: true, name: true } } },
        },
        calls: { orderBy: { createdAt: 'desc' }, take: 10 },
        messages: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async create(orgId: string, userId: string, dto: CreateLeadDto) {
    const existing = await this.prisma.lead.findFirst({
      where: { phone: dto.phone, organizationId: orgId },
    });
    if (existing) {
      throw new BadRequestException('A lead with this phone number already exists');
    }

    const lead = await this.prisma.lead.create({
      data: {
        ...dto,
        customFields: dto.customFields || Prisma.JsonNull,
        organizationId: orgId,
        createdById: userId,
        source: dto.source || 'MANUAL',
        score: this.calculateLeadScore(dto),
      },
      include: {
        assignedTo: { select: { id: true, name: true } },
        labels: true,
      },
    });

    await this.logActivity(lead.id, userId, 'lead_created', 'Lead created');
    return lead;
  }

  async update(orgId: string, id: string, dto: UpdateLeadDto) {
    const lead = await this.prisma.lead.findFirst({ where: { id, organizationId: orgId } });
    if (!lead) throw new NotFoundException('Lead not found');

    if (dto.phone && dto.phone !== lead.phone) {
      const dup = await this.prisma.lead.findFirst({
        where: { phone: dto.phone, organizationId: orgId, id: { not: id } },
      });
      if (dup) throw new BadRequestException('Another lead with this phone exists');
    }

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        ...dto,
        customFields: dto.customFields !== undefined ? dto.customFields : undefined,
        score: dto.score !== undefined ? dto.score : this.calculateLeadScore({ ...lead, ...dto }),
      },
      include: {
        assignedTo: { select: { id: true, name: true } },
        labels: true,
      },
    });

    if (dto.stage && dto.stage !== lead.stage) {
      await this.logActivity(id, null, 'stage_changed', `Stage changed from ${lead.stage} to ${dto.stage}`, {
        from: lead.stage,
        to: dto.stage,
      });
    }

    return updated;
  }

  async delete(orgId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({ where: { id, organizationId: orgId } });
    if (!lead) throw new NotFoundException('Lead not found');
    await this.prisma.lead.delete({ where: { id } });
    return { message: 'Lead deleted successfully' };
  }

  async importCsv(orgId: string, userId: string, records: Record<string, string>[]) {
    const results = { imported: 0, skipped: 0, errors: [] as string[] };

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      try {
        let phone = (row.phone || row.mobile || row.Phone || row.Mobile || '').trim();
        if (!phone) {
          results.errors.push(`Row ${i + 1}: Missing phone number`);
          results.skipped++;
          continue;
        }
        phone = phone.replace(/[\s-]/g, '');
        if (!phone.startsWith('+91')) {
          if (phone.startsWith('91') && phone.length === 12) phone = `+${phone}`;
          else if (phone.length === 10 && /^[6-9]/.test(phone)) phone = `+91${phone}`;
          else {
            results.errors.push(`Row ${i + 1}: Invalid phone format "${phone}"`);
            results.skipped++;
            continue;
          }
        }
        if (!/^\+91[6-9]\d{9}$/.test(phone)) {
          results.errors.push(`Row ${i + 1}: Invalid Indian phone number "${phone}"`);
          results.skipped++;
          continue;
        }

        const existing = await this.prisma.lead.findFirst({
          where: { phone, organizationId: orgId },
        });
        if (existing) {
          results.skipped++;
          continue;
        }

        const firstName = row.firstName || row.first_name || row.FirstName || row.name || row.Name || 'Unknown';
        const lastName = row.lastName || row.last_name || row.LastName || '';

        await this.prisma.lead.create({
          data: {
            firstName,
            lastName,
            phone,
            email: row.email || row.Email || undefined,
            company: row.company || row.Company || undefined,
            city: row.city || row.City || undefined,
            state: row.state || row.State || undefined,
            notes: row.notes || row.Notes || undefined,
            source: 'CSV_IMPORT',
            organizationId: orgId,
            createdById: userId,
            score: 5,
          },
        });

        results.imported++;
      } catch (err) {
        results.errors.push(`Row ${i + 1}: ${err.message}`);
        results.skipped++;
      }
    }

    return results;
  }

  async changeStage(orgId: string, id: string, stage: LeadStage) {
    const lead = await this.prisma.lead.findFirst({ where: { id, organizationId: orgId } });
    if (!lead) throw new NotFoundException('Lead not found');

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        stage,
        convertedAt: stage === 'CLOSED' ? new Date() : undefined,
      },
    });

    await this.logActivity(id, null, 'stage_changed', `Stage changed to ${stage}`, {
      from: lead.stage,
      to: stage,
    });

    return updated;
  }

  async assign(orgId: string, id: string, assignToUserId: string) {
    const lead = await this.prisma.lead.findFirst({ where: { id, organizationId: orgId } });
    if (!lead) throw new NotFoundException('Lead not found');

    const assignee = await this.prisma.user.findFirst({
      where: { id: assignToUserId, organizationId: orgId },
    });
    if (!assignee) throw new NotFoundException('User not found in your organization');

    const updated = await this.prisma.lead.update({
      where: { id },
      data: { assignedToId: assignToUserId },
      include: {
        assignedTo: { select: { id: true, name: true } },
      },
    });

    await this.logActivity(id, null, 'lead_assigned', `Lead assigned to ${assignee.name}`, {
      assignedTo: assignee.name,
    });

    return updated;
  }

  async getStageSummary(orgId: string) {
    const stages = await this.prisma.lead.groupBy({
      by: ['stage'],
      where: { organizationId: orgId },
      _count: { id: true },
    });

    const total = stages.reduce((sum, s) => sum + s._count.id, 0);

    const summary = stages.map((s) => ({
      stage: s.stage,
      count: s._count.id,
      percentage: total > 0 ? Math.round((s._count.id / total) * 100) : 0,
    }));

    return summary;
  }

  async bulkAction(orgId: string, dto: BulkActionDto) {
    const { leadIds, action, value } = dto;
    let count = 0;

    switch (action) {
      case 'delete':
        const deleteResult = await this.prisma.lead.deleteMany({
          where: { id: { in: leadIds }, organizationId: orgId },
        });
        count = deleteResult.count;
        break;

      case 'assign':
        if (!value) throw new BadRequestException('userId required for assign action');
        const assignResult = await this.prisma.lead.updateMany({
          where: { id: { in: leadIds }, organizationId: orgId },
          data: { assignedToId: value },
        });
        count = assignResult.count;
        break;

      case 'change_stage':
        if (!value) throw new BadRequestException('stage required for change_stage action');
        const stageResult = await this.prisma.lead.updateMany({
          where: { id: { in: leadIds }, organizationId: orgId },
          data: { stage: value as LeadStage },
        });
        count = stageResult.count;
        break;

      case 'add_label':
        if (!value) throw new BadRequestException('label required for add_label action');
        for (const leadId of leadIds) {
          await this.prisma.leadLabel.create({
            data: { name: value, leadId },
          }).catch(() => {});
        }
        count = leadIds.length;
        break;

      default:
        throw new BadRequestException(`Unknown action: ${action}`);
    }

    return { action, count, leadIds };
  }

  private calculateLeadScore(data: any): number {
    let score = 0;
    if (data.email) score += 10;
    if (data.company) score += 15;
    if (data.designation) score += 5;
    if (data.consentGiven) score += 10;
    if (data.source === 'FACEBOOK_ADS' || data.source === 'LANDING_PAGE') score += 5;
    if (data.source === 'REFERRAL') score += 20;
    return Math.min(score, 100);
  }

  private async logActivity(leadId: string, userId: string | null, type: string, description: string, metadata?: any) {
    await this.prisma.leadActivity.create({
      data: { leadId, userId, type, description, metadata: metadata || Prisma.JsonNull },
    }).catch((err) => this.logger.error('Failed to log activity', err));
  }
}
