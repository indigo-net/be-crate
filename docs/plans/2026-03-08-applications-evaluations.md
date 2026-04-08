# Applications + Evaluations Domain Implementation Plan

> **목표**: 지원서 제출, 평가 시스템, 점수 계산, 활동 로그 구현

---

## 1. 개요

### 범위
- 지원서 제출 (Public API)
- 지원서 목록/상세 조회
- 평가 생성/수정
- 평가 상태 전이 (PENDING ↔ IN_PROGRESS → COMPLETED)
- 점수 계산 (가중 평균)
- Activities 자동 생성

### 기술 스택
- Prisma ORM
- Class Validator (DTO 검증)
- 트랜잭션 처리

---

## 2. 데이터베이스 스키마

### Application 모델

```prisma
model Application {
  id             String   @id @default(uuid())
  formId         String
  applicantName  String
  applicantEmail String
  status         ApplicationStatus @default(SUBMITTED)
  submittedAt    DateTime @default(now())
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  form           Form     @relation(fields: [formId], references: [id], onDelete: Cascade)
  answers        Answer[]
  evaluations    Evaluation[]

  @@unique([formId, applicantEmail])
  @@index([formId])
  @@index([status])
}

model Answer {
  id           String @id @default(uuid())
  applicationId String
  questionId   String
  value        Json
  createdAt    DateTime @default(now())

  application  Application @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  question     Question   @relation(fields: [questionId], references: [id], onDelete: Cascade)

  @@unique([applicationId, questionId])
  @@index([applicationId])
}

model Evaluation {
  id              String          @id @default(uuid())
  applicationId   String
  evaluatorId     String
  formId          String
  status          EvaluationStatus @default(PENDING)
  totalScore      Float           @default(0)
  overallComment  String?
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  application     Application @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  evaluator       User        @relation(fields: [evaluatorId], references: [id], onDelete: Cascade)
  form            Form        @relation(fields: [formId], references: [id], onDelete: Cascade)
  scores          EvaluationScore[]

  @@unique([applicationId, evaluatorId])
  @@index([applicationId])
  @@index([evaluatorId])
  @@index([formId])
}

model EvaluationScore {
  id           String @id @default(uuid())
  evaluationId String
  questionId   String
  score        Int
  comment      String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  evaluation   Evaluation @relation(fields: [evaluationId], references: [id], onDelete: Cascade)
  question     Question   @relation(fields: [questionId], references: [id], onDelete: Cascade)

  @@unique([evaluationId, questionId])
  @@index([evaluationId])
}

model Activity {
  id        String       @id @default(uuid())
  userId    String?
  formId    String?
  user      String
  action    String
  target    String
  type      ActivityType
  createdAt DateTime     @default(now())

  form      Form?        @relation(fields: [formId], references: [id], onDelete: SetNull)

  @@index([formId])
  @@index([createdAt])
}

enum ApplicationStatus {
  SUBMITTED
  UNDER_REVIEW
  EVALUATED
}

enum EvaluationStatus {
  PENDING
  IN_PROGRESS
  COMPLETED
}

enum ActivityType {
  PASS
  RECV
  NOTE
  STAT
}
```

### 마이그레이션

```bash
npx prisma migrate dev --name create_applications_evaluations_tables
```

---

## 3. 구현 태스크

### 3.1 모듈 구조

```
src/applications/
├── applications.module.ts
├── applications.controller.ts
├── applications.service.ts
└── dto/
    ├── create-application.dto.ts
    └── ...

src/evaluations/
├── evaluations.module.ts
├── evaluations.controller.ts
├── evaluations.service.ts
└── dto/
    ├── create-evaluation.dto.ts
    └── update-evaluation.dto.ts

src/activities/
├── activities.module.ts
├── activities.controller.ts
├── activities.service.ts
└── listeners/
    └── activity.listener.ts

src/public/
├── public.controller.ts
└── public.service.ts
    └── applications/
        └── submit-application.service.ts
```

