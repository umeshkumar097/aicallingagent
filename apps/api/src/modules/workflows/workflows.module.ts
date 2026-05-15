import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { WorkflowsController } from './workflows.controller';
import { WorkflowsService } from './workflows.service';
import { WorkflowsProcessor } from './workflows.processor';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'workflows' }),
    BullModule.registerQueue({ name: 'calls' }),
  ],
  controllers: [WorkflowsController],
  providers: [WorkflowsService, WorkflowsProcessor],
  exports: [WorkflowsService],
})
export class WorkflowsModule {}
