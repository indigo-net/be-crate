# Architecture Improvements Design

> be-crate 프로젝트의 코드 품질 및 기능 확장성 개선 + pre-commit 리뷰 에이전트 설정

**Date**: 2026-04-08
**Scope**: 기존 코드 리팩토링 (7개 항목) + Claude Code pre-commit hook 설정

---

## Part 1: 코드 개선 (7개 항목)

### 1. `any` 타입 제거

**대상 파일**: `forms.service.ts`, `questions.service.ts`, `transform.interceptor.ts`

Prisma가 생성하는 타입(`Prisma.FormWhereInput`, `Prisma.FormUpdateInput` 등)을 활용하여 `any` 타입을 제거한다.

- `forms.service.ts:43` — `where: any` → `Prisma.FormWhereInput`
- `forms.service.ts:98` — `data: any` → `Prisma.FormUpdateInput`
- `questions.service.ts:46` — `data: any` → `Prisma.QuestionUpdateInput`
- `transform.interceptor.ts` — 제네릭 타입 적용

### 2. 응답 매핑 로직 분리

**대상**: `FormsService.toFormResponse()`, `toFormDetailResponse()`

`src/forms/forms.mapper.ts`에 순수 함수로 추출한다. 서비스는 Prisma 결과를 그대로 반환하고, 컨트롤러에서 매퍼를 호출하여 응답 포맷을 변환한다.

```
src/forms/
├── forms.mapper.ts       ← NEW
├── forms.service.ts      (매핑 로직 제거)
├── forms.controller.ts   (매퍼 호출 추가)
└── ...
```

향후 Applications, Evaluations 등에도 동일 패턴 적용.

### 3. Form 소유권 검증 추가

**대상**: `FormsService`, `InvitationsService`

FormsService에 `assertAuthor(form, userId)` private 메서드를 추가한다.

```typescript
private assertAuthor(form: Form, userId: string) {
  if (form.authorId !== userId) {
    throw new BusinessException('FORBIDDEN', '해당 폼의 작성자만 수정할 수 있습니다.', 403);
  }
}
```

적용 대상:
- `FormsService.update()`, `remove()`, `publish()`, `close()` — 컨트롤러에서 userId를 전달
- `InvitationsService.create()`, `findAllByFormId()` — 폼 author 확인

컨트롤러 시그니처 변경: `@CurrentUser('id')` 파라미터 추가 필요.

### 4. 중복된 "폼 존재 확인" 패턴 통합

