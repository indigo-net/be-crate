# CLAUDE.md

## Project Overview

**CRATE** - 지원서·설문지 양식 제공 및 종합 평가·선발 플랫폼. Google Forms 대체 + 평가/권한/분배 중심.

**Target Users**: 대학 동아리/학회 운영진, 스타트업 채용 담당자, 행사/공모전 운영자

## Tech Stack

- NestJS + TypeScript
- PostgreSQL + Prisma ORM
- Local Dev: Docker (Postgres)
- Auth: Kakao OAuth + JWT (Access + Refresh Token)

## Development Commands

```bash
docker compose up -d          # Start PostgreSQL
npm install                   # Install dependencies
npm run start:dev             # Start dev server

npm run lint                  # ESLint fix
npm run format                # Prettier
npm test                      # Jest unit tests
npm run test:e2e              # E2E tests
npm run build                 # Production build

npx prisma migrate dev --name <migration_name>
npx prisma studio             # DB GUI
```

## Architecture

### Module Structure
```
src/
├── app.module.ts
├── common/           # guards, interceptors, filters, decorators, errors, types
├── auth/             # 인증 (Kakao OAuth, JWT)
├── users/            # 사용자 관리
├── forms/            # 공고/폼 관리
├── questions/        # 질문 관리
└── invitations/      # 평가자 초대
```

### Key Principles
- **Domain-based modules**: Controller / Service (Repository as needed)
- **Server-enforced permissions**: 권한 검증은 서버에서 강제
- **Token-based external access**: 외부 응답은 public link 토큰으로 접근
- **Swagger 필수**: 모든 컨트롤러에 `@ApiTags`, `@ApiBearerAuth`, `@ApiOperation` 적용 (Public API는 `@ApiBearerAuth` 제외)

## API Conventions

### Base URL
```
/api/v1/*
```

### Response Format
```typescript
// Success
{ success: true, data: T, meta?: { page?, limit?, total? } }

// Error
{ success: false, error: { code: string, message: string, details? } }
```

### Error Codes
| Code | HTTP | Description |
|------|------|-------------|
| `UNAUTHORIZED` | 401 | 인증 필요/토큰 만료 |
| `FORBIDDEN` | 403 | 권한 없음 |
| `NOT_FOUND` | 404 | 리소스 없음 |
| `VALIDATION_ERROR` | 400 | 요청 데이터 검증 실패 |
| `BUSINESS_RULE_ERROR` | 422 | 비즈니스 규칙 위반 |

## Business Rules

### Form Status Transitions
```
DRAFT → SCHEDULED → PUBLISHED → CLOSED
```
- DRAFT→SCHEDULED/PUBLISHED: startDate, endDate 필수
- PUBLISHED→CLOSED: endDate 도달 시 자동 또는 수동

### Question Types
- `SHORT_TEXT`, `LONG_TEXT`, `SINGLE_CHOICE`, `MULTIPLE_CHOICE`

### Selection Methods
- `QUANTITATIVE` (점수 기반), `FIRST_COME_FIRST_SERVED`, `LOTTERY`

### Roles
- `ADMIN`: 모든 지원서 평가 가능
- `EVALUATOR`: 할당된 지원서만 평가 가능

## PR Review Policy

PR 생성 전 반드시 아래 리뷰 스킬 중 **최소 1개**를 실행한다. 변경 내용에 따라 적절한 스킬을 선택:

| 스킬 | 관점 | 언제 사용 |
|------|------|-----------|
| `/jeff-pro-dba-review` | DBA (데이터 효율성) | 스키마 변경, 마이그레이션, 쿼리 수정 시 |
| `/jeff-pro-be-review` | BE 시니어 (비즈니스 로직) | 서비스/컨트롤러/모듈 구조 변경 시 |
| `/jeff-pro-cs-review` | CS 관리자 (사용자 경험) | DTO/응답 구조/에러 메시지 변경 시 |

리뷰에서 CRITICAL 이슈가 발견되면 수정 후 PR을 생성한다.
