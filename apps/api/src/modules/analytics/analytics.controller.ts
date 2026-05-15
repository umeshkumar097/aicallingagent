import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('dashboard')
  getDashboard(@CurrentUser('organizationId') orgId: string) {
    return this.analyticsService.getDashboard(orgId);
  }

  @Get('leads')
  getLeadAnalytics(
    @CurrentUser('organizationId') orgId: string,
    @Query() query: any,
  ) {
    return this.analyticsService.getLeadAnalytics(orgId, query);
  }

  @Get('calls')
  getCallAnalytics(
    @CurrentUser('organizationId') orgId: string,
    @Query() query: any,
  ) {
    return this.analyticsService.getCallAnalytics(orgId, query);
  }

  @Get('whatsapp')
  getWhatsAppAnalytics(
    @CurrentUser('organizationId') orgId: string,
    @Query() query: any,
  ) {
    return this.analyticsService.getWhatsAppAnalytics(orgId, query);
  }

  @Get('team')
  getTeamAnalytics(@CurrentUser('organizationId') orgId: string) {
    return this.analyticsService.getTeamAnalytics(orgId);
  }

  @Get('revenue')
  getRevenueAnalytics(@CurrentUser('organizationId') orgId: string) {
    return this.analyticsService.getRevenueAnalytics(orgId);
  }
}
