# Architecture Improvements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve code quality and extensibility of the be-crate NestJS project by eliminating `any` types, extracting shared helpers, separating modules, adding ownership validation, and setting up a pre-commit code review agent.

**Architecture:** 7 refactoring tasks that progressively improve the codebase, followed by a pre-commit hook setup. Tasks are ordered by dependency: shared helpers first, then module separation, then per-module improvements.

**Tech Stack:** NestJS, TypeScript, Prisma ORM, PostgreSQL, Claude Code hooks

---

## File Structure

### New files
- `src/common/helpers/form.helpers.ts` — shared form validation helpers (getFormOrThrow, assertDraft, assertAuthor)
- `src/forms/forms.mapper.ts` — form response mapping functions
- `src/questions/questions.module.ts` — independent questions module
- `src/questions/questions.controller.ts` — moved from forms/
- `src/questions/questions.service.ts` — moved from forms/
- `src/questions/dto/create-question.dto.ts` — moved from forms/dto/
- `src/questions/dto/update-question.dto.ts` — moved from forms/dto/
- `src/questions/dto/reorder-questions.dto.ts` — moved from forms/dto/
- `.claude/settings.json` — Claude Code pre-commit hook config

### Modified files
- `src/forms/forms.service.ts` — remove any types, extract helpers, add ownership
- `src/forms/forms.controller.ts` — use mapper, pass userId
- `src/forms/forms.module.ts` — remove questions references
- `src/forms/questions.service.ts` — deleted (moved)
- `src/forms/questions.controller.ts` — deleted (moved)
- `src/forms/dto/create-question.dto.ts` — deleted (moved)
- `src/forms/dto/update-question.dto.ts` — deleted (moved)
- `src/forms/dto/reorder-questions.dto.ts` — deleted (moved)
- `src/common/interceptors/transform.interceptor.ts` — remove any types
- `src/invitations/invitations.service.ts` — use shared helpers, add expiry check
- `src/invitations/invitations.module.ts` — import UsersModule
- `src/users/users.service.ts` — add promoteToEvaluator method
- `src/app.module.ts` — add QuestionsModule
- `CLAUDE.md` — add code quality rules section

---

## Task 1: Create shared form helpers

**Files:**
- Create: `src/common/helpers/form.helpers.ts`

- [ ] **Step 1: Create `src/common/helpers/form.helpers.ts`**

```typescript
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
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors related to form.helpers.ts

- [ ] **Step 3: Commit**

```bash
git add src/common/helpers/form.helpers.ts
git commit -m "refactor: add shared form validation helpers"
```

---

## Task 2: Separate Questions module from Forms

**Files:**
- Create: `src/questions/questions.module.ts`
- Create: `src/questions/questions.controller.ts`
- Create: `src/questions/questions.service.ts`
- Create: `src/questions/dto/create-question.dto.ts`
- Create: `src/questions/dto/update-question.dto.ts`
- Create: `src/questions/dto/reorder-questions.dto.ts`
- Delete: `src/forms/questions.controller.ts`
- Delete: `src/forms/questions.service.ts`
- Delete: `src/forms/dto/create-question.dto.ts`
- Delete: `src/forms/dto/update-question.dto.ts`
- Delete: `src/forms/dto/reorder-questions.dto.ts`
- Modify: `src/forms/forms.module.ts`
- Modify: `src/app.module.ts`

- [ ] **Step 1: Create `src/questions/dto/` directory and move DTO files**

Move the three DTO files. The content stays identical, only the file location changes.

```bash
mkdir -p src/questions/dto
mv src/forms/dto/create-question.dto.ts src/questions/dto/
mv src/forms/dto/update-question.dto.ts src/questions/dto/
mv src/forms/dto/reorder-questions.dto.ts src/questions/dto/
```

- [ ] **Step 2: Create `src/questions/questions.service.ts`**

Move `src/forms/questions.service.ts` to `src/questions/questions.service.ts` and update to use shared helpers from Task 1 instead of private methods.

```typescript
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
```

- [ ] **Step 3: Create `src/questions/questions.controller.ts`**

Move from `src/forms/questions.controller.ts` and update import paths:

```typescript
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
```

- [ ] **Step 4: Create `src/questions/questions.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { QuestionsController } from './questions.controller';
import { QuestionsService } from './questions.service';

