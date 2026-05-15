import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Header,
} from '@nestjs/common';
import { CallStatus } from '@prisma/client';
import { CallsService } from './calls.service';
import { InitiateCallDto } from './dto/initiate-call.dto';
import { BulkCallDto } from './dto/bulk-call.dto';
import { SingleCallDto } from './dto/single-call.dto';
import { CsvCallDto } from './dto/csv-call.dto';
import { WebhookCallDto } from './dto/webhook-call.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';

@UseGuards(JwtAuthGuard)
@Controller('calls')
export class CallsController {
  constructor(private callsService: CallsService) {}

  @Post('initiate')
  initiate(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: InitiateCallDto,
  ) {
    return this.callsService.initiate(orgId, userId, dto);
  }

  @Post('bulk')
  bulk(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: BulkCallDto,
  ) {
    return this.callsService.bulk(orgId, userId, dto);
  }

  @Post('single')
  single(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SingleCallDto,
  ) {
    return this.callsService.initiateSingle(orgId, userId, dto);
  }

  @Post('csv')
  csvBulk(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CsvCallDto,
  ) {
    return this.callsService.initiateCsvBulk(orgId, userId, dto);
  }

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  webhook(
    @Body() dto: WebhookCallDto,
  ) {
    return this.callsService.initiateWebhook(dto);
  }

  @Get()
  findAll(
    @CurrentUser('organizationId') orgId: string,
    @Query() query: any,
  ) {
    return this.callsService.findAll(orgId, query);
  }

  @Get('live')
  getActiveCalls(@CurrentUser('organizationId') orgId: string) {
    return this.callsService.getActiveCalls(orgId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.callsService.findOne(orgId, id);
  }

  @Get(':id/transcript')
  getTranscript(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.callsService.getTranscript(orgId, id);
  }

  @Get(':id/recording')
  getRecording(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.callsService.getRecording(orgId, id);
  }

  @Post(':id/retry')
  retry(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.callsService.retry(orgId, userId, id);
  }

  @Public()
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: CallStatus,
    @Body('eventData') eventData?: any,
  ) {
    return this.callsService.updateStatus(id, status, eventData);
  }

  @Public()
  @Post('twilio-voice')
  @HttpCode(HttpStatus.OK)
  @Header('Content-Type', 'text/xml')
  async handleTwilioVoice(@Body() body: any) {
    return this.callsService.handleTwilioVoice(body);
  }

  @Public()
  @Post('twilio-record-complete')
  @HttpCode(HttpStatus.OK)
  @Header('Content-Type', 'text/xml')
  async handleTwilioRecordComplete(@Body() body: any) {
    return this.callsService.handleTwilioRecordComplete(body);
  }
}
