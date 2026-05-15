import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { WhatsAppService } from './whatsapp.service';
import { SendMessageDto } from './dto/send-message.dto';
import { CreateTemplateDto } from './dto/create-template.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';

@Controller('whatsapp')
export class WhatsAppController {
  constructor(private whatsAppService: WhatsAppService) {}

  @UseGuards(JwtAuthGuard)
  @Get('inbox')
  getInbox(
    @CurrentUser('organizationId') orgId: string,
    @Query() query: any,
  ) {
    return this.whatsAppService.getInbox(orgId, query);
  }

  @UseGuards(JwtAuthGuard)
  @Get('inbox/:id')
  getConversation(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.whatsAppService.getConversation(orgId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('send')
  sendMessage(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.whatsAppService.sendMessage(orgId, userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('templates')
  createTemplate(
    @CurrentUser('organizationId') orgId: string,
    @Body() dto: CreateTemplateDto,
  ) {
    return this.whatsAppService.createTemplate(orgId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('templates')
  getTemplates(@CurrentUser('organizationId') orgId: string) {
    return this.whatsAppService.getTemplates(orgId);
  }

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  handleWebhook(@Body() body: any) {
    return this.whatsAppService.handleWebhook(body);
  }

  @Public()
  @Get('webhook')
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ) {
    return this.whatsAppService.handleWebhookVerification(mode, token, challenge);
  }

  @UseGuards(JwtAuthGuard)
  @Post('bulk')
  sendBulk(
    @CurrentUser('organizationId') orgId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: { leadIds: string[]; content: string; type?: string; templateName?: string },
  ) {
    return this.whatsAppService.sendBulk(orgId, userId, dto);
  }
}
