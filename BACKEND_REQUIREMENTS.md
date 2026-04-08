# CRATE Backend Requirements Specification

> **프론트엔드 개발 완료 후 백엔드 개발 착수를 위한 요구사항 명세서**
>
> 이 문서는 CRATE 서비스의 백엔드 API 개발을 위한 기술 요구사항을 정의합니다.

---

## 1. 서비스 개요

### 1.1 서비스 소개

**CRATE**는 지원서 수집부터 평가까지, 선발의 모든 과정을 하나로 통합하는 Selection Optimization Solution입니다.

기존의 파편화된 모집 프로세스를 혁신하여 '수집'을 넘어 **'선발'의 본질**에 집중할 수 있는 환경을 제공합니다.

### 1.2 핵심 가치

| 가치 | 설명 |
| --- | --- |
| **수집보다 선발에 집중** | 단순 데이터 취합을 넘어, 수집 이후의 평가 프로세스를 체계화하여 의사결정의 질을 높임 |
| **협업 기반 평가 시스템** | 다수의 평가자가 실시간으로 진행 상황을 공유하고 업무를 효율적으로 배분할 수 있는 협업 환경 |
| **운영 리소스 최적화** | 선발 프로세스에 불필요한 기능을 과감히 제거하고 핵심 로직에 집중하여 업무 민첩성 극대화 |

### 1.3 타겟 사용자

- **학생 자치 기구**: 신입 부원 모집 시 공동 평가 및 투명한 스크리닝이 필요한 조직
- **스타트업 채용 팀**: 빠른 서류 검토와 팀 단위의 효율적인 협업 평가이 필요한 소규모 조직
- **행사 운영 위원회**: 정의된 평가 기준에 따라 공정하고 객관적으로 합격자를 선발해야 하는 운영진
- **프로젝트 빌더**: 직관적이고 표준화된 선발 도구가 필요한 모든 프로젝트 단위

---

## 2. 주요 기능

### 2.1 폼 엔진 (Form Engine)

- **응답 스키마 최적화**: 단답·장문·객관식(단일/복수) 등 선발에 필수적인 4종 응답 유형 지원
- **다이내믹 인터페이스**: 드래그 앤 드롭 방식의 직관적인 문항 배치 및 실시간 미리보기 제공

### 2.2 거버넌스 및 권한 관리 (Governance)

- **역할 기반 제어 (RBAC)**: 마스터 관리자(ADMIN)와 평가자(EVALUATOR) 간의 명확한 권한 분리로 데이터 보안성 확보
- **워크플로우 배분**: 특정 지원서나 평가 항목을 담당자에게 전략적으로 할당하는 기능 지원

### 2.3 지능형 평가 시스템 (Evaluation)

- **정량 평가 알고리즘**: 가중치 설정을 통한 자동 점수 합산 및 실시간 순위 산출
- **다양한 선발 모드**:
  - 정량평가 (QUANTITATIVE): 점수 기반 선발
  - 선착순 (FIRST_COME_FIRST_SERVED): 목표 정원에 따른 선착순 마감
  - 추첨제 (LOTTERY): 공정성을 담보하는 무작위 추첨

---

## 3. 인증 (Authentication)

### 3.1 인증 방식

- **OAuth 2.0**: Kakao 소셜 로그인
- **JWT**: Access Token + Refresh Token 방식

### 3.2 인증 플로우

```
1. 사용자가 Kakao 로그인 버튼 클릭
2. Kakao OAuth 페이지로 리다이렉트
3. 사용자 인증 후 Authorization Code와 함께 콜백
4. 백엔드에서 Authorization Code로 Kakao Access Token 교환
5. Kakao 사용자 정보 조회
6. 서비스 JWT (Access + Refresh) 발급
7. 클라이언트에 JWT 반환
```

### 3.3 인증 영역 구분

| 경로 | 인증 필요 | 설명 |
|------|-----------|------|
| `/api/v1/*` | ✅ 필수 | 관리자/평가자용 API |
| `/api/v1/public/*` | ❌ 불필요 | 지원자용 공개 API |

---

## 4. API 컨트랙트

### 4.1 기본 URL

```
/api/v1/*           # 인증 필요 (관리자/평가자)
/api/v1/public/*    # 인증 불필요 (지원자)
```

