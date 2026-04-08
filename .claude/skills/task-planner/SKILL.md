---
name: task-planner
description: Use when user describes an implementation task for be-crate project and wants a structured plan document before coding. Triggers on requests like "plan for implementing X", "create plan for Y feature", or Korean "계획 문서 생성", "구현 계획 만들어줘".
---

# Task Planner

## Overview

be-crate 프로젝트 전용 계획 생성 스킬. 사용자의 작업 설명을 분석하여 구현 가능한 단계로 나눈 계획 문서를 생성.

**Core principle:** 사용자가 직접 구현할 수 있도록 충분한 컨텍스트와 검증 방법을 포함한 계획 문서 생성.

## When to Use

- 사용자가 구현 작업 전 계획 문서를 요청할 때
- 새로운 기능/API 구현 전 체계적인 접근이 필요할 때
- 복잡한 작업을 단계별로 나누고 싶을 때

**When NOT to use:**

- 단순 버그 수정이나 typo 수정
- 이미 구현된 코드 수정
- 문서/README 작성

## Plan Document Structure

계획 문서는 `docs/plans/YYYY-MM-DD-<topic>.md`에 저장:

````markdown
# [작업 제목]

## 기술스택

- 언어: TypeScript
- 프레임워크: NestJS
- DB: PostgreSQL + Prisma

## 구현 단계

### Step 1: [단계명]

- **목표**: 무엇을 달성할지
- **작업 내용**:
  - [ ] 파일 생성/수정 목록
  - [ ] 구현할 함수/클래스
- **핵심 포인트**: 학습 관점에서 중요한 내용

### Step 2: ...

## 검증 방법 (optional)

### Step 1 검증

- 명령어: `npm run test ...`
- 확인 포인트: ...

## 참고 자료 (optional)

- 프로젝트 파일: /Users/jefflee/projects/be-crate/src/...
- 예시 코드:
  ```typescript
  // 관련 예시
  ```
````

````

## Workflow

```dot
digraph plan_workflow {
    rankdir=TB;
    "사용자 작업 설명" [shape=box];
    "프로젝트 컨텍스트 분석" [shape=box];
    "README/기존 코드 패턴 참조" [shape=box];
    "기능 단위로 단계 분할" [shape=box];
    "각 단계별 상세 작업 정의" [shape=box];
    "검증 방법 추가" [shape=box];
    "계획 문서 저장" [shape=box];

    "사용자 작업 설명" -> "프로젝트 컨텍스트 분석";
    "프로젝트 컨텍스트 분석" -> "README/기존 코드 패턴 참조";
    "README/기존 코드 패턴 참조" -> "기능 단위로 단계 분할";
    "기능 단위로 단계 분할" -> "각 단계별 상세 작업 정의";
    "각 단계별 상세 작업 정의" -> "검증 방법 추가";
    "검증 방법 추가" -> "계획 문서 저장";
}
````

## Key Points

### 1. 컨텍스트 자동 참조

- `README.md`에서 기술스택, 아키텍처 확인
- `prisma/schema.prisma`에서 데이터 모델 확인
- 기존 `src/` 코드에서 패턴 학습

### 2. 단계 분할 원칙

- 각 단계는 독립적으로 검증 가능해야 함
- 한 단계 = 하나의 논리적 단위
- 의존성이 있는 작업은 순서대로 배치

### 3. 검증 방법 필수

- API 엔드포인트 → curl/httpie 명령어
- DB 작업 → Prisma Studio 또는 psql
- 테스트 → `npm run test` 명령어

## Quick Reference

| 작업 유형 | 주요 확인 포인트                |
| --------- | ------------------------------- |
| API 구현  | Controller, Service, DTO, Guard |
| DB 스키마 | Prisma schema, migration        |
| 인증/권한 | Guard, Decorator, JWT           |
| 외부 응답 | Public token, rate limit        |

## Common Mistakes

- ❌ 너무 큰 단계 (한 번에太多 변경)
- ❌ 검증 방법 누락 (어떻게 테스트할지 모름)
- ❌ 기존 패턴 무시 (일관성 부족)
- ❌ 의존성 고려 안 함 (순서 오류)

## Example

입력: "회원가입 API 구현하고 싶어"

출력: `docs/plans/2026-03-08-signup-api.md`

````markdown
# 회원가입 API 구현

## 기술스택

- 언어: TypeScript
- 프레임워크: NestJS
- DB: PostgreSQL + Prisma

## 구현 단계

### Step 1: User 모델 확장

- **목표**: 비밀번호 필드 추가 및 스키마 확장
- **작업 내용**:
  - [ ] `prisma/schema.prisma` 수정 (password 필드 추가)
  - [ ] `npx prisma migrate dev --name add_password`
- **핵심 포인트**: 비밀번호는 평문 저장 금지, 해시 필수

### Step 2: Auth 모듈 생성

- **목표**: 인증 관련 로직 분리
- **작업 내용**:
  - [ ] `src/auth/auth.module.ts` 생성
  - [ ] `src/auth/auth.controller.ts` 생성
  - [ ] `src/auth/auth.service.ts` 생성
  - [ ] `src/auth/dto/signup.dto.ts` 생성
- **핵심 포인트**: DTO로 입력 검증, class-validator 활용

### Step 3: 회원가입 로직 구현

- **목표**: 사용자 생성 및 비밀번호 해시
- **작업 내용**:
  - [ ] bcrypt 설치: `npm install bcrypt`
  - [ ] `auth.service.ts`에 signup 메서드 구현
  - [ ] 이메일 중복 체크 로직 추가
- **핵심 포인트**: 중복 이메일은 409 Conflict 반환

## 검증 방법

### Step 1 검증

- 명령어: `npx prisma studio`
- 확인 포인트: User 테이블에 password 컬럼 존재

### Step 2-3 검증

- 명령어:
  ```bash
  curl -X POST http://localhost:3000/auth/signup \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"test123"}'
  ```
````

- 확인 포인트: 201 Created, 비밀번호가 해시되어 저장됨

## 참고 자료

- 프로젝트 구조: `/Users/jefflee/projects/be-crate/README.md`
- Prisma 스키마: `/Users/jefflee/projects/be-crate/prisma/schema.prisma`

```

```
