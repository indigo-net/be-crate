import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Prisma } from 'generated/prisma/client';
import { CreateFormDto } from './dto/create-form.dto';
import { UpdateFormDto } from './dto/update-form.dto';
import { FindAllFormsQueryDto } from './dto/find-all-forms-query.dto';
import { paginate } from '../common/helpers/paginate';
import { Errors } from '../common/errors/index';

const FORM_SORT_FIELD_MAP: Record<NonNullable<FindAllFormsQueryDto['sortBy']>, keyof Prisma.FormOrderByWithRelationInput> = {
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  title: 'title',
};

@Injectable()
export class FormsService {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, dto: CreateFormDto) {
    return this.prisma.form.create({
      data: {
        title: dto.title,
        description: dto.description,
        ownerId: userId,
      },
    });
  }

  async findAll(userId: string, query: FindAllFormsQueryDto) {
    const { page, limit, order, status, sortBy } = query;

    const where = {
      ownerId: userId,
      isActive: true,
      ...(status && { status }),
    };

    const [data, total] = await Promise.all([
      this.prisma.form.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [FORM_SORT_FIELD_MAP[sortBy]]: order },
      }),
      this.prisma.form.count({ where }),
    ]);

    return paginate(data, { page, limit, total });
  }

  async findOne(userId: string, formId: string) {
    const form = await this.prisma.form.findFirst({
      where: {
        id: formId,
        ownerId: userId,
        isActive: true,
      },
    });

    if (!form) {
      throw Errors.notFound('폼을 찾을 수 없습니다.');
    }

    return form;
  }

  async update(userId: string, formId: string, dto: UpdateFormDto) {
    const { count } = await this.prisma.form.updateMany({
      where: { id: formId, ownerId: userId, isActive: true },
      data: { ...dto },
    });

    if (count === 0) {
      throw Errors.notFound('폼을 찾을 수 없습니다.');
    }

    return this.prisma.form.findFirst({
      where: { id: formId, ownerId: userId, isActive: true },
    });
  }

  async remove(userId: string, formId: string) {
    const { count } = await this.prisma.form.updateMany({
      where: { id: formId, ownerId: userId, isActive: true },
      data: { isActive: false },
    });

    if (count === 0) {
      throw Errors.notFound('폼을 찾을 수 없습니다.');
    }

    return { message: '폼이 삭제되었습니다.' };
  }
}
