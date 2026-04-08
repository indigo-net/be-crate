# Phase 1: Forms + Questions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ADMIN이 폼(공고)을 생성/수정/삭제/발행/종료하고, 질문을 CRUD + 순서변경할 수 있다.

**Architecture:** NestJS 도메인 모듈 패턴을 따른다. FormsModule이 Forms CRUD + publish/close + Questions CRUD를 모두 포함한다. Question은 항상 Form의 하위 리소스(`/forms/:formId/questions`)로 접근하므로 별도 모듈 분리 없이 FormsModule 안에 QuestionsController + QuestionsService를 둔다.

**Tech Stack:** NestJS 11, Prisma 7, PostgreSQL, class-validator, class-transformer, uuid

**Spec Reference:** `~/projects/TIL/project-plans/crate/backend-plan.md` Phase 1 섹션

---

## File Structure

### New Files
| File | Responsibility |
|------|---------------|
| `prisma/schema.prisma` (modify) | Form, Question 모델 + enum 추가 |
| `src/forms/forms.module.ts` | FormsModule — controller, service 등록 |
| `src/forms/forms.controller.ts` | Form CRUD + publish/close 엔드포인트 |
| `src/forms/forms.service.ts` | Form 비즈니스 로직 |
| `src/forms/questions.controller.ts` | Question CRUD + reorder 엔드포인트 |
| `src/forms/questions.service.ts` | Question 비즈니스 로직 |
| `src/forms/dto/create-form.dto.ts` | 폼 생성 DTO (질문 배열 포함) |
| `src/forms/dto/update-form.dto.ts` | 폼 수정 DTO |
| `src/forms/dto/get-forms-query.dto.ts` | 폼 목록 조회 쿼리 DTO |
| `src/forms/dto/create-question.dto.ts` | 질문 생성 DTO |
| `src/forms/dto/update-question.dto.ts` | 질문 수정 DTO |
| `src/forms/dto/reorder-questions.dto.ts` | 질문 순서변경 DTO |

### Modified Files
| File | Change |
|------|--------|
| `src/app.module.ts` | FormsModule import 추가 |

---

## Task 1: Prisma Schema — Form, Question 모델 추가

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: schema.prisma에 enum 추가**

`prisma/schema.prisma` 파일 끝에 아래를 추가한다:

```prisma
enum FormStatus {
  DRAFT
  SCHEDULED
  PUBLISHED
  CLOSED
}

enum SelectionMethod {
  QUANTITATIVE
  LOTTERY
  FIRST_COME_FIRST_SERVED
}

enum QuestionType {
  SHORT_TEXT
  LONG_TEXT
  SINGLE_CHOICE
  MULTIPLE_CHOICE
}
```

- [ ] **Step 2: User 모델에 relation 필드 추가**

User 모델에 `forms` relation을 추가한다:

```prisma
model User {
  // ... 기존 필드 ...

  forms Form[] // 추가
}
```

- [ ] **Step 3: Form 모델 추가**

```prisma
model Form {
  id              String          @id @default(uuid())
  title           String
  description     String?
  status          FormStatus      @default(DRAFT)
  selectionMethod SelectionMethod @default(QUANTITATIVE)
  startDate       DateTime?
  endDate         DateTime?
  targetCount     Int             @default(0)
  standbyCount    Int             @default(0)
  publicToken     String?         @unique
  authorId        String
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  author    User       @relation(fields: [authorId], references: [id])
  questions Question[]
}
```

- [ ] **Step 4: Question 모델 추가**

```prisma
model Question {
  id          String       @id @default(uuid())
  formId      String
  title       String
  description String?
  type        QuestionType
  required    Boolean      @default(false)
  order       Int
  options     Json?
  maxScore    Int          @default(100)
  weight      Float        @default(1.0)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  form Form @relation(fields: [formId], references: [id], onDelete: Cascade)

  @@index([formId, order])
}
```

- [ ] **Step 5: 마이그레이션 실행**

```bash
npx prisma migrate dev --name add-form-and-question
```

Expected: Migration 성공, `generated/prisma` 에 Form, Question 타입 생성 확인

- [ ] **Step 6: 커밋**

