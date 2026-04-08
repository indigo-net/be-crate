# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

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
# Start PostgreSQL
docker compose up -d

# Install dependencies
npm install

# Prisma migrations
npx prisma migrate dev --name <migration_name>
npx prisma studio          # GUI for database

# Start dev server
npm run start:dev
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
├── permissions/      # 권한 관리
├── public-links/     # 외부 응답용 토큰
└── responses/        # 지원서 응답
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

## Implementation Planning

Use `/task-planner` skill to generate structured implementation plans before coding:

```
/task-planner 회원가입 API 구현하고 싶어
```

Plans are saved to `docs/plans/YYYY-MM-DD-<topic>.md`.
