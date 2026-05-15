import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CampaignStatus } from '@prisma/client';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('campaigns')
export class CampaignsController {
  constructor(private campaignsService: CampaignsService) {}

  @Get()
  findAll(
    @CurrentUser('organizationId') orgId: string,
    @Query() query: any,
  ) {
    return this.campaignsService.findAll(orgId, query);
  }

  @Post()
  create(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCampaignDto,
  ) {
    return this.campaignsService.create(orgId, userId, dto);
  }

  @Get(':id')
  findOne(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.findOne(orgId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body() dto: Partial<CreateCampaignDto>,
  ) {
    return this.campaignsService.update(orgId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  delete(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.delete(orgId, id);
  }

  @Post(':id/start')
  start(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.start(orgId, id, userId);
  }

  @Post(':id/pause')
  pause(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.pause(orgId, id);
  }

  @Post(':id/leads')
  addLeads(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body('leadIds') leadIds: string[],
  ) {
    return this.campaignsService.addLeads(orgId, id, leadIds);
  }

  @Get(':id/stats')
  getStats(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.getStats(orgId, id);
  }
}