### 3.2 태스크 목록

#### Task 1: Prisma 스키마 및 마이그레이션
- [ ] Application, Answer, Evaluation, EvaluationScore, Activity 모델 정의
- [ ] Enum 타입 정의 (ApplicationStatus, EvaluationStatus, ActivityType)
- [ ] 마이그레이션 실행
- [ ] Prisma Client 재생성

#### Task 2: Applications 모듈 (관리자용)
- [ ] `src/applications/applications.module.ts` 생성
- [ ] `GET /api/v1/forms/:formId/applications` - 목록 조회 (페이지네이션)
- [ ] `GET /api/v1/applications/:applicationId` - 상세 조회
- [ ] 권한 검증 (평가자 할당 여부)

#### Task 3: Public 지원서 제출
- [ ] `POST /api/v1/public/forms/:publicToken/applications` - 지원서 제출
- [ ] PUBLISHED 상태 검증
- [ ] 이메일 중복 제출 방지
- [ ] 필수 질문 미답변 검증
- [ ] Activity 자동 생성 (RECV)

#### Task 4: Evaluations 모듈
- [ ] `src/evaluations/evaluations.module.ts` 생성
- [ ] `POST /api/v1/evaluations` - 평가 생성
- [ ] `PATCH /api/v1/evaluations/:evaluationId` - 평가 수정
- [ ] `GET /api/v1/applications/:applicationId/evaluations` - 평가 목록
- [ ] CLOSED 상태 검증
- [ ] 중복 평가 방지

#### Task 5: 평가 상태 전이
- [ ] PENDING → IN_PROGRESS (첫 점수 입력 시)
- [ ] IN_PROGRESS → PENDING (가능)
- [ ] IN_PROGRESS → COMPLETED (명시적)
- [ ] COMPLETED 수정 방지

#### Task 6: 점수 계산
- [ ] 가중 평균 알고리즘 구현
- [ ] totalScore 자동 계산
- [ ] 점수 범위 검증 (0 ~ maxScore)

#### Task 7: Activities 모듈
- [ ] `src/activities/activities.module.ts` 생성
- [ ] `GET /api/v1/activities` - 활동 로그 조회
- [ ] 이벤트 리스너 구현
- [ ] 자동 생성 규칙 적용

---

## 4. API 명세

### 4.1 지원서 제출 (Public)

```http
POST /api/v1/public/forms/:publicToken/applications
```

**Request Body:**

```typescript
interface SubmitApplicationRequest {
  applicantName: string;
  applicantEmail: string;
  answers: {
    questionId: string;
    value: string | string[];
  }[];
}
```

**Response:**

```typescript
interface ApplicationResponse {
  id: string;
  formId: string;
  applicantName: string;
  applicantEmail: string;
  status: 'SUBMITTED';
  answers: {
    questionId: string;
    value: string | string[] | null;
  }[];
  submittedAt: string;
  createdAt: string;
}
```

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| 폼이 PUBLISHED 아님 | 422 | `FORM_NOT_PUBLISHED` |
| 동일 이메일 중복 제출 | 409 | `DUPLICATE_APPLICATION` |
| 필수 질문 미답변 | 400 | `VALIDATION_ERROR` |

### 4.2 지원서 목록 조회

```http
GET /api/v1/forms/:formId/applications?page=1&limit=10&status=SUBMITTED
```

**Query Parameters:**

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| page | number | No | 페이지 번호 (기본값: 1) |
| limit | number | No | 페이지당 항목 수 (기본값: 10) |
| status | string | No | ApplicationStatus 필터 |

**Response:**

