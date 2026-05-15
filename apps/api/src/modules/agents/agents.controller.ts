import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AgentsService } from './agents.service';
import { AiAgentService } from '../calls/services/ai-agent.service';
import { CreateAgentDto } from './dto/create-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('agents')
export class AgentsController {
  constructor(
    private agentsService: AgentsService,
    private aiAgentService: AiAgentService,
  ) {}

  @Get()
  findAll(@CurrentUser('organizationId') orgId: string) {
    return this.agentsService.findAll(orgId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.agentsService.findOne(orgId, id);
  }

  @Post()
  create(
    @CurrentUser('organizationId') orgId: string,
    @Body() dto: CreateAgentDto,
  ) {
    return this.agentsService.create(orgId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateAgentDto,
  ) {
    return this.agentsService.update(orgId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  delete(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.agentsService.delete(orgId, id);
  }

  @Post(':id/test')
  async test(
    @CurrentUser('organizationId') orgId: string,
    @Param('id') id: string,
    @Body('message') message: string,
    @Body('conversation') conversation?: { role: string; content: string }[],
  ) {
    const agent = await this.agentsService.findOne(orgId, id);
    const conv = (conversation || []).map((m) => ({
      role: m.role as 'system' | 'user' | 'assistant',
      content: m.content,
    }));
    conv.push({ role: 'user', content: message });

    const result = await this.aiAgentService.processConversation(
      conv,
      agent.language || 'hinglish',
      undefined,
      agent.id,
    );

    return result;
  }
}
