import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma/prisma.service';
import { BusinessException } from 'src/common/errors/business.exception';
import { getFormOrThrow, assertDraft } from 'src/common/helpers/form.helpers';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { ReorderQuestionsDto } from './dto/reorder-questions.dto';

@Injectable()
export class QuestionsService {
  constructor(private prisma: PrismaService) {}

  async findAllByFormId(formId: string) {
    await getFormOrThrow(this.prisma, formId);

    return this.prisma.question.findMany({
      where: { formId },
      orderBy: { order: 'asc' },
    });
  }

  async create(formId: string, dto: CreateQuestionDto) {
    const form = await getFormOrThrow(this.prisma, formId);
    assertDraft(form);

    return this.prisma.question.create({
      data: {
        formId,
        type: dto.type,
        title: dto.title,
        description: dto.description ?? null,
        required: dto.required ?? false,
        order: dto.order,
        options: dto.options ?? undefined,
        maxScore: dto.maxScore ?? 100,
        weight: dto.weight ?? 1.0,
      },
    });
  }

  async update(formId: string, questionId: string, dto: UpdateQuestionDto) {
    const form = await getFormOrThrow(this.prisma, formId);
    assertDraft(form);
    await this.assertQuestionBelongsToForm(questionId, formId);

    const { options, ...rest } = dto;
    const data: Record<string, unknown> = { ...rest };
    if (options !== undefined) data.options = options;

    return this.prisma.question.update({
      where: { id: questionId },
      data,
    });
  }

  async remove(formId: string, questionId: string) {
    const form = await getFormOrThrow(this.prisma, formId);
    assertDraft(form);
    await this.assertQuestionBelongsToForm(questionId, formId);

    await this.prisma.question.delete({ where: { id: questionId } });
    return null;
  }

  async reorder(formId: string, dto: ReorderQuestionsDto) {
    const form = await getFormOrThrow(this.prisma, formId);
    assertDraft(form);

    const existingQuestions = await this.prisma.question.findMany({
      where: { formId },
      select: { id: true },
    });

    const existingIds = new Set(existingQuestions.map((q) => q.id));
    const invalidIds = dto.questionIds.filter((id) => !existingIds.has(id));

    if (invalidIds.length > 0) {
      throw new BusinessException(
        'VALIDATION_ERROR',
        `해당 폼에 속하지 않는 질문 ID가 포함되어 있습니다: ${invalidIds.join(', ')}`,
        400,
      );
    }

    await this.prisma.$transaction(
      dto.questionIds.map((id, index) =>
        this.prisma.question.update({
          where: { id },
          data: { order: index },
        }),
      ),
    );

    return this.prisma.question.findMany({
      where: { formId },
      orderBy: { order: 'asc' },
    });
  }

  private async assertQuestionBelongsToForm(
    questionId: string,
    formId: string,
  ) {
    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!question || question.formId !== formId) {
      throw new BusinessException(
        'NOT_FOUND',
        '질문을 찾을 수 없습니다.',
        404,
      );
    }

    return question;
  }
}
