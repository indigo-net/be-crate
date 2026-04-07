import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma/prisma.service';
import { BusinessException } from 'src/common/errors/business.exception';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { ReorderQuestionsDto } from './dto/reorder-questions.dto';

@Injectable()
export class QuestionsService {
  constructor(private prisma: PrismaService) {}

  async findAllByFormId(formId: string) {
    await this.assertFormExists(formId);

    return this.prisma.question.findMany({
      where: { formId },
      orderBy: { order: 'asc' },
    });
  }

  async create(formId: string, dto: CreateQuestionDto) {
    const form = await this.assertFormExists(formId);
    this.assertDraft(form);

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
    const form = await this.assertFormExists(formId);
    this.assertDraft(form);
    await this.assertQuestionBelongsToForm(questionId, formId);

    const { options, ...rest } = dto;
    const data: any = { ...rest };
    if (options !== undefined) data.options = options;

    return this.prisma.question.update({
      where: { id: questionId },
      data,
    });
  }

  async remove(formId: string, questionId: string) {
    const form = await this.assertFormExists(formId);
    this.assertDraft(form);
    await this.assertQuestionBelongsToForm(questionId, formId);

    await this.prisma.question.delete({ where: { id: questionId } });
    return null;
  }

  async reorder(formId: string, dto: ReorderQuestionsDto) {
    const form = await this.assertFormExists(formId);
    this.assertDraft(form);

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

  private async assertFormExists(formId: string) {
    const form = await this.prisma.form.findUnique({
      where: { id: formId },
    });

    if (!form) {
      throw new BusinessException('NOT_FOUND', '폼을 찾을 수 없습니다.', 404);
    }

    return form;
  }

  private assertDraft(form: { status: string }) {
    if (form.status !== 'DRAFT') {
      throw new BusinessException(
        'UNPROCESSABLE_ENTITY',
        'DRAFT 상태의 폼에서만 질문을 수정할 수 있습니다.',
        422,
      );
    }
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
