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
import { Roles } from 'src/common/decorators/roles.decorator';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { ReorderQuestionsDto } from './dto/reorder-questions.dto';

@Controller('forms/:formId/questions')
export class QuestionsController {
  constructor(private questionsService: QuestionsService) {}

  @Get()
  async findAll(@Param('formId') formId: string) {
    return this.questionsService.findAllByFormId(formId);
  }

  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Param('formId') formId: string,
    @Body() dto: CreateQuestionDto,
  ) {
    return this.questionsService.create(formId, dto);
  }

  @Patch('reorder')
  @Roles('ADMIN')
  async reorder(
    @Param('formId') formId: string,
    @Body() dto: ReorderQuestionsDto,
  ) {
    return this.questionsService.reorder(formId, dto);
  }

  @Patch(':questionId')
  @Roles('ADMIN')
  async update(
    @Param('formId') formId: string,
    @Param('questionId') questionId: string,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.questionsService.update(formId, questionId, dto);
  }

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
