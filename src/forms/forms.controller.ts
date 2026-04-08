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
import { toFormResponse, toFormDetailResponse } from './forms.mapper';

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
    return toFormResponse(form);
  }

  @ApiOperation({ summary: '폼 목록 조회' })
  @Get()
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: GetFormsQueryDto,
  ) {
    const forms = await this.formsService.findAll(userId, query);
    return forms.map(toFormResponse);
  }

  @ApiOperation({ summary: '폼 상세 조회 (질문 포함)' })
  @Get(':formId')
  async findOne(@Param('formId') formId: string) {
    const form = await this.formsService.findById(formId);
    return toFormDetailResponse(form);
  }

  @ApiOperation({ summary: '폼 수정 (DRAFT만 가능)' })
  @Patch(':formId')
  async update(
    @Param('formId') formId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateFormDto,
  ) {
    const form = await this.formsService.update(formId, userId, dto);
    return toFormResponse(form);
  }

  @ApiOperation({ summary: '폼 삭제 (DRAFT만 가능)' })
  @Delete(':formId')
  async remove(
    @Param('formId') formId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.formsService.remove(formId, userId);
    return null;
  }

  @ApiOperation({ summary: '폼 발행 (DRAFT → PUBLISHED/SCHEDULED)' })
  @Post(':formId/publish')
  async publish(
    @Param('formId') formId: string,
    @CurrentUser('id') userId: string,
  ) {
    const form = await this.formsService.publish(formId, userId);
    return toFormResponse(form);
  }

  @ApiOperation({ summary: '폼 종료 (PUBLISHED → CLOSED)' })
  @Post(':formId/close')
  async close(
    @Param('formId') formId: string,
    @CurrentUser('id') userId: string,
  ) {
    const form = await this.formsService.close(formId, userId);
    return toFormResponse(form);
  }
}
