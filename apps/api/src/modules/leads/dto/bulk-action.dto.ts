import { IsArray, IsString, IsEnum, IsOptional, IsIn } from 'class-validator';

export class BulkActionDto {
  @IsArray()
  @IsString({ each: true })
  leadIds: string[];

  @IsString()
  @IsIn(['assign', 'delete', 'change_stage', 'add_label'])
  action: string;

  @IsOptional()
  @IsString()
  value?: string;
}
