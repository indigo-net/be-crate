import { PrismaService } from 'src/common/prisma/prisma.service';
import { BusinessException } from 'src/common/errors/business.exception';
import { Form } from 'generated/prisma/client';

export async function getFormOrThrow(
  prisma: PrismaService,
  formId: string,
): Promise<Form> {
  const form = await prisma.form.findUnique({ where: { id: formId } });
  if (!form) {
    throw new BusinessException('NOT_FOUND', '폼을 찾을 수 없습니다.', 404);
  }
  return form;
}

export function assertDraft(form: { status: string }): void {
  if (form.status !== 'DRAFT') {
    throw new BusinessException(
      'UNPROCESSABLE_ENTITY',
      'DRAFT 상태의 폼에서만 수정할 수 있습니다.',
      422,
    );
  }
}

export function assertAuthor(form: { authorId: string }, userId: string): void {
  if (form.authorId !== userId) {
    throw new BusinessException(
      'FORBIDDEN',
      '해당 폼의 작성자만 수정할 수 있습니다.',
      403,
    );
  }
}