@Module({
  controllers: [QuestionsController],
  providers: [QuestionsService],
  exports: [QuestionsService],
})
export class QuestionsModule {}
```

- [ ] **Step 5: Update `src/forms/forms.module.ts` — remove Questions references**

```typescript
import { Module } from '@nestjs/common';
import { FormsController } from './forms.controller';
import { FormsService } from './forms.service';

@Module({
  controllers: [FormsController],
  providers: [FormsService],
  exports: [FormsService],
})
export class FormsModule {}
```

- [ ] **Step 6: Update `src/app.module.ts` — add QuestionsModule**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { PrismaModule } from './common/prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { FormsModule } from './forms/forms.module';
import { QuestionsModule } from './questions/questions.module';
import { InvitationsModule } from './invitations/invitations.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    FormsModule,
    QuestionsModule,
    InvitationsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
```

- [ ] **Step 7: Delete old files from forms/**

```bash
rm src/forms/questions.controller.ts
rm src/forms/questions.service.ts
rm src/forms/dto/create-question.dto.ts
rm src/forms/dto/update-question.dto.ts
rm src/forms/dto/reorder-questions.dto.ts
```

- [ ] **Step 8: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "refactor: separate Questions into independent module"
```

---

## Task 3: Remove `any` types

**Files:**
- Modify: `src/forms/forms.service.ts:43,98`
- Modify: `src/common/interceptors/transform.interceptor.ts`

- [ ] **Step 1: Fix `forms.service.ts` — `findAll()` where clause**

Replace line 43 (`const where: any = {}`) with:

```typescript
import { Prisma } from 'generated/prisma/client';

// inside findAll()
const where: Prisma.FormWhereInput = {};
```

- [ ] **Step 2: Fix `forms.service.ts` — `update()` data object**

Replace line 98 (`const data: any = { ...rest }`) with:

```typescript
// inside update()
const data: Prisma.FormUpdateInput = { ...rest };
if (startDate !== undefined) data.startDate = new Date(startDate);
if (endDate !== undefined) data.endDate = new Date(endDate);
```

- [ ] **Step 3: Fix `transform.interceptor.ts` — add proper types**

```typescript
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

interface SuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, SuccessResponse<T>> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<SuccessResponse<T>> {
    return next.handle().pipe(
      map((data) => {
        if (data && typeof data === 'object' && 'success' in data && typeof (data as Record<string, unknown>).success === 'boolean') {
          return data as unknown as SuccessResponse<T>;
        } else if (data && typeof data === 'object' && 'data' in data) {
          const { data: responseData, ...rest } = data as Record<string, unknown>;
          return {
            success: true as const,
            data: responseData as T,
            ...rest,
          };
        } else {
          return {
            success: true as const,
            data,
          };
        }
      }),
    );
  }
}
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 5: Commit**

```bash
git add src/forms/forms.service.ts src/common/interceptors/transform.interceptor.ts
git commit -m "refactor: replace any types with Prisma and proper generics"
```

---

## Task 4: Extract response mapper from FormsService

**Files:**
- Create: `src/forms/forms.mapper.ts`
- Modify: `src/forms/forms.service.ts` — remove toFormResponse, toFormDetailResponse
- Modify: `src/forms/forms.controller.ts` — use mapper

- [ ] **Step 1: Create `src/forms/forms.mapper.ts`**

```typescript
import { Form, Question } from 'generated/prisma/client';

type FormWithAuthorAndQuestions = Form & {
  author: { email: string };
  questions: { id: string }[] | Question[];
};

export interface FormResponse {
  id: string;
  title: string;
  description: string | null;
  status: string;
  selectionMethod: string;
  startDate: Date | null;
  endDate: Date | null;
  targetCount: number;
  standbyCount: number;
  publicToken: string | null;
  authorId: string;
  authorEmail: string;
  evaluatorIds: string[];
  questionIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FormDetailResponse extends FormResponse {
  questions: Question[];
}

export function toFormResponse(form: FormWithAuthorAndQuestions): FormResponse {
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

export function toFormDetailResponse(
  form: FormWithAuthorAndQuestions & { questions: Question[] },
): FormDetailResponse {
  return {
    ...toFormResponse(form),
    questions: form.questions,
  };
}
```

- [ ] **Step 2: Update `src/forms/forms.service.ts` — remove mapper methods, return raw Prisma results**

Remove the `private toFormResponse()` and `private toFormDetailResponse()` methods. Update service methods to return Prisma results directly instead of calling mappers:

- `findAll()`: return `forms` directly (remove `.map((form) => this.toFormResponse(form))`)
- `findById()`: return the form with included relations directly (remove `this.toFormDetailResponse(form)`)
- `update()`: return `updated` directly (remove `this.toFormResponse(updated)`)
- `publish()`: return `updated` directly (remove `this.toFormResponse(updated)`)
- `close()`: return `updated` directly (remove `this.toFormResponse(updated)`)

- [ ] **Step 3: Update `src/forms/forms.controller.ts` — apply mapper in controller**

Import and use the mapper functions:

```typescript
import { toFormResponse, toFormDetailResponse } from './forms.mapper';

// In create():
const form = await this.formsService.create(userId, dto);
return toFormResponse(form);

// In findAll():
const forms = await this.formsService.findAll(userId, query);
return forms.map(toFormResponse);

// In findOne():
const form = await this.formsService.findById(formId);
return toFormDetailResponse(form);

// In update():
const form = await this.formsService.update(formId, dto);
return toFormResponse(form);

// In publish():
const form = await this.formsService.publish(formId);
return toFormResponse(form);

// In close():
const form = await this.formsService.close(formId);
return toFormResponse(form);
```

Also remove the inline mapping in `create()` (lines 36-53 of current controller).

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 5: Commit**

```bash
git add src/forms/forms.mapper.ts src/forms/forms.service.ts src/forms/forms.controller.ts
git commit -m "refactor: extract form response mapping to dedicated mapper"
```

---

## Task 5: Add Form ownership validation

**Files:**
- Modify: `src/forms/forms.service.ts` — add userId parameter to mutating methods
- Modify: `src/forms/forms.controller.ts` — pass userId to service
- Modify: `src/invitations/invitations.service.ts` — add author validation
- Modify: `src/invitations/invitations.controller.ts` — pass userId

- [ ] **Step 1: Update `src/forms/forms.service.ts` — add userId and assertAuthor calls**

Import the shared helper:

```typescript
import { getFormOrThrow, assertDraft, assertAuthor } from 'src/common/helpers/form.helpers';
```

Update method signatures and add validation:

```typescript
// update() — add userId parameter
async update(formId: string, userId: string, dto: UpdateFormDto) {
  const form = await getFormOrThrow(this.prisma, formId);
  assertDraft(form);
  assertAuthor(form, userId);
  // ... rest of update logic
}

// remove() — add userId parameter
async remove(formId: string, userId: string) {
  const form = await getFormOrThrow(this.prisma, formId);
  assertDraft(form);
  assertAuthor(form, userId);
  // ... rest of remove logic
}

// publish() — add userId parameter
async publish(formId: string, userId: string) {
  const form = await getFormOrThrow(this.prisma, formId);
  assertDraft(form);
  assertAuthor(form, userId);
  // ... rest of publish logic
}

// close() — add userId parameter
async close(formId: string, userId: string) {
  const form = await getFormOrThrow(this.prisma, formId);
  if (form.status !== 'PUBLISHED') {
    throw new BusinessException('UNPROCESSABLE_ENTITY', 'PUBLISHED 상태의 폼만 종료할 수 있습니다.', 422);
  }
  assertAuthor(form, userId);
  // ... rest of close logic
}
```

Also replace the existing inline form-fetch + null-check + draft-check patterns in these methods with the shared helpers.

- [ ] **Step 2: Update `src/forms/forms.controller.ts` — pass `@CurrentUser('id')` to mutating methods**

```typescript
@Patch(':formId')
async update(
  @Param('formId') formId: string,
  @CurrentUser('id') userId: string,
  @Body() dto: UpdateFormDto,
) {
  const form = await this.formsService.update(formId, userId, dto);
  return toFormResponse(form);
}

@Delete(':formId')
async remove(
  @Param('formId') formId: string,
  @CurrentUser('id') userId: string,
) {
  await this.formsService.remove(formId, userId);
  return null;
}

@Post(':formId/publish')
async publish(
  @Param('formId') formId: string,
  @CurrentUser('id') userId: string,
) {
  const form = await this.formsService.publish(formId, userId);
  return toFormResponse(form);
}

@Post(':formId/close')
async close(
  @Param('formId') formId: string,
  @CurrentUser('id') userId: string,
) {
  const form = await this.formsService.close(formId, userId);
  return toFormResponse(form);
}
```

- [ ] **Step 3: Update `src/invitations/invitations.service.ts` — add author check to create and findAllByFormId**

Import the shared helper:

```typescript
import { getFormOrThrow, assertAuthor } from 'src/common/helpers/form.helpers';
```

Update methods:

```typescript
// create() — add userId parameter, use shared helpers
async create(formId: string, userId: string, dto: CreateInvitationDto) {
  const form = await getFormOrThrow(this.prisma, formId);
  assertAuthor(form, userId);

  // existing idempotent logic...
}

// findAllByFormId() — add userId parameter, validate author
async findAllByFormId(formId: string, userId: string) {
  const form = await getFormOrThrow(this.prisma, formId);
  assertAuthor(form, userId);

  return this.prisma.invitation.findMany({
    where: { formId },
    orderBy: { createdAt: 'desc' },
  });
}
```

- [ ] **Step 4: Update `src/invitations/invitations.controller.ts` — pass userId**

```typescript
@Post('forms/:formId/invitations')
@Roles('ADMIN')
@HttpCode(HttpStatus.CREATED)
async create(
  @Param('formId') formId: string,
  @CurrentUser('id') userId: string,
  @Body() dto: CreateInvitationDto,
) {
  return this.invitationsService.create(formId, userId, dto);
}

@Get('forms/:formId/invitations')
@Roles('ADMIN')
async findAll(
  @Param('formId') formId: string,
  @CurrentUser('id') userId: string,
) {
  return this.invitationsService.findAllByFormId(formId, userId);
}
```

- [ ] **Step 5: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 6: Commit**

```bash
git add src/forms/ src/invitations/ src/common/helpers/
git commit -m "feat: add form ownership validation to forms and invitations"
```

---

## Task 6: Move role promotion logic to UsersService

**Files:**
- Modify: `src/users/users.service.ts` — add promoteToEvaluator
- Modify: `src/invitations/invitations.service.ts` — use UsersService
- Modify: `src/invitations/invitations.module.ts` — import UsersModule

- [ ] **Step 1: Add `promoteToEvaluator` to `src/users/users.service.ts`**

Add this method after the existing `findAll()` method:

```typescript
async promoteToEvaluator(
  userId: string,
  tx?: { user: { updateMany: typeof this.prisma.user.updateMany } },
): Promise<void> {
  const client = tx || this.prisma;
  await client.user.updateMany({
    where: { id: userId, role: { not: 'EVALUATOR' } },
    data: { role: 'EVALUATOR' },
  });
}
```

- [ ] **Step 2: Update `src/invitations/invitations.module.ts` — import UsersModule**

```typescript
import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { InvitationsController } from './invitations.controller';
import { PublicInvitationsController } from './public-invitations.controller';
import { InvitationsService } from './invitations.service';

@Module({
  imports: [UsersModule],
  controllers: [InvitationsController, PublicInvitationsController],
  providers: [InvitationsService],
  exports: [InvitationsService],
})
export class InvitationsModule {}
```

- [ ] **Step 3: Update `src/invitations/invitations.service.ts` — inject and use UsersService**

Add UsersService to constructor:

```typescript
import { UsersService } from '../users/users.service';

@Injectable()
export class InvitationsService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
  ) {}
```

Replace the direct user role update in `accept()` (lines 127-129) with:

```typescript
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
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 5: Commit**

```bash
git add src/users/users.service.ts src/invitations/invitations.service.ts src/invitations/invitations.module.ts
git commit -m "refactor: move role promotion logic to UsersService"
```

---

## Task 7: Fix Invitation expiry handling

**Files:**
- Modify: `src/invitations/invitations.service.ts` — add expiry check to findByToken

- [ ] **Step 1: Update `findByToken()` in `src/invitations/invitations.service.ts`**

Replace the return block in `findByToken()`:

```typescript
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
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add src/invitations/invitations.service.ts
git commit -m "fix: return EXPIRED status for expired pending invitations"
```

---

## Task 8: Set up pre-commit code review agent

**Files:**
- Create: `.claude/settings.json`
- Modify: `CLAUDE.md` — add code quality rules section

- [ ] **Step 1: Create `.claude/settings.json` with pre-commit hook**

```json
{
  "hooks": {
    "PreCommit": [
      {
        "type": "command",
        "command": "claude -p '현재 staged된 변경사항을 리뷰해줘. 다음 기준으로 검사해: 1) any 타입 사용 여부 2) 리소스 소유권(authorId) 검증 누락 3) 도메인 로직이 올바른 모듈에 위치하는지 4) 응답 매핑이 mapper 파일에서 처리되는지 5) 공유 검증 로직이 common/helpers/에 위치하는지. 문제가 없으면 LGTM이라고만 말해. 문제가 있으면 파일명:라인번호와 함께 구체적으로 알려줘.' --allowedTools 'Read,Glob,Grep,Bash(git diff --cached)' --print"
      }
    ]
  }
}
```

- [ ] **Step 2: Add code quality rules to `CLAUDE.md`**

Add the following section after the existing "Implementation Planning" section in CLAUDE.md:

```markdown
## Code Quality Rules (리뷰 에이전트 기준)

### Type Safety
- `any` 타입 사용 금지 — Prisma 생성 타입(`Prisma.FormWhereInput` 등) 활용
- 불가피한 경우 `Record<string, unknown>` 사용

### Module Boundaries
- 도메인 로직은 해당 도메인 서비스에만 위치 (예: User 역할 변경 → UsersService)
- 공유 검증 로직은 `src/common/helpers/`에 순수 함수로 위치
- 응답 매핑은 `*.mapper.ts` 파일에서 처리

### Security
- 리소스 변경 API는 반드시 소유권(authorId) 검증 포함
- `@CurrentUser('id')`를 통해 userId를 서비스에 전달

### Pattern Consistency
- 폼 존재 확인: `getFormOrThrow()` (from `common/helpers/form.helpers.ts`)
- DRAFT 상태 확인: `assertDraft()` (from `common/helpers/form.helpers.ts`)
- 소유권 확인: `assertAuthor()` (from `common/helpers/form.helpers.ts`)
```

- [ ] **Step 3: Commit**

```bash
git add .claude/settings.json CLAUDE.md
git commit -m "feat: add pre-commit code review hook and quality rules"
```

---

## Verification

After all tasks are complete:

- [ ] **Run full TypeScript check**

Run: `npx tsc --noEmit`
Expected: 0 errors

- [ ] **Run dev server**

Run: `npm run start:dev`
Expected: Server starts without errors, Swagger docs accessible at `/api/docs`
