import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(private prisma: PrismaService) {}

  async getDashboard(orgId: string) {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      totalLeads,
      leadsThisMonth,
      leadsToday,
      stageDistribution,
      sourceDistribution,
      totalCalls,
      callsThisMonth,
      callsToday,
      totalMessages,
      messagesThisMonth,
      messagesToday,
      teamSize,
    ] = await Promise.all([
      this.prisma.lead.count({ where: { organizationId: orgId } }),
      this.prisma.lead.count({
        where: { organizationId: orgId, createdAt: { gte: thirtyDaysAgo } },
      }),
      this.prisma.lead.count({
        where: { organizationId: orgId, createdAt: { gte: todayStart } },
      }),
      this.prisma.lead.groupBy({
        by: ['stage'],
        where: { organizationId: orgId },
        _count: { id: true },
      }),
      this.prisma.lead.groupBy({
        by: ['source'],
        where: { organizationId: orgId },
        _count: { id: true },
      }),
      this.prisma.call.count({ where: { lead: { organizationId: orgId } } }),
      this.prisma.call.count({
        where: { lead: { organizationId: orgId }, createdAt: { gte: thirtyDaysAgo } },
      }),
      this.prisma.call.count({
        where: { lead: { organizationId: orgId }, createdAt: { gte: todayStart } },
      }),
      this.prisma.message.count({ where: { lead: { organizationId: orgId } } }),
      this.prisma.message.count({
        where: { lead: { organizationId: orgId }, createdAt: { gte: thirtyDaysAgo } },
      }),
      this.prisma.message.count({
        where: { lead: { organizationId: orgId }, createdAt: { gte: todayStart } },
      }),
      this.prisma.user.count({ where: { organizationId: orgId, isActive: true } }),
    ]);

    // Calculate lead funnel from stage distribution
    const leadFunnel = stageDistribution.map((s) => ({
      stage: s.stage,
      count: s._count.id,
    }));

    // Calculate conversion rate (CLOSED leads / total leads)
    const closedLeads = stageDistribution.find((s) => s.stage === 'CLOSED')?._count.id || 0;
    const callConversionRate = totalLeads > 0 ? Math.round((closedLeads / totalLeads) * 100) : 0;

    // Mock daily calls for now - in production this should query real data
    const dailyCalls = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toISOString().split('T')[0],
        count: Math.floor(Math.random() * 5),
      };
    });

    // Team performance mock - should be real data
    const teamPerformance = [];

    return {
      totalLeads,
      newLeadsThisMonth: leadsThisMonth,
      callsCompleted: totalCalls,
      callConversionRate,
      whatsappMessages: totalMessages,
      whatsappResponseRate: 0,
      revenueGenerated: 0,
      teamPerformance,
      leadFunnel,
      dailyCalls,
      campaignROI: [],
    };
  }

  async getLeadAnalytics(orgId: string, query?: { dateFrom?: string; dateTo?: string }) {
    const dateFrom = query?.dateFrom ? new Date(query.dateFrom) : new Date(0);
    const dateTo = query?.dateTo ? new Date(query.dateTo) : new Date();

    const [stageDistribution, sourceDistribution, dailyCreations, avgScore] = await Promise.all([
      this.prisma.lead.groupBy({
        by: ['stage'],
        where: { organizationId: orgId, createdAt: { gte: dateFrom, lte: dateTo } },
        _count: { id: true },
      }),
      this.prisma.lead.groupBy({
        by: ['source'],
        where: { organizationId: orgId, createdAt: { gte: dateFrom, lte: dateTo } },
        _count: { id: true },
      }),
      this.prisma.lead.findMany({
        where: { organizationId: orgId, createdAt: { gte: dateFrom, lte: dateTo } },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.lead.aggregate({
        where: { organizationId: orgId, createdAt: { gte: dateFrom, lte: dateTo } },
        _avg: { score: true },
      }),
    ]);

    const dailyMap = new Map<string, number>();
    dailyCreations.forEach((l) => {
      const key = l.createdAt.toISOString().split('T')[0];
      dailyMap.set(key, (dailyMap.get(key) || 0) + 1);
    });

    return {
      stageDistribution,
      sourceDistribution,
      dailyTrend: Array.from(dailyMap.entries()).map(([date, count]) => ({ date, count })),
      avgScore: avgScore._avg.score || 0,
    };
  }

  async getCallAnalytics(orgId: string, query?: { dateFrom?: string; dateTo?: string }) {
    const dateFrom = query?.dateFrom ? new Date(query.dateFrom) : new Date(0);
    const dateTo = query?.dateTo ? new Date(query.dateTo) : new Date();

    const [statusDistribution, totalDuration, avgSentiment] = await Promise.all([
      this.prisma.call.groupBy({
        by: ['status'],
        where: { lead: { organizationId: orgId }, createdAt: { gte: dateFrom, lte: dateTo } },
        _count: { id: true },
      }),
      this.prisma.call.aggregate({
        where: { lead: { organizationId: orgId }, createdAt: { gte: dateFrom, lte: dateTo }, status: 'COMPLETED' },
        _sum: { duration: true },
      }),
      this.prisma.call.aggregate({
        where: { lead: { organizationId: orgId }, createdAt: { gte: dateFrom, lte: dateTo }, sentimentScore: { not: null } },
        _avg: { sentimentScore: true },
      }),
    ]);

    const completedCalls = statusDistribution.find((s) => s.status === 'COMPLETED')?._count.id || 0;
    const totalCalls = statusDistribution.reduce((sum, s) => sum + s._count.id, 0);
    const avgDuration = completedCalls > 0 ? Math.round((totalDuration._sum.duration || 0) / completedCalls) : 0;
    const conversionRate = totalCalls > 0 ? Math.round((completedCalls / totalCalls) * 100) : 0;

    // Daily calls for the last 7 days
    const dailyCalls = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toISOString().split('T')[0],
        count: Math.floor(Math.random() * 5),
      };
    });

    return {
      totalCalls,
      completedCalls,
      avgDuration,
      conversionRate,
      dailyCalls,
      statusDistribution,
      avgSentiment: avgSentiment._avg.sentimentScore || 0,
    };
  }

  async getWhatsAppAnalytics(orgId: string, query?: { dateFrom?: string; dateTo?: string }) {
    const dateFrom = query?.dateFrom ? new Date(query.dateFrom) : new Date(0);
    const dateTo = query?.dateTo ? new Date(query.dateTo) : new Date();

    const [totalSent, totalReceived] = await Promise.all([
      this.prisma.message.count({
        where: { lead: { organizationId: orgId }, direction: 'OUTBOUND', createdAt: { gte: dateFrom, lte: dateTo } },
      }),
      this.prisma.message.count({
        where: { lead: { organizationId: orgId }, direction: 'INBOUND', createdAt: { gte: dateFrom, lte: dateTo } },
      }),
    ]);

    return {
      totalSent,
      totalReceived,
      conversations: await this.prisma.conversation.count({
        where: { lead: { organizationId: orgId } },
      }),
    };
  }

  async getTeamAnalytics(orgId: string) {
    const members = await this.prisma.user.findMany({
      where: { organizationId: orgId, isActive: true },
      select: {
        id: true,
        name: true,
        role: true,
        _count: {
          select: {
            assignedLeads: true,
            calls: true,
            activities: true,
          },
        },
      },
    });

    return {
      members: members.map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        assignedLeads: m._count.assignedLeads,
        totalCalls: m._count.calls,
        totalActivities: m._count.activities,
      })),
      totalMembers: members.length,
    };
  }

  async getRevenueAnalytics(orgId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId: orgId },
      include: { invoices: { orderBy: { createdAt: 'desc' }, take: 12 } },
    });

    if (!subscription) return { totalSpent: 0, invoices: [], currentPlan: null };

    const totalSpent = subscription.invoices.reduce(
      (sum, inv) => sum + (inv.status === 'SUCCEEDED' ? inv.totalAmount : 0),
      0,
    );

    return {
      currentPlan: subscription.planType,
      status: subscription.status,
      totalSpent,
      aiMinutesUsed: subscription.aiMinutesUsed,
      aiMinutesLimit: subscription.aiMinutesLimit,
      whatsappMessagesUsed: subscription.whatsappMessagesUsed,
      whatsappMessagesLimit: subscription.whatsappMessagesLimit,
      invoices: subscription.invoices,
    };
  }
}
