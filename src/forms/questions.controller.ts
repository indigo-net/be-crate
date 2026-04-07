import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from 'src/common/decorators/roles.decorator';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { ReorderQuestionsDto } from './dto/reorder-questions.dto';

@ApiTags('Questions')
@ApiBearerAuth()
@Controller('forms/:formId/questions')
export class QuestionsController {
  constructor(private questionsService: QuestionsService) {}

  @ApiOperation({ summary: '질문 목록 조회' })
  @Get()
  async findAll(@Param('formId') formId: string) {
    return this.questionsService.findAllByFormId(formId);
  }

  @ApiOperation({ summary: '질문 추가 (DRAFT만 가능)' })
  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Param('formId') formId: string,
    @Body() dto: CreateQuestionDto,
  ) {
    return this.questionsService.create(formId, dto);
  }

  @ApiOperation({ summary: '질문 순서 변경 (DRAFT만 가능)' })
  @Patch('reorder')
  @Roles('ADMIN')
  async reorder(
    @Param('formId') formId: string,
    @Body() dto: ReorderQuestionsDto,
  ) {
    return this.questionsService.reorder(formId, dto);
  }

  @ApiOperation({ summary: '질문 수정 (DRAFT만 가능)' })
  @Patch(':questionId')
  @Roles('ADMIN')
  async update(
    @Param('formId') formId: string,
    @Param('questionId') questionId: string,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.questionsService.update(formId, questionId, dto);
  }

  @ApiOperation({ summary: '질문 삭제 (DRAFT만 가능)' })
  @Delete(':questionId')
  @Roles('ADMIN')
  async remove(
    @Param('formId') formId: string,
    @Param('questionId') questionId: string,
  ) {
    await this.questionsService.remove(formId, questionId);
    return null;
  }
}
