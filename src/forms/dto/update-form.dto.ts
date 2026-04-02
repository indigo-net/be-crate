import {
  IsString, IsOptional, IsEnum, IsDateString, IsInt, Min,
} from 'class-validator';
import { SelectionMethod } from 'generated/prisma/enums';

export class UpdateFormDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(SelectionMethod)
  selectionMethod?: SelectionMethod;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  targetCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  standbyCount?: number;
}
