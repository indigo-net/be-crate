import { IsOptional, IsEnum, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { FormStatus } from '@prisma/client';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class FindAllFormsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: '폼 상태 필터', enum: FormStatus })
  @IsOptional()
  @IsEnum(FormStatus)
  status?: FormStatus;

  @ApiPropertyOptional({
    description: '정렬 기준',
    enum: ['created_at', 'updated_at', 'title'],
    default: 'created_at',
  })
  @IsOptional()
  @IsIn(['created_at', 'updated_at', 'title'])
  sortBy: 'created_at' | 'updated_at' | 'title' = 'created_at';
}