```typescript
interface ApplicationsListResponse {
  success: true;
  data: ApplicationListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

### 4.3 평가 생성

```http
POST /api/v1/evaluations
```

**Request Body:**

```typescript
interface CreateEvaluationRequest {
  applicationId: string;
  formId: string;
}
```

**Response:**

```typescript
interface EvaluationResponse {
  id: string;
  applicationId: string;
  evaluatorId: string;
  formId: string;
  status: 'PENDING';
  scores: {
    questionId: string;
    score: number;
    maxScore: number;
    weight: number;
    comment: string | null;
  }[];
  totalScore: number;
  overallComment: string | null;
  createdAt: string;
  updatedAt: string;
}
```

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| 이미 평가 생성됨 | 409 | `DUPLICATE_EVALUATION` |
| 폼이 CLOSED 아님 | 422 | `FORM_NOT_CLOSED` |
| 존재하지 않는 지원서 | 404 | `NOT_FOUND` |

### 4.4 평가 수정

```http
PATCH /api/v1/evaluations/:evaluationId
```

**Request Body:**

```typescript
interface UpdateEvaluationRequest {
  scores?: {
    questionId: string;
    score: number;
    comment?: string;
  }[];
  status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  overallComment?: string;
}
```

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| 존재하지 않는 평가 | 404 | `NOT_FOUND` |
| 본인 평가가 아님 | 403 | `FORBIDDEN` |
| COMPLETED 상태 | 422 | `EVALUATION_ALREADY_COMPLETED` |
| 잘못된 점수 범위 | 400 | `VALIDATION_ERROR` |

### 4.5 활동 로그 조회

```http
GET /api/v1/activities?limit=20&formId=xxx
```

**Query Parameters:**

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| limit | number | No | 조회할 항목 수 (기본값: 20) |
| formId | string | No | 특정 폼의 활동만 조회 |

**Response:**

```typescript
interface ActivitiesResponse {
  id: string;
  userId: string | null;
  user: string;
  action: string;
  target: string;
  type: 'PASS' | 'RECV' | 'NOTE' | 'STAT';
  createdAt: string;
}[]
```

---

## 5. 비즈니스 로직

### 5.1 지원서 제출 검증

```typescript
async submitApplication(publicToken: string, dto: SubmitApplicationRequest) {
  // 1. 폼 조회 및 상태 검증
  const form = await this.prisma.form.findUnique({
    where: { publicToken },
    include: { questions: true },
  });

  if (!form || form.status !== 'PUBLISHED') {
    throw new BusinessException('FORM_NOT_PUBLISHED');
  }

  // 2. 이메일 중복 검증
  const existing = await this.prisma.application.findUnique({
    where: {
      formId_applicantEmail: {
        formId: form.id,
        applicantEmail: dto.applicantEmail,
      },
    },
  });

  if (existing) {
    throw new ConflictException('DUPLICATE_APPLICATION');
  }

  // 3. 필수 질문 검증
  const requiredIds = form.questions.filter(q => q.required).map(q => q.id);
  const answeredIds = dto.answers.map(a => a.questionId);

  const missingRequired = requiredIds.filter(id => !answeredIds.includes(id));
  if (missingRequired.length > 0) {
    throw new ValidationException('필수 질문 미답변', { missing: missingRequired });
  }

  // 4. 트랜잭션으로 저장
  const application = await this.prisma.$transaction(async (tx) => {
    const app = await tx.application.create({
      data: {
        formId: form.id,
        applicantName: dto.applicantName,
        applicantEmail: dto.applicantEmail,
        answers: {
          create: dto.answers.map(a => ({
            questionId: a.questionId,
            value: a.value,
          })),
        },
      },
    });

    // Activity 생성
    await tx.activity.create({
      data: {
        formId: form.id,
        user: dto.applicantEmail,
        action: '새 지원서 접수',
        target: dto.applicantEmail,
        type: 'RECV',
      },
    });

    return app;
  });

  return application;
}
```

### 5.2 평가 생성

```typescript
async createEvaluation(dto: CreateEvaluationRequest, userId: string) {
  // 1. 지원서 조회
  const application = await this.prisma.application.findUnique({
    where: { id: dto.applicationId },
    include: {
      form: { include: { questions: true, evaluators: true } },
      evaluations: true,
    },
  });

  if (!application) {
    throw new NotFoundException('NOT_FOUND');
  }

  // 2. 폼 상태 검증
  if (application.form.status !== 'CLOSED') {
    throw new BusinessException('FORM_NOT_CLOSED');
  }

  // 3. 중복 평가 검증
  const existing = application.evaluations.find(e => e.evaluatorId === userId);
  if (existing) {
    throw new ConflictException('DUPLICATE_EVALUATION');
  }

  // 4. 권한 검증
  const isAssigned = application.form.evaluators.some(e => e.userId === userId);
  const isAdmin = await this.checkAdmin(userId);

  if (!isAssigned && !isAdmin) {
    throw new ForbiddenException('FORBIDDEN');
  }

  // 5. 평가 생성 (Score 초기화)
  const evaluation = await this.prisma.evaluation.create({
    data: {
      applicationId: dto.applicationId,
      evaluatorId: userId,
      formId: dto.formId,
      status: 'PENDING',
      scores: {
        create: application.form.questions.map(q => ({
          questionId: q.id,
          score: 0,
        })),
      },
    },
    include: { scores: true },
  });

  return evaluation;
}
```

### 5.3 점수 계산

```typescript
calculateTotalScore(scores: EvaluationScore[], questions: Question[]): number {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const score of scores) {
    const question = questions.find(q => q.id === score.questionId);
    if (question) {
      weightedSum += score.score * question.weight;
      totalWeight += question.weight;
    }
  }

  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

