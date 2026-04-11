import { IsOptional, IsEnum, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { FormStatus } from 'generated/prisma/enums';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class FindAllFormsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: '폼 상태 필터', enum: FormStatus })
  @IsOptional()
  @IsEnum(FormStatus)
  status?: FormStatus;

  @ApiPropertyOptional({
    description: '정렬 기준',
    enum: ['createdAt', 'updatedAt', 'title'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'title'])
  sortBy: 'createdAt' | 'updatedAt' | 'title' = 'createdAt';
}