```bash
git add prisma/schema.prisma prisma/migrations/
git commit -m "feat: Form, Question Prisma 모델 및 enum 추가"
```

---

## Task 2: DTO 정의

**Files:**
- Create: `src/forms/dto/create-form.dto.ts`
- Create: `src/forms/dto/update-form.dto.ts`
- Create: `src/forms/dto/get-forms-query.dto.ts`
- Create: `src/forms/dto/create-question.dto.ts`
- Create: `src/forms/dto/update-question.dto.ts`
- Create: `src/forms/dto/reorder-questions.dto.ts`

- [ ] **Step 1: CreateQuestionDto 작성**

```typescript
// src/forms/dto/create-question.dto.ts
import {
  IsEnum,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsArray,
  Min,
} from 'class-validator';
import { QuestionType } from 'generated/prisma/enums';

export class CreateQuestionDto {
  @IsEnum(QuestionType)
  type: QuestionType;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @IsInt()
  @Min(0)
  order: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  maxScore?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;
}
```

- [ ] **Step 2: CreateFormDto 작성**

```typescript
// src/forms/dto/create-form.dto.ts
import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsInt,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SelectionMethod } from 'generated/prisma/enums';
import { CreateQuestionDto } from './create-question.dto.js';

export class CreateFormDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(SelectionMethod)
  selectionMethod?: SelectionMethod;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  targetCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  standbyCount?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuestionDto)
  questions: CreateQuestionDto[];
}
```

- [ ] **Step 3: UpdateFormDto 작성**

```typescript
// src/forms/dto/update-form.dto.ts
import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsInt,
  Min,
} from 'class-validator';
import { SelectionMethod } from 'generated/prisma/enums';

export class UpdateFormDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(SelectionMethod)
  selectionMethod?: SelectionMethod;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  targetCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  standbyCount?: number;
}
```

- [ ] **Step 4: GetFormsQueryDto 작성**

```typescript
// src/forms/dto/get-forms-query.dto.ts
import { IsOptional, IsEnum, IsIn } from 'class-validator';
import { FormStatus } from 'generated/prisma/enums';

export class GetFormsQueryDto {
  @IsOptional()
  @IsIn(['creator', 'evaluator'])
  filter?: 'creator' | 'evaluator';

  @IsOptional()
  @IsEnum(FormStatus)
  status?: FormStatus;
}
```

- [ ] **Step 5: UpdateQuestionDto 작성**

```typescript
// src/forms/dto/update-question.dto.ts
import {
  IsEnum,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsArray,
  Min,
} from 'class-validator';
import { QuestionType } from 'generated/prisma/enums';

export class UpdateQuestionDto {
  @IsOptional()
  @IsEnum(QuestionType)
  type?: QuestionType;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  maxScore?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;
}
```

- [ ] **Step 6: ReorderQuestionsDto 작성**

```typescript
// src/forms/dto/reorder-questions.dto.ts
import { IsArray, IsUUID } from 'class-validator';

export class ReorderQuestionsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  questionIds: string[];
}
```

- [ ] **Step 7: 커밋**

```bash
git add src/forms/dto/
git commit -m "feat: Forms, Questions DTO 정의"
```

---

## Task 3: FormsService 구현

**Files:**
- Create: `src/forms/forms.service.ts`

- [ ] **Step 1: FormsService 기본 구조 + create 메서드**

```typescript
// src/forms/forms.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma/prisma.service.js';
import { BusinessException } from 'src/common/errors/business.exception.js';
import { CreateFormDto } from './dto/create-form.dto.js';
import { UpdateFormDto } from './dto/update-form.dto.js';
import { GetFormsQueryDto } from './dto/get-forms-query.dto.js';
import { v4 as uuidv4 } from 'uuid';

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
    const where: any = {};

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
    const data: any = { ...rest };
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

  private toFormResponse(form: any) {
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
      questionIds: form.questions.map((q: any) => q.id),
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
    };
  }

  private toFormDetailResponse(form: any) {
    return {
      ...this.toFormResponse(form),
      questions: form.questions,
    };
  }
}
```

- [ ] **Step 2: 커밋**

```bash
git add src/forms/forms.service.ts
git commit -m "feat: FormsService 구현 (CRUD + publish/close)"
```