// 예시:
// Q1: score=80, weight=2 → 160
// Q2: score=90, weight=1 → 90
// Q3: score=70, weight=1 → 70
// totalScore = (160 + 90 + 70) / (2 + 1 + 1) = 320 / 4 = 80
```

### 5.4 평가 상태 전이

```typescript
async updateEvaluation(evaluationId: string, dto: UpdateEvaluationRequest, userId: string) {
  const evaluation = await this.prisma.evaluation.findUnique({
    where: { id: evaluationId },
  });

  if (!evaluation) {
    throw new NotFoundException('NOT_FOUND');
  }

  // 본인 평가만 수정 가능
  if (evaluation.evaluatorId !== userId) {
    throw new ForbiddenException('FORBIDDEN');
  }

  // COMPLETED 상태는 수정 불가
  if (evaluation.status === 'COMPLETED') {
    throw new BusinessException('EVALUATION_ALREADY_COMPLETED');
  }

  // 상태 전이 로직
  let newStatus = evaluation.status;

  if (dto.status) {
    newStatus = dto.status;
  } else if (dto.scores && dto.scores.length > 0 && evaluation.status === 'PENDING') {
    // 첫 점수 입력 시 PENDING → IN_PROGRESS
    newStatus = 'IN_PROGRESS';
  }

  // 점수 범위 검증
  if (dto.scores) {
    for (const s of dto.scores) {
      if (s.score < 0 || s.score > 100) {
        throw new ValidationException('점수는 0-100 사이여야 합니다.');
      }
    }
  }

  // 업데이트
  const updated = await this.prisma.evaluation.update({
    where: { id: evaluationId },
    data: {
      status: newStatus,
      overallComment: dto.overallComment,
      ...(dto.scores && {
        scores: {
          update: dto.scores.map(s => ({
            where: {
              evaluationId_questionId: {
                evaluationId,
                questionId: s.questionId,
              },
            },
            data: {
              score: s.score,
              comment: s.comment,
            },
          })),
        },
      }),
    },
    include: { scores: true },
  });

  // COMPLETED 시 Activity 생성
  if (newStatus === 'COMPLETED') {
    await this.createActivity({
      userId,
      formId: evaluation.formId,
      action: '평가 완료',
      target: `지원서 #${evaluation.applicationId}`,
      type: 'PASS',
    });
  }

  return updated;
}
```

---

## 6. Activity 자동 생성 규칙

| 이벤트 | ActivityType | 예시 |
|--------|--------------|------|
| 평가 완료 (COMPLETED) | PASS | "홍길동님이 지원서 #123 평가 완료" |
| 지원서 제출 | RECV | "새 지원서 접수 (user@example.com)" |
| 폼 상태 변경 | STAT | "폼 '2024 신입 모집'이 PUBLISHED로 변경" |
| 기타 노트 | NOTE | 관리자 메모 (향후 확장용) |

### 구현 (이벤트 리스너)

```typescript
// src/activities/listeners/activity.listener.ts
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

