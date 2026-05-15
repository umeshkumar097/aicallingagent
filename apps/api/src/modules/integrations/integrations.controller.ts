import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { IntegrationsService } from './integrations.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('integrations')
export class IntegrationsController {
  constructor(private integrationsService: IntegrationsService) {}

  @Get()
  findAll(@CurrentUser('organizationId') orgId: string) {
    return this.integrationsService.findAll(orgId);
  }

  @Post('facebook')
  configureFacebook(
    @CurrentUser('organizationId') orgId: string,
    @Body() config: any,
  ) {
    return this.integrationsService.configureFacebook(orgId, config);
  }

  @Post('google-forms')
  configureGoogleForms(
    @CurrentUser('organizationId') orgId: string,
    @Body() config: any,
  ) {
    return this.integrationsService.configureGoogleForms(orgId, config);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.integrationsService.remove(orgId, id);
  }

  @Post(':id/test')
  testConnection(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.integrationsService.testConnection(orgId, id);
  }
}