---

## Task 4: QuestionsService 구현

**Files:**
- Create: `src/forms/questions.service.ts`

- [ ] **Step 1: QuestionsService 작성**

```typescript
// src/forms/questions.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma/prisma.service.js';
import { BusinessException } from 'src/common/errors/business.exception.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { ReorderQuestionsDto } from './dto/reorder-questions.dto.js';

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
```

- [ ] **Step 2: 커밋**

```bash
git add src/forms/questions.service.ts
git commit -m "feat: QuestionsService 구현 (CRUD + reorder)"
```

---

## Task 5: FormsController 구현

**Files:**
- Create: `src/forms/forms.controller.ts`

- [ ] **Step 1: FormsController 작성**

```typescript
// src/forms/forms.controller.ts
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
import { Roles } from 'src/common/decorators/roles.decorator.js';
import { CurrentUser } from 'src/common/decorators/current-user.decorator.js';
import { FormsService } from './forms.service.js';
import { CreateFormDto } from './dto/create-form.dto.js';
import { UpdateFormDto } from './dto/update-form.dto.js';
import { GetFormsQueryDto } from './dto/get-forms-query.dto.js';

@Controller('forms')
@Roles('ADMIN')
export class FormsController {
  constructor(private formsService: FormsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateFormDto,
  ) {
    const form = await this.formsService.create(userId, dto);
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
      questionIds: form.questions.map((q: any) => q.id),
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
    };
  }

  @Get()
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: GetFormsQueryDto,
  ) {
    return this.formsService.findAll(userId, query);
  }

  @Get(':formId')
  async findOne(@Param('formId') formId: string) {
    return this.formsService.findById(formId);
  }

  @Patch(':formId')
  async update(
    @Param('formId') formId: string,
    @Body() dto: UpdateFormDto,
  ) {
    return this.formsService.update(formId, dto);
  }

  @Delete(':formId')
  async remove(@Param('formId') formId: string) {
    await this.formsService.remove(formId);
    return null;
  }

  @Post(':formId/publish')
  async publish(@Param('formId') formId: string) {
    return this.formsService.publish(formId);
  }

  @Post(':formId/close')
  async close(@Param('formId') formId: string) {
    return this.formsService.close(formId);
  }
}
```

- [ ] **Step 2: 커밋**

```bash
git add src/forms/forms.controller.ts
git commit -m "feat: FormsController 구현 (CRUD + publish/close)"
```

---

## Task 6: QuestionsController 구현

**Files:**
- Create: `src/forms/questions.controller.ts`

- [ ] **Step 1: QuestionsController 작성**

```typescript
// src/forms/questions.controller.ts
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
import { Roles } from 'src/common/decorators/roles.decorator.js';
import { QuestionsService } from './questions.service.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { ReorderQuestionsDto } from './dto/reorder-questions.dto.js';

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
```

> **주의**: `PATCH reorder`가 `PATCH :questionId` 위에 있어야 한다. NestJS는 위에서 아래로 라우트를 매칭하므로, `reorder`를 `:questionId`보다 먼저 선언해야 "reorder"가 questionId 파라미터로 잡히지 않는다.

- [ ] **Step 2: 커밋**

```bash
git add src/forms/questions.controller.ts
git commit -m "feat: QuestionsController 구현 (CRUD + reorder)"
```

---

## Task 7: FormsModule + AppModule 연결

**Files:**
- Create: `src/forms/forms.module.ts`
- Modify: `src/app.module.ts`

- [ ] **Step 1: FormsModule 작성**

```typescript
// src/forms/forms.module.ts
import { Module } from '@nestjs/common';
import { FormsController } from './forms.controller.js';
import { FormsService } from './forms.service.js';
import { QuestionsController } from './questions.controller.js';
import { QuestionsService } from './questions.service.js';

@Module({
  controllers: [FormsController, QuestionsController],
  providers: [FormsService, QuestionsService],
  exports: [FormsService],
})
export class FormsModule {}
```

- [ ] **Step 2: AppModule에 FormsModule import 추가**

`src/app.module.ts`에서 imports 배열에 `FormsModule`을 추가한다:

