import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@UseGuards(JwtAuthGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('users')
  getUsers(@Query() query: any) {
    return this.adminService.getUsers(query);
  }

  @Patch('users/:id')
  updateUser(
    @Param('id') id: string,
    @Body() dto: { isActive?: boolean; role?: string },
  ) {
    return this.adminService.updateUser(id, dto);
  }

  @Get('subscriptions')
  getSubscriptions(@Query() query: any) {
    return this.adminService.getAllSubscriptions(query);
  }

  @Get('revenue')
  getRevenue() {
    return this.adminService.getRevenue();
  }

  @Get('usage')
  getUsage(@Query() query: any) {
    return this.adminService.getUsage(query);
  }

  @Get('logs')
  getAuditLogs(@Query() query: any) {
    return this.adminService.getAuditLogs(query);
  }

  @Post('settings')
  updateSettings(@Body() dto: Record<string, any>) {
    return this.adminService.updateSystemSettings(dto);
  }

  @Get('wallet')
  getWallets(@Query() query: any) {
    return this.adminService.getWallets(query);
  }

  @Post('wallet/add-funds')
  addWalletFunds(@Body() dto: { organizationId: string; amount: number; note?: string }) {
    return this.adminService.addWalletFunds(dto.organizationId, dto.amount, dto.note);
  }

  @Get('kyc')
  getKyc(@Query() query: { page?: number; limit?: number; status?: string }) {
    return this.adminService.getAllKyc(query);
  }

  @Patch('kyc/:id/review')
  reviewKyc(@Param('id') id: string, @Body() dto: { status: 'APPROVED' | 'REJECTED'; notes?: string }) {
    return this.adminService.reviewKyc(id, dto.status, dto.notes);
  }
}
