import {
  IsString, IsOptional, IsEnum, IsDateString, IsInt, IsArray, ValidateNested, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SelectionMethod } from 'generated/prisma/enums';
import { CreateQuestionDto } from 'src/questions/dto/create-question.dto';

export class CreateFormDto {
  @IsString()
  title: string;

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

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuestionDto)
  questions: CreateQuestionDto[];
}