### 4.2 공통 응답 포맷

```typescript
// 단일 항목 성공 응답
interface ApiResponse<T> {
  success: true;
  data: T;
}

// 목록 성공 응답
interface ApiListResponse<T> {
  success: true;
  data: T[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// 에러 응답
interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
```

### 4.3 에러 코드 체계

| 코드 | HTTP Status | 설명 |
|------|-------------|------|
| `UNAUTHORIZED` | 401 | 인증 필요 / 토큰 만료 |
| `FORBIDDEN` | 403 | 권한 없음 |
| `NOT_FOUND` | 404 | 리소스 없음 |
| `VALIDATION_ERROR` | 400 | 요청 데이터 검증 실패 |
| `QUESTION_OPTIONS_REQUIRED` | 400 | 객관식 질문에 options 누락 |
| `DUPLICATE_EVALUATION` | 409 | 이미 평가 생성됨 |
| `DUPLICATE_APPLICATION` | 409 | 동일 이메일로 중복 제출 |
| `FORM_NOT_PUBLISHED` | 422 | 지원서 제출 시 폼이 PUBLISHED가 아님 |
| `FORM_NOT_CLOSED` | 422 | 평가 시 폼이 CLOSED가 아님 |
| `FORM_NOT_DRAFT` | 422 | DRAFT가 아닌 폼 수정 시도 |
| `EVALUATION_ALREADY_COMPLETED` | 422 | 완료된 평가 수정 시도 |
| `BUSINESS_RULE_ERROR` | 422 | 비즈니스 규칙 위반 |
| `INTERNAL_ERROR` | 500 | 서버 내부 오류 |

---

## 5. 엔드포인트별 요구사항

### 5.1 Users API (사용자)

#### 5.1.1 내 정보 조회

```http
GET /api/v1/users/me
```

**Response:**

```typescript
interface GetMeResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}
```

#### 5.1.2 사용자 목록 조회

```http
GET /api/v1/users
```

**Query Parameters:**

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `role` | string | No | `ADMIN` \| `EVALUATOR` 필터 |

**Response:**

```typescript
interface GetUsersResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}[]
```

---

### 5.2 Forms API (공고 관리)

#### 5.2.1 공고 목록 조회

```http
GET /api/v1/forms
```

**Query Parameters:**

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `filter` | string | No | `creator` (내가 생성) \| `evaluator` (내가 평가자) |
| `status` | string | No | FormStatus 필터 |

**Response:**

```typescript
interface GetFormsResponse {
  id: string;
  title: string;
  description: string | null;
  status: FormStatus;
  selectionMethod: SelectionMethod;
  publicToken: string | null;      // PUBLISHED 시 생성
  startDate: string | null;
  endDate: string | null;
  targetCount: number | null;
  standbyCount: number | null;
  questionIds: string[];
  authorId: string;
  authorEmail: string;
  evaluatorIds: string[];
  createdAt: string;
  updatedAt: string;
}[]
```

#### 5.2.2 공고 상세 조회

```http
GET /api/v1/forms/{formId}
```

**Response:** `GetFormsResponse` (단일 객체)

#### 5.2.3 공고 생성

```http
POST /api/v1/forms
```

**Request Body:**

```typescript
interface PostFormRequestData {
  title: string;
  description: string | null;
  status: FormStatus;
  selectionMethod: SelectionMethod;
  startDate: string | null;
  endDate: string | null;
  targetCount: number | null;
  standbyCount: number | null;
  questions: QuestionRequestData[];
}

interface QuestionRequestData {
  type: QuestionType;
  title: string;
  description: string | null;
  required: boolean;
  order: number;
  options: string[] | null;
  maxScore: number;      // 기본값: 100
  weight: number;        // 기본값: 1.0
}
```

**Response:**

