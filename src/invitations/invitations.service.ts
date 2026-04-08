import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma/prisma.service';
import { BusinessException } from 'src/common/errors/business.exception';
import { getFormOrThrow, assertAuthor } from 'src/common/helpers/form.helpers';
import { UsersService } from '../users/users.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class InvitationsService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
  ) {}

  async create(formId: string, userId: string, dto: CreateInvitationDto) {
    const form = await getFormOrThrow(this.prisma, formId);
    assertAuthor(form, userId);

    // Idempotent: return existing invitation if already invited
    const existing = await this.prisma.invitation.findFirst({
      where: { formId, email: dto.email },
    });

    if (existing) {
      return existing;
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    return this.prisma.invitation.create({
      data: {
        formId,
        email: dto.email,
        token: uuidv4(),
        expiresAt,
      },
    });
  }

  async findAllByFormId(formId: string, userId: string) {
    const form = await getFormOrThrow(this.prisma, formId);
    assertAuthor(form, userId);
    return this.prisma.invitation.findMany({
      where: { formId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async remove(invitationId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { id: invitationId },
    });

    if (!invitation) {
      throw new BusinessException('NOT_FOUND', '초대를 찾을 수 없습니다.', 404);
    }

    await this.prisma.invitation.delete({ where: { id: invitationId } });
    return null;
  }

  async findByToken(inviteToken: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token: inviteToken },
      include: {
        form: {
          include: {
            author: { select: { name: true, email: true } },
          },
        },
      },
    });

    if (!invitation) {
      throw new BusinessException('NOT_FOUND', '초대를 찾을 수 없습니다.', 404);
    }

    const isExpired =
      invitation.status === 'PENDING' && invitation.expiresAt < new Date();

    return {
      formTitle: invitation.form.title,
      inviterName: invitation.form.author.name,
      inviterEmail: invitation.form.author.email,
      status: isExpired ? 'EXPIRED' : invitation.status,
      expiresAt: invitation.expiresAt,
    };
  }

  async accept(inviteToken: string, evaluatorId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token: inviteToken },
    });

    if (!invitation) {
      throw new BusinessException('NOT_FOUND', '초대를 찾을 수 없습니다.', 404);
    }

    if (invitation.status === 'ACCEPTED') {
      throw new BusinessException(
        'CONFLICT',
        '이미 수락된 초대입니다',
        409,
      );
    }

    if (invitation.expiresAt < new Date()) {
      throw new BusinessException(
        'UNPROCESSABLE_ENTITY',
        '만료된 초대입니다',
        422,
      );
    }

    const { formId } = invitation;

    await this.prisma.$transaction(async (tx) => {
      // 1. Update invitation status to ACCEPTED
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED' },
      });

      // 2. Upsert FormEvaluator (avoid duplicate)
      await tx.formEvaluator.upsert({
        where: { formId_evaluatorId: { formId, evaluatorId } },
        create: { formId, evaluatorId },
        update: {},
      });

      // 3. Update user role to EVALUATOR if not already set
      await this.usersService.promoteToEvaluator(evaluatorId, tx);
    });

    return { formId, evaluatorId };
  }
}