@Injectable()
export class ActivityListener {
  constructor(private prisma: PrismaService) {}

  @OnEvent('application.submitted')
  async handleApplicationSubmitted(payload: { formId: string; email: string }) {
    await this.prisma.activity.create({
      data: {
        formId: payload.formId,
        user: payload.email,
        action: '새 지원서 접수',
        target: payload.email,
        type: 'RECV',
      },
    });
  }

  @OnEvent('evaluation.completed')
  async handleEvaluationCompleted(payload: { userId: string; formId: string; applicationId: string; userName: string }) {
    await this.prisma.activity.create({
      data: {
        userId: payload.userId,
        formId: payload.formId,
        user: payload.userName,
        action: '평가 완료',
        target: `지원서 #${payload.applicationId}`,
        type: 'PASS',
      },
    });
  }

  @OnEvent('form.status_changed')
  async handleFormStatusChanged(payload: { formId: string; title: string; status: string }) {
    await this.prisma.activity.create({
      data: {
        formId: payload.formId,
        user: 'System',
        action: `상태 변경: ${payload.status}`,
        target: `폼 '${payload.title}'`,
        type: 'STAT',
      },
    });
  }
}
```

---

## 7. EvaluationStatus 전이 다이어그램

```
                 점수 입력                   status: 'COMPLETED'
                    │                              │
                    ▼                              │
┌─────────┐    ┌─────────────┐    ┌───────────┐   │
│ PENDING │───>│ IN_PROGRESS │───>│ COMPLETED │◀──┘
└─────────┘    └─────────────┘    └───────────┘
     ▲                │                  │
     │                │                  │
     └────────────────┘                  │
         (가능)                      수정 불가
```

| 상태 | 설명 | 전이 조건 |
|------|------|-----------|
| PENDING | 평가 생성 직후 기본값 | 첫 점수 입력 시 → IN_PROGRESS |
| IN_PROGRESS | 평가 진행 중 | → PENDING (가능), → COMPLETED |
| COMPLETED | 평가 완료 | 수정 불가 (읽기 전용) |

---

## 8. 검증 체크리스트

### 기능 검증
- [ ] PUBLISHED 폼에만 지원서 제출 가능
- [ ] 동일 이메일 중복 제출 방지
- [ ] 필수 질문 미답변 시 에러
- [ ] CLOSED 폼에서만 평가 생성 가능
- [ ] 중복 평가 방지
- [ ] 점수 범위 검증 (0 ~ 100)
- [ ] totalScore 자동 계산
- [ ] COMPLETED 상태 수정 방지

### 권한 검증
- [ ] ADMIN은 모든 지원서 평가 가능
- [ ] EVALUATOR는 할당된 폼만 평가 가능
- [ ] 본인 평가만 수정 가능

### Activity 검증
- [ ] 지원서 제출 시 RECV 생성
- [ ] 평가 완료 시 PASS 생성
- [ ] 폼 상태 변경 시 STAT 생성

---

## 9. 의존성

```bash
npm install @nestjs/event-emitter
```

---

## 10. 참고 자료

- [BACKEND_REQUIREMENTS.md](../../BACKEND_REQUIREMENTS.md) Section 5.5, 5.6, 5.7, 5.9
- [CLAUDE.md](../../CLAUDE.md)
- [NestJS Events](https://docs.nestjs.com/techniques/events)

---

**작성일**: 2026-03-08
**예상 소요 시간**: 10-14시간