```typescript
interface PostFormResponse {
  id: string;
  title: string;
  description: string | null;
  status: FormStatus;
  selectionMethod: SelectionMethod;
  publicToken: string | null;
  startDate: string | null;
  endDate: string | null;
  targetCount: number | null;
  standbyCount: number | null;
  questionIds: string[];
  questions: QuestionResponse[];
  authorId: string;
  authorEmail: string;
  evaluatorIds: string[];
  createdAt: string;
  updatedAt: string;
}

interface QuestionResponse {
  id: string;
  formId: string;
  type: QuestionType;
  title: string;
  description: string | null;
  required: boolean;
  order: number;
  options: string[] | null;
  maxScore: number;
  weight: number;
  createdAt: string;
  updatedAt: string;
}
```

#### 5.2.4 공고 수정

```http
PATCH /api/v1/forms/{formId}
```

**Request Body:** (DRAFT 상태에서만 가능)

```typescript
interface PatchFormRequestData {
  title?: string;
  description?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  selectionMethod?: SelectionMethod;
  targetCount?: number | null;
  standbyCount?: number | null;
}
```

**Response:** `PostFormResponse`

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| DRAFT가 아님 | 422 | `FORM_NOT_DRAFT` |
| 존재하지 않는 폼 | 404 | `NOT_FOUND` |

#### 5.2.5 공고 삭제

```http
DELETE /api/v1/forms/{formId}
```

**조건:** DRAFT 상태에서만 가능

**Response:**

```typescript
interface DeleteFormResponse {
  success: true;
  data: { id: string };
}
```

#### 5.2.6 공고 수동 종료

```http
POST /api/v1/forms/{formId}/close
```

**조건:** ADMIN만 가능, PUBLISHED 상태에서만 가능

**Response:** `PostFormResponse` (status: CLOSED)

---

### 5.3 Questions API (질문 관리)

#### 5.3.1 폼 질문 목록 조회

```http
GET /api/v1/forms/{formId}/questions
```

**Response:**

```typescript
interface GetQuestionsResponse {
  id: string;
  formId: string;
  title: string;
  description: string | null;
  type: QuestionType;
  required: boolean;
  order: number;
  options: string[] | null;
  maxScore: number;
  weight: number;
  createdAt: string;
  updatedAt: string;
}[]
```

#### 5.3.2 질문 추가

```http
POST /api/v1/forms/{formId}/questions
```

**조건:** DRAFT 상태에서만 가능

**Request Body:** `QuestionRequestData`

**Response:** `QuestionResponse`

#### 5.3.3 질문 수정

```http
PATCH /api/v1/forms/{formId}/questions/{questionId}
```

**조건:** DRAFT 상태에서만 가능

**Request Body:** `Partial<QuestionRequestData>`

**Response:** `QuestionResponse`

#### 5.3.4 질문 삭제

```http
DELETE /api/v1/forms/{formId}/questions/{questionId}
```

**조건:** DRAFT 상태에서만 가능

**Response:**

```typescript
interface DeleteQuestionResponse {
  success: true;
  data: { id: string };
}
```

#### 5.3.5 질문 순서 변경

```http
POST /api/v1/forms/{formId}/questions/reorder
```

**조건:** DRAFT 상태에서만 가능

**Request Body:**

```typescript
interface ReorderQuestionsRequest {
  questionIds: string[];  // 새로운 순서대로 정렬된 ID 배열
}
```

**Response:** `GetQuestionsResponse`

---

### 5.4 Evaluator Assignment API (평가자 할당)

#### 5.4.1 평가자 할당

```http
POST /api/v1/forms/{formId}/evaluators
```

**Request Body:**

```typescript
interface AssignEvaluatorsRequest {
  userIds: string[];
}
```

**Response:**

```typescript
interface AssignEvaluatorsResponse {
  formId: string;
  assignedEvaluators: {
    id: string;
    name: string;
    email: string;
  }[];
}
```

#### 5.4.2 평가자 할당 해제

```http
DELETE /api/v1/forms/{formId}/evaluators/{userId}
```

**Response:**

```typescript
interface UnassignEvaluatorResponse {
  success: true;
  data: {
    formId: string;
    unassignedUserId: string;
  };
}
```

---

### 5.5 Public API (지원자용 - 인증 불필요)

#### 5.5.1 공개 폼 조회

```http
GET /api/v1/public/forms/{publicToken}
```

**조건:** 폼이 PUBLISHED 상태여야 함

**Response:**

