import {
  IsString,
  IsOptional,
  IsEnum,
  IsObject,
  IsArray,
  IsBoolean,
} from 'class-validator';
import { WorkflowTriggerType, WorkflowActionType } from '@prisma/client';

export class CreateWorkflowDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsEnum(WorkflowTriggerType)
  triggerType: WorkflowTriggerType;

  @IsOptional()
  @IsObject()
  triggerConfig?: Record<string, any>;

  @IsArray()
  actions: {
    type: WorkflowActionType;
    config: Record<string, any>;
    order: number;
  }[];
}
