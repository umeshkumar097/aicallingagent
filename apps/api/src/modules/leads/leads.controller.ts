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
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { LeadStage } from '@prisma/client';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { LeadQueryDto } from './dto/lead-query.dto';
import { BulkActionDto } from './dto/bulk-action.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ParseCsvPipe } from '../../common/pipes/parse-csv.pipe';
import { UserRole } from '@prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('leads')
export class LeadsController {
  constructor(private leadsService: LeadsService) {}

  @Get()
  findAll(
    @CurrentUser('organizationId') orgId: string,
    @Query() query: LeadQueryDto,
  ) {
    return this.leadsService.findAll(orgId, query);
  }

  @Get('stages')
  getStageSummary(@CurrentUser('organizationId') orgId: string) {
    return this.leadsService.getStageSummary(orgId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.leadsService.findOne(orgId, id);
  }

  @Post()
  create(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateLeadDto,
  ) {
    return this.leadsService.create(orgId, userId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateLeadDto,
  ) {
    return this.leadsService.update(orgId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  delete(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.leadsService.delete(orgId, id);
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  importCsv(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @UploadedFile(ParseCsvPipe) records: Record<string, string>[],
  ) {
    return this.leadsService.importCsv(orgId, userId, records);
  }

  @Patch(':id/stage')
  changeStage(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body('stage') stage: LeadStage,
  ) {
    return this.leadsService.changeStage(orgId, id, stage);
  }

  @Post(':id/assign')
  @HttpCode(HttpStatus.OK)
  assign(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body('userId') assignToUserId: string,
  ) {
    return this.leadsService.assign(orgId, id, assignToUserId);
  }

  @Post('bulk-action')
  @HttpCode(HttpStatus.OK)
  bulkAction(
    @CurrentUser('organizationId') orgId: string,
    @Body() dto: BulkActionDto,
  ) {
    return this.leadsService.bulkAction(orgId, dto);
  }
}