```typescript
interface PublicFormResponse {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  questions: {
    id: string;
    title: string;
    description: string | null;
    type: QuestionType;
    required: boolean;
    order: number;
    options: string[] | null;
  }[];
}
```

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| 유효하지 않은 토큰 | 404 | `NOT_FOUND` |
| 폼이 PUBLISHED 아님 | 422 | `FORM_NOT_PUBLISHED` |

#### 5.5.2 지원서 제출

```http
POST /api/v1/public/forms/{publicToken}/applications
```

**Request Body:**

```typescript
interface PostApplicationRequestData {
  applicantName: string;
  applicantEmail: string;
  answers: {
    questionId: string;
    value: string | string[];  // 객관식: string[], 주관식: string
  }[];
}
```

**Response:**

```typescript
interface PostApplicationResponse {
  id: string;
  formId: string;
  applicantName: string;
  applicantEmail: string;
  status: 'SUBMITTED';
  answers: ApplicationAnswer[];
  submittedAt: string;
  createdAt: string;
}

interface ApplicationAnswer {
  questionId: string;
  value: string | string[] | null;
}
```

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| 폼이 PUBLISHED 아님 | 422 | `FORM_NOT_PUBLISHED` |
| 동일 이메일 중복 제출 | 409 | `DUPLICATE_APPLICATION` |
| 필수 질문 미답변 | 400 | `VALIDATION_ERROR` |

---

### 5.6 Applications API (지원서 - 관리자용)

#### 5.6.1 지원서 목록 조회

```http
GET /api/v1/forms/{formId}/applications
```

**Query Parameters:**

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `page` | number | No | 페이지 번호 (기본값: 1) |
| `limit` | number | No | 페이지당 항목 수 (기본값: 10) |
| `status` | string | No | ApplicationStatus 필터 |

**Response:**

```typescript
interface GetApplicationsResponse {
  data: ApplicationListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface ApplicationListItem {
  id: string;
  formId: string;
  applicantName: string;
  applicantEmail: string;
  status: ApplicationStatus;
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
}
```

#### 5.6.2 지원서 상세 조회

```http
GET /api/v1/applications/{applicationId}
```

**Response:**

```typescript
interface GetApplicationResponse {
  id: string;
  formId: string;
  applicantName: string;
  applicantEmail: string;
  status: ApplicationStatus;
  answers: ApplicationAnswer[];
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
}
```

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| 존재하지 않는 지원서 | 404 | `NOT_FOUND` |
| 권한 없음 | 403 | `FORBIDDEN` |

---

### 5.7 Evaluations API (평가)

#### 5.7.1 평가 생성

```http
POST /api/v1/evaluations
```

**조건:** CLOSED 상태에서만 가능

**Request Body:**

```typescript
interface PostEvaluationRequestData {
  applicationId: string;
  formId: string;
}
```

**Response:**

```typescript
interface PostEvaluationResponse {
  id: string;
  applicationId: string;
  evaluatorId: string;
  formId: string;
  status: 'PENDING';
  scores: QuestionScore[];
  totalScore: number;
  overallComment: null;
  createdAt: string;
  updatedAt: string;
}

interface QuestionScore {
  questionId: string;
  score: number;       // 0 ~ maxScore
  maxScore: number;    // 질문의 최대 점수
  weight: number;      // 질문의 가중치
  comment: string | null;
}
```

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| 이미 평가 생성됨 | 409 | `DUPLICATE_EVALUATION` |
| 존재하지 않는 지원서 | 404 | `NOT_FOUND` |
| 폼이 CLOSED 아님 | 422 | `FORM_NOT_CLOSED` |

#### 5.7.2 평가 수정

```http
PATCH /api/v1/evaluations/{evaluationId}
```

**조건:**
- 본인 평가만 수정 가능
- COMPLETED 상태에서는 수정 불가

**Request Body:**

```typescript
interface PatchEvaluationRequestData {
  scores?: {
    questionId: string;
    score: number;
    comment?: string;
  }[];
  status?: EvaluationStatus;
  overallComment?: string;
}
```

**Response:** `PostEvaluationResponse` (업데이트된 값)

**자동 상태 전이:**
- 첫 점수 입력 시 `PENDING` → `IN_PROGRESS` 자동 전이
- `status: 'COMPLETED'` 명시 시 `IN_PROGRESS` → `COMPLETED`