```typescript
import { FormsModule } from './forms/forms.module';
// ...
imports: [
  // ... 기존 imports ...
  FormsModule,
],
```

- [ ] **Step 3: 빌드 확인**

```bash
npm run build
```

Expected: 컴파일 에러 없이 성공

- [ ] **Step 4: 커밋**

```bash
git add src/forms/forms.module.ts src/app.module.ts
git commit -m "feat: FormsModule 생성 및 AppModule에 연결"
```

---

## Task 8: 수동 검증 — 서버 기동 + API 테스트

**Files:** (없음 — 기존 코드로 테스트)

- [ ] **Step 1: Docker Postgres 확인 및 서버 기동**

```bash
docker compose up -d
npm run start:dev
```

Expected: 서버가 에러 없이 기동, Swagger 문서 `http://localhost:3000/api/docs` 접근 가능

- [ ] **Step 2: 폼 생성 테스트 (curl)**

```bash
# JWT 토큰이 필요하므로 Swagger UI 또는 실제 로그인 후 테스트
# 또는 @Public() 임시 적용 후 테스트
curl -X POST http://localhost:3000/api/v1/forms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -d '{
    "title": "테스트 폼",
    "description": "테스트용 폼입니다",
    "questions": [
      {
        "type": "SHORT_TEXT",
        "title": "이름을 입력해주세요",
        "required": true,
        "order": 0
      }
    ]
  }'
```

Expected: 201 응답, `{ success: true, data: { id: "...", status: "DRAFT", ... } }`

- [ ] **Step 3: 폼 목록 조회, 상세 조회, 수정, 발행, 종료, 삭제 순서대로 검증**

각 엔드포인트가 스펙대로 동작하는지 확인:
1. `GET /forms` — 200, 목록 반환
2. `GET /forms/:formId` — 200, questions 포함
3. `PATCH /forms/:formId` — 200, 수정 반영
4. `POST /forms/:formId/publish` — startDate/endDate 없으면 400, 있으면 200 + publicToken 생성
5. `POST /forms/:formId/close` — PUBLISHED 상태에서 200
6. `DELETE /forms/:formId` — DRAFT에서만 200

- [ ] **Step 4: 질문 CRUD + reorder 검증**

1. `GET /forms/:formId/questions` — 200
2. `POST /forms/:formId/questions` — 201
3. `PATCH /forms/:formId/questions/:questionId` — 200
4. `PATCH /forms/:formId/questions/reorder` — 200, order 재할당 확인
5. `DELETE /forms/:formId/questions/:questionId` — 200

- [ ] **Step 5: 비즈니스 규칙 위반 케이스 검증**

1. PUBLISHED 폼 수정 시도 → 422
2. PUBLISHED 폼 삭제 시도 → 422
3. DRAFT가 아닌 폼에 질문 추가 시도 → 422
4. 존재하지 않는 폼 조회 → 404

---

## Spec Coverage Check

| 스펙 요구사항 | Task |
|-------------|------|
| Form, Question Prisma 모델 | Task 1 |
| POST /forms (질문 동시 생성) | Task 3, 5 |
| GET /forms (filter, status) | Task 3, 5 |
| GET /forms/:formId (questions 포함) | Task 3, 5 |
| PATCH /forms/:formId (DRAFT only) | Task 3, 5 |
| DELETE /forms/:formId (DRAFT only) | Task 3, 5 |
| POST /forms/:formId/publish | Task 3, 5 |
| POST /forms/:formId/close | Task 3, 5 |
| GET /forms/:formId/questions | Task 4, 6 |
| POST /forms/:formId/questions (DRAFT only) | Task 4, 6 |
| PATCH /forms/:formId/questions/:questionId (DRAFT only) | Task 4, 6 |
| DELETE /forms/:formId/questions/:questionId (DRAFT only) | Task 4, 6 |
| PATCH /forms/:formId/questions/reorder (DRAFT only) | Task 4, 6 |
| 응답에 authorEmail, evaluatorIds, questionIds 포함 | Task 3 |
| publicToken 자동 생성 (발행 시) | Task 3 |
| SCHEDULED vs PUBLISHED 분기 | Task 3 |
