import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Headers,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { Public } from '../../common/decorators/public.decorator';

@Controller('webhooks')
export class WebhooksController {
  constructor(private webhooksService: WebhooksService) {}

  @Public()
  @Post('facebook-leads')
  @HttpCode(HttpStatus.OK)
  handleFacebookLeads(@Body() body: any, @Query() query: any) {
    return this.webhooksService.handleFacebookLeads(body, query);
  }

  @Public()
  @Get('facebook-leads')
  verifyFacebook(@Query() query: any) {
    const verifyToken = process.env.FACEBOOK_LEADS_VERIFY_TOKEN || 'aiclex_fb_2024';
    if (query['hub_mode'] === 'subscribe' && query['hub_verify_token'] === verifyToken) {
      return query['hub_challenge'];
    }
    throw new Error('Verification failed');
  }

  @Public()
  @Post('google-forms')
  @HttpCode(HttpStatus.OK)
  handleGoogleForm(@Body() body: any, @Headers() headers: any) {
    return this.webhooksService.handleGoogleForm(body, headers);
  }
}