**에러 케이스:**

| 상황 | HTTP Status | Error Code |
|------|-------------|------------|
| 존재하지 않는 평가 | 404 | `NOT_FOUND` |
| 본인 평가가 아님 | 403 | `FORBIDDEN` |
| COMPLETED 상태 | 422 | `EVALUATION_ALREADY_COMPLETED` |
| 잘못된 점수 범위 | 400 | `VALIDATION_ERROR` |

#### 5.7.3 지원서별 평가 목록 조회

```http
GET /api/v1/applications/{applicationId}/evaluations
```

**Response:**

```typescript
interface GetApplicationEvaluationsResponse {
  id: string;
  applicationId: string;
  evaluatorId: string;
  evaluatorName: string;
  formId: string;
  status: EvaluationStatus;
  scores: QuestionScore[];
  totalScore: number;
  overallComment: string | null;
  createdAt: string;
  updatedAt: string;
}[]
```

---

### 5.8 Evaluators API (평가자 정보)

#### 5.8.1 평가자 목록 조회

```http
GET /api/v1/evaluators
```

**Response:**

```typescript
interface GetEvaluatorsResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  assignedForms: {
    formId: string;
    title: string;
    progress: number;  // 0-100
  }[];
  lastActive: string;
}[]
```

---

### 5.9 Activities API (활동 로그)

#### 5.9.1 활동 로그 조회

```http
GET /api/v1/activities
```

**Query Parameters:**

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `limit` | number | No | 조회할 항목 수 (기본값: 20) |
| `formId` | string | No | 특정 폼의 활동만 조회 |

**Response:**

```typescript
interface GetActivitiesResponse {
  id: string;
  userId: string | null;
  user: string;
  action: string;
  target: string;
  type: ActivityType;
  createdAt: string;
}[]
```

**활동 자동 생성 규칙:**

| 이벤트 | ActivityType | 예시 |
|--------|--------------|------|
| 평가 완료 (COMPLETED) | `PASS` | "홍길동님이 지원서 #123 평가 완료" |
| 지원서 제출 | `RECV` | "새 지원서 접수 (user@example.com)" |
| 폼 상태 변경 | `STAT` | "폼 '2024 신입 모집'이 PUBLISHED로 변경" |
| 기타 노트 | `NOTE` | 관리자 메모 (향후 확장용) |

---

## 6. 비즈니스 규칙

### 6.1 Form 상태 전이

```
DRAFT ──→ SCHEDULED ──→ PUBLISHED ──→ CLOSED
  │          │             │            │
  │          │             │            └── 수동 종료 API
  │          │             └── startDate 도달 (스케줄러)
  │          └── startDate 설정됨
  └── (수정 가능)
```

| 현재 상태 | 가능한 전이 | 조건 |
|-----------|-------------|------|
| `DRAFT` | → `SCHEDULED` | startDate, endDate 필수 |
| `DRAFT` | → `PUBLISHED` | startDate, endDate 필수 |
| `SCHEDULED` | → `PUBLISHED` | startDate 도달 시 자동 (스케줄러) |
| `PUBLISHED` | → `CLOSED` | endDate 도달 시 자동 또는 수동 |

**스케줄러:** 1분 간격으로 상태 전이 체크

### 6.2 Question 수정 제약

| Form 상태 | 질문 CRUD | 순서 변경 |
|-----------|-----------|-----------|
| `DRAFT` | ✅ 가능 | ✅ 가능 |
| 그 외 | ❌ 불가능 | ❌ 불가능 |

### 6.3 Application 제출

- **PUBLISHED 상태에서만** 지원서 제출 가능
- **동일 이메일로 중복 제출 불가** (폼별 1회)
- 제출 시 applicantName, applicantEmail 필수

### 6.4 Evaluation 접근 권한

| Form 상태 | 평가 생성 | 평가 조회 |
|-----------|-----------|-----------|
| `CLOSED` | ✅ 가능 | ✅ 가능 |
| 그 외 | ❌ 불가능 | ❌ 불가능 |

**역할별 권한:**

| 역할 | 권한 |
|------|------|
| `ADMIN` | 모든 지원서 평가 가능 |
| `EVALUATOR` | 할당된 폼의 지원서만 평가 가능 |

