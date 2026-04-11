import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateFormDto {
  @ApiPropertyOptional({ description: '폼 제목 수정' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ description: '폼 설명 수정' })
  @IsString()
  @IsOptional()
  description?: string;
}
