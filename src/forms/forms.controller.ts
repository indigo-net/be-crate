import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from 'src/common/decorators/roles.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { FormsService } from './forms.service';
import { CreateFormDto } from './dto/create-form.dto';
import { UpdateFormDto } from './dto/update-form.dto';
import { GetFormsQueryDto } from './dto/get-forms-query.dto';

@ApiTags('Forms')
@ApiBearerAuth()
@Controller('forms')
@Roles('ADMIN')
export class FormsController {
  constructor(private formsService: FormsService) {}

  @ApiOperation({ summary: '폼 생성 (질문 포함)' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateFormDto,
  ) {
    const form = await this.formsService.create(userId, dto);
    return {
      id: form.id,
      title: form.title,
      description: form.description,
      status: form.status,
      selectionMethod: form.selectionMethod,
      startDate: form.startDate,
      endDate: form.endDate,
      targetCount: form.targetCount,
      standbyCount: form.standbyCount,
      publicToken: form.publicToken,
      authorId: form.authorId,
      authorEmail: form.author.email,
      evaluatorIds: [],
      questionIds: form.questions.map((q: any) => q.id),
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
    };
  }

  @ApiOperation({ summary: '폼 목록 조회' })
  @Get()
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: GetFormsQueryDto,
  ) {
    return this.formsService.findAll(userId, query);
  }

  @ApiOperation({ summary: '폼 상세 조회 (질문 포함)' })
  @Get(':formId')
  async findOne(@Param('formId') formId: string) {
    return this.formsService.findById(formId);
  }

  @ApiOperation({ summary: '폼 수정 (DRAFT만 가능)' })
  @Patch(':formId')
  async update(
    @Param('formId') formId: string,
    @Body() dto: UpdateFormDto,
  ) {
    return this.formsService.update(formId, dto);
  }

  @ApiOperation({ summary: '폼 삭제 (DRAFT만 가능)' })
  @Delete(':formId')
  async remove(@Param('formId') formId: string) {
    await this.formsService.remove(formId);
    return null;
  }

  @ApiOperation({ summary: '폼 발행 (DRAFT → PUBLISHED/SCHEDULED)' })
  @Post(':formId/publish')
  async publish(@Param('formId') formId: string) {
    return this.formsService.publish(formId);
  }

  @ApiOperation({ summary: '폼 종료 (PUBLISHED → CLOSED)' })
  @Post(':formId/close')
  async close(@Param('formId') formId: string) {
    return this.formsService.close(formId);
  }
}