### 6.5 EvaluationStatus 전이

```
PENDING ←→ IN_PROGRESS → COMPLETED
              │               │
              │               └── 수정 불가
              └───────────────── (불가)
```

| 상태 | 설명 | 전이 조건 |
|------|------|-----------|
| `PENDING` | 평가 생성 직후 기본값 | 첫 점수 입력 시 → IN_PROGRESS |
| `IN_PROGRESS` | 평가 진행 중 | → PENDING (가능), → COMPLETED |
| `COMPLETED` | 평가 완료 | 수정 불가 (읽기 전용) |

### 6.6 점수 계산

**범위:** 0 ~ 100

**공식:**

```typescript
totalScore = sum(score * weight) / sum(weight)

// 예시:
// Q1: score=80, weight=2  → 160
// Q2: score=90, weight=1  → 90
// Q3: score=70, weight=1  → 70
// totalScore = (160 + 90 + 70) / (2 + 1 + 1) = 320 / 4 = 80
```

---

## 7. 데이터 타입 정의

### 7.1 Enums

```typescript
// 질문 타입
type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'SHORT_TEXT' | 'LONG_TEXT';

// 폼 상태
type FormStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'CLOSED';

// 선발 방식
type SelectionMethod = 'QUANTITATIVE' | 'LOTTERY' | 'FIRST_COME_FIRST_SERVED';

// 평가 상태
type EvaluationStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

// 지원서 상태
type ApplicationStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'EVALUATED';

// 사용자 역할
type UserRole = 'ADMIN' | 'EVALUATOR';

// 활동 타입
type ActivityType = 'PASS' | 'RECV' | 'NOTE' | 'STAT';
```

### 7.2 공통 필드

모든 엔티티는 다음 필드를 포함합니다:

```typescript
interface BaseEntity {
  id: string;           // UUID
  createdAt: string;    // ISO 8601
  updatedAt: string;    // ISO 8601
}
```

---

## 8. MVP 범위

### 8.1 포함 기능

- ✅ 기본 폼 CRUD
- ✅ 4종 질문 타입 (SHORT_TEXT, LONG_TEXT, SINGLE_CHOICE, MULTIPLE_CHOICE)
- ✅ 질문별 점수 범위 및 가중치 설정
- ✅ 정량 평가 (QUANTITATIVE)
- ✅ 평가자 할당/해제
- ✅ 활동 로그 (자동 생성)
- ✅ Public API (지원자용)
- ✅ 이메일 중복 제출 방지

### 8.2 제외 기능 (추후 구현)

- ❌ FILE_UPLOAD 질문 타입
- ❌ 선착순 (FIRST_COME_FIRST_SERVED) 선발 모드
- ❌ 추첨제 (LOTTERY) 선발 모드
- ❌ 실시간 알림 (WebSocket)
- ❌ 이메일 인증
- ❌ 이메일 발송 (알림)

---

## 9. 기술 요구사항

### 9.1 페이지네이션

- **기본 페이지 크기:** 10
- **최대 페이지 크기:** 100
- **방식:** 오프셋 기반

### 9.2 스케줄러

- **폴링 간격:** 1분
- **작업:**
  - SCHEDULED → PUBLISHED (startDate 도달)
  - PUBLISHED → CLOSED (endDate 도달)

### 9.3 보안

- **CORS:** 프론트엔드 도메인만 허용
- **Rate Limiting:**
  - Public API: IP당 100회/분
  - 인증 API: 사용자당 1000회/분
- **감사 로그:** 90일 보관

---

## 10. 참고 자료

- [프론트엔드 코드베이스](./src/)
- [CLAUDE.md (개발 가이드라인)](./CLAUDE.md)
- [API 타입 정의](./src/entities/*/api/)
- [백엔드 리뷰 응답](./BACKEND_REQUIREMENTS_RESPONSE.md)

---

**작성일**: 2026-03-08
**버전**: 1.1.0
**작성자**: Frontend Team
**변경 이력**:
- v1.1.0: 백엔드 리뷰 피드백 반영 (Public API, CRUD API, 평가 점수 범위 등)
- v1.0.0: 초기 작성