**변경 전 설계**: FormsService에 공개 메서드 추가
**Self-review 수정**: Questions 모듈 분리(#7) 시 순환 의존성 발생 가능

**최종 설계**: `src/common/helpers/form.helpers.ts`에 순수 함수로 추출

```typescript
import { PrismaService } from '../prisma/prisma.service';
import { BusinessException } from '../errors/business.exception';

export async function getFormOrThrow(prisma: PrismaService, formId: string) {
  const form = await prisma.form.findUnique({ where: { id: formId } });
  if (!form) {
    throw new BusinessException('NOT_FOUND', '폼을 찾을 수 없습니다.', 404);
  }
  return form;
}

export function assertDraft(form: { status: string }) {
  if (form.status !== 'DRAFT') {
    throw new BusinessException(
      'UNPROCESSABLE_ENTITY',
      'DRAFT 상태의 폼에서만 수정할 수 있습니다.',
      422,
    );
  }
}
```

FormsService, QuestionsService, InvitationsService에서 이 헬퍼를 import하여 사용.
모듈 의존성 없이 순수 함수 호출이므로 순환 의존 문제 없음.

### 5. Invitation 만료 처리

**대상**: `InvitationsService.findByToken()`

조회 시점에 만료 여부를 판단하여 응답에 반영한다. DB 상태 업데이트(스케줄러)는 향후 구현.

```typescript
// findByToken() 내부
const isExpired = invitation.status === 'PENDING' && invitation.expiresAt < new Date();

return {
  formTitle: invitation.form.title,
  inviterName: invitation.form.author.name,
  inviterEmail: invitation.form.author.email,
  status: isExpired ? 'EXPIRED' : invitation.status,
  expiresAt: invitation.expiresAt,
};
```

### 6. 역할 변경 로직 위치 이동

**대상**: `InvitationsService.accept()` → `UsersService`

UsersService에 `promoteToEvaluator(userId)` 메서드 추가:

```typescript
async promoteToEvaluator(userId: string): Promise<void> {
  await this.prisma.user.updateMany({
    where: { id: userId, role: { not: 'EVALUATOR' } },
    data: { role: 'EVALUATOR' },
  });
}
```

InvitationsModule에서 UsersModule을 import하고, InvitationsService에서 UsersService를 DI 받아 호출.
트랜잭션 내에서는 `tx`를 직접 사용하므로, `promoteToEvaluator`가 트랜잭션 컨텍스트를 받을 수 있도록 선택적 `tx` 파라미터를 지원한다:

```typescript
async promoteToEvaluator(userId: string, tx?: PrismaClient): Promise<void> {
  const client = tx || this.prisma;
  await client.user.updateMany({
    where: { id: userId, role: { not: 'EVALUATOR' } },
    data: { role: 'EVALUATOR' },
  });
}
```

### 7. Questions 모듈 분리

**대상**: `src/forms/` 내의 Questions 관련 파일들

독립 모듈로 분리:

```
src/questions/              ← NEW directory
├── questions.module.ts
├── questions.controller.ts
├── questions.service.ts
└── dto/
    ├── create-question.dto.ts
    ├── update-question.dto.ts
    └── reorder-questions.dto.ts
```

변경 사항:
- `FormsModule`에서 QuestionsController, QuestionsService 제거
- `QuestionsModule` 신규 생성, AppModule에 등록
- QuestionsService는 #4의 공유 헬퍼(`getFormOrThrow`, `assertDraft`)를 사용
- FormsService의 `create()` 내 questions 일괄 생성 로직은 그대로 유지 (폼+질문 동시 생성은 Forms 도메인 책임)

---

## Part 2: Pre-commit 리뷰 에이전트

Claude Code의 `settings.json`에 pre-commit hook을 설정하여, 커밋 전 자동으로 코드 품질을 검사한다.

### Hook 설정

프로젝트 레벨 `.claude/settings.json`에 hook 추가:

```json
{
  "hooks": {
    "PreCommit": [
      {
        "type": "command",
        "command": "claude --print -p '변경된 코드를 리뷰해줘. CLAUDE.md의 컨벤션, any 타입 사용, 소유권 검증 누락, 모듈 경계 침범, 비즈니스 로직 위치를 검사하고 문제가 있으면 구체적으로 알려줘. 문제 없으면 LGTM이라고만 말해.' --allowedTools 'Read,Glob,Grep'"
      }
    ]
  }
}
```

### 리뷰 기준

CLAUDE.md에 리뷰 에이전트가 참조할 코드 품질 기준을 추가:

- `any` 타입 사용 금지 — Prisma 생성 타입 활용
- 응답 매핑은 `*.mapper.ts`에서 처리
- 변경 작업 시 리소스 소유권(authorId) 검증 필수
- 도메인 로직은 해당 도메인 서비스에 위치
- 공유 검증 로직은 `common/helpers/`에 위치

---

## 구현 순서

의존성을 고려한 순서:

1. **#4** 공유 헬퍼 추출 (다른 항목의 기반)
2. **#7** Questions 모듈 분리 (#4 헬퍼 사용)
3. **#1** any 타입 제거
4. **#2** 응답 매핑 분리
5. **#3** Form 소유권 검증 추가
6. **#6** 역할 변경 로직 이동
7. **#5** Invitation 만료 처리
8. **Part 2** Pre-commit hook 설정
