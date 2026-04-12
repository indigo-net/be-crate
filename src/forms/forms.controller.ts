import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { FormStatus } from 'generated/prisma/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FormsService } from './forms.service';
import { CreateFormDto } from './dto/create-form.dto';
import { UpdateFormDto } from './dto/update-form.dto';
import { FindAllFormsQueryDto } from './dto/find-all-forms-query.dto';

@ApiTags('Forms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('forms')
export class FormsController {
  constructor(private readonly formsService: FormsService) {}

  @Post()
  @ApiOperation({ summary: '새로운 폼 생성' })
  @ApiResponse({ status: 201, description: '생성 성공' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateFormDto,
  ) {
    return this.formsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: '내 폼 목록 조회', description: '상태 필터, 정렬, 페이지네이션을 지원합니다.' })
  @ApiQuery({ name: 'status', enum: FormStatus, required: false })
  @ApiQuery({ name: 'sortBy', enum: ['createdAt', 'updatedAt', 'title'], required: false })
  @ApiQuery({ name: 'order', enum: ['asc', 'desc'], required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  @ApiResponse({ status: 200, description: '조회 성공' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: FindAllFormsQueryDto,
  ) {
    return this.formsService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: '폼 상세 조회' })
  @ApiParam({ name: 'id', description: '폼 ID' })
  @ApiResponse({ status: 200, description: '조회 성공' })
  @ApiResponse({ status: 404, description: '폼을 찾을 수 없음' })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.formsService.findOne(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '폼 정보 수정' })
  @ApiParam({ name: 'id', description: '폼 ID' })
  @ApiResponse({ status: 200, description: '수정 성공' })
  @ApiResponse({ status: 404, description: '폼을 찾을 수 없음' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFormDto,
  ) {
    return this.formsService.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '폼 삭제 (Soft Delete)' })
  @ApiParam({ name: 'id', description: '폼 ID' })
  @ApiResponse({ status: 200, description: '삭제 성공' })
  @ApiResponse({ status: 404, description: '폼을 찾을 수 없음' })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.formsService.remove(userId, id);
  }
}
