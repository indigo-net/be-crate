import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma/prisma.service';
import { BusinessException } from 'src/common/errors/business.exception';
import { CreateFormDto } from './dto/create-form.dto';
import { UpdateFormDto } from './dto/update-form.dto';
import { GetFormsQueryDto } from './dto/get-forms-query.dto';
import { v4 as uuidv4 } from 'uuid';
import { Form, Question, Prisma } from 'generated/prisma/client';

@Injectable()
export class FormsService {
  constructor(private prisma: PrismaService) {}

  async create(authorId: string, dto: CreateFormDto) {
    const { questions, startDate, endDate, ...formData } = dto;

    return this.prisma.form.create({
      data: {
        ...formData,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        authorId,
        questions: {
          create: questions.map((q) => ({
            type: q.type,
            title: q.title,
            description: q.description ?? null,
            required: q.required ?? false,
            order: q.order,
            options: q.options ?? undefined,
            maxScore: q.maxScore ?? 100,
            weight: q.weight ?? 1.0,
          })),
        },
      },
      include: {
        author: { select: { email: true } },
        questions: { select: { id: true }, orderBy: { order: 'asc' } },
      },
    });
  }

  async findAll(userId: string, query: GetFormsQueryDto) {
    const where: Prisma.FormWhereInput = {};

    if (query.filter === 'creator') {
      where.authorId = userId;
    }
    // filter=evaluator는 Phase 2(FormEvaluator) 이후 구현

    if (query.status) {
      where.status = query.status;
    }

    const forms = await this.prisma.form.findMany({
      where,
      include: {
        author: { select: { email: true } },
        questions: { select: { id: true }, orderBy: { order: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return forms.map((form) => this.toFormResponse(form));
  }

  async findById(formId: string) {
    const form = await this.prisma.form.findUnique({
      where: { id: formId },
      include: {
        author: { select: { email: true } },
        questions: { orderBy: { order: 'asc' } },
      },
    });

    if (!form) {
      throw new BusinessException('NOT_FOUND', '폼을 찾을 수 없습니다.', 404);
    }

    return this.toFormDetailResponse(form);
  }

  async update(formId: string, dto: UpdateFormDto) {
    const form = await this.prisma.form.findUnique({ where: { id: formId } });

    if (!form) {
      throw new BusinessException('NOT_FOUND', '폼을 찾을 수 없습니다.', 404);
    }

    if (form.status !== 'DRAFT') {
      throw new BusinessException(
        'UNPROCESSABLE_ENTITY',
        'DRAFT 상태의 폼만 수정할 수 있습니다.',
        422,
      );
    }

    const { startDate, endDate, ...rest } = dto;
    const data: Prisma.FormUpdateInput = { ...rest };
    if (startDate !== undefined) data.startDate = new Date(startDate);
    if (endDate !== undefined) data.endDate = new Date(endDate);

    const updated = await this.prisma.form.update({
      where: { id: formId },
      data,
      include: {
        author: { select: { email: true } },
        questions: { select: { id: true }, orderBy: { order: 'asc' } },
      },
    });

    return this.toFormResponse(updated);
  }

  async remove(formId: string) {
    const form = await this.prisma.form.findUnique({ where: { id: formId } });

    if (!form) {
      throw new BusinessException('NOT_FOUND', '폼을 찾을 수 없습니다.', 404);
    }

    if (form.status !== 'DRAFT') {
      throw new BusinessException(
        'UNPROCESSABLE_ENTITY',
        'DRAFT 상태의 폼만 삭제할 수 있습니다.',
        422,
      );
    }

    await this.prisma.form.delete({ where: { id: formId } });
    return null;
  }

  async publish(formId: string) {
    const form = await this.prisma.form.findUnique({ where: { id: formId } });

    if (!form) {
      throw new BusinessException('NOT_FOUND', '폼을 찾을 수 없습니다.', 404);
    }

    if (form.status !== 'DRAFT') {
      throw new BusinessException(
        'UNPROCESSABLE_ENTITY',
        'DRAFT 상태의 폼만 발행할 수 있습니다.',
        422,
      );
    }

    if (!form.startDate || !form.endDate) {
      throw new BusinessException(
        'VALIDATION_ERROR',
        '발행하려면 startDate와 endDate가 필요합니다.',
        400,
      );
    }

    const now = new Date();
    const newStatus = form.startDate > now ? 'SCHEDULED' : 'PUBLISHED';

    const updated = await this.prisma.form.update({
      where: { id: formId },
      data: {
        status: newStatus,
        publicToken: uuidv4(),
      },
      include: {
        author: { select: { email: true } },
        questions: { select: { id: true }, orderBy: { order: 'asc' } },
      },
    });

    return this.toFormResponse(updated);
  }

  async close(formId: string) {
    const form = await this.prisma.form.findUnique({ where: { id: formId } });

    if (!form) {
      throw new BusinessException('NOT_FOUND', '폼을 찾을 수 없습니다.', 404);
    }

    if (form.status !== 'PUBLISHED') {
      throw new BusinessException(
        'UNPROCESSABLE_ENTITY',
        'PUBLISHED 상태의 폼만 종료할 수 있습니다.',
        422,
      );
    }

    const updated = await this.prisma.form.update({
      where: { id: formId },
      data: { status: 'CLOSED' },
      include: {
        author: { select: { email: true } },
        questions: { select: { id: true }, orderBy: { order: 'asc' } },
      },
    });

    return this.toFormResponse(updated);
  }

  private toFormResponse(form: Form & { author: { email: string }; questions: { id: string }[] }) {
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
      questionIds: form.questions.map((q) => q.id),
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
    };
  }

  private toFormDetailResponse(form: Form & { author: { email: string }; questions: Question[] }) {
    return {
      ...this.toFormResponse(form),
      questions: form.questions,
    };
  }
}
