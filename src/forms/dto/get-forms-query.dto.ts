import { IsOptional, IsEnum, IsIn } from 'class-validator';
import { FormStatus } from 'generated/prisma/enums';

export class GetFormsQueryDto {
  @IsOptional()
  @IsIn(['creator', 'evaluator'])
  filter?: 'creator' | 'evaluator';

  @IsOptional()
  @IsEnum(FormStatus)
  status?: FormStatus;
}
