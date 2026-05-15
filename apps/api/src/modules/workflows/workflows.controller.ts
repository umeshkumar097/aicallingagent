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
import { WorkflowsService } from './workflows.service';
import { CreateWorkflowDto } from './dto/create-workflow.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('workflows')
export class WorkflowsController {
  constructor(private workflowsService: WorkflowsService) {}

  @Get()
  findAll(
    @CurrentUser('organizationId') orgId: string,
    @Query() query: any,
  ) {
    return this.workflowsService.findAll(orgId, query);
  }

  @Post()
  create(
    @CurrentUser('organizationId') orgId: string,
    @Body() dto: CreateWorkflowDto,
  ) {
    return this.workflowsService.create(orgId, dto);
  }

  @Get(':id')
  findOne(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.workflowsService.findOne(orgId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body() dto: Partial<CreateWorkflowDto>,
  ) {
    return this.workflowsService.update(orgId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  delete(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.workflowsService.delete(orgId, id);
  }

  @Post(':id/test')
  testRun(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body('eventData') eventData?: any,
  ) {
    return this.workflowsService.testRun(orgId, id, eventData);
  }

  @Get(':id/logs')
  getLogs(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Query() query: any,
  ) {
    return this.workflowsService.getLogs(orgId, id, query);
  }
}
