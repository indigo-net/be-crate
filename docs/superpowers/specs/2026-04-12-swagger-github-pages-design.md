# Swagger UI GitHub Pages 배포

> GitHub Pages를 통해 dev/main 브랜치별 API 명세를 정적 Swagger UI로 배포한다.

## 배경

- 프론트엔드 등 팀원이 별도 서버 없이 API 명세를 확인할 수 있어야 한다.
- 기존 main의 `generate-docs.yml`은 지속적으로 실패 중이며, dev 브랜치에서 새로 구성한다.

## 구성 요소

### 1. OpenAPI JSON 생성 스크립트

- **파일:** `scripts/generate-swagger.ts`
- NestJS `SwaggerModule`만 초기화하여 OpenAPI JSON을 추출한다.
- DB 연결 없이 모듈 메타데이터만 읽으므로 CI에서 환경변수 설정이 최소화된다.
- **npm script:** `generate:swagger` → `ts-node -r tsconfig-paths/register scripts/generate-swagger.ts`
- **출력:** 프로젝트 루트에 `swagger-spec.json` 생성

### 2. GitHub Actions 워크플로우

- **파일:** `.github/workflows/generate-docs.yml`
- **트리거:** `dev`, `main` 브랜치 push + `workflow_dispatch`
- **동시성 제어:** `concurrency: deploy-pages` (race condition 방지)

#### 워크플로우 스텝

1. Checkout 소스 코드
2. Node.js 20 설정 + `npm ci`
3. `npm run generate:swagger`로 JSON 생성
4. Swagger UI 정적 파일 구성 (swagger-ui-dist + swagger-spec.json + index.html)
5. 브랜치 allowlist 검증 (dev/main만 허용)
6. gh-pages 브랜치 checkout → 해당 브랜치명 디렉토리만 교체 → `git push origin HEAD:gh-pages`

### 3. gh-pages 브랜치 구조

```text
gh-pages/
├── index.html              ← 루트: dev/main 선택 링크
├── dev/
│   ├── index.html
│   ├── swagger-spec.json
│   └── swagger-ui 정적 파일들
└── main/
    ├── index.html
    ├── swagger-spec.json
    └── swagger-ui 정적 파일들
```

### 4. 배포 URL

- dev: `https://indigo-net.github.io/be-crate/dev/`
- main: `https://indigo-net.github.io/be-crate/main/`
- 루트: `https://indigo-net.github.io/be-crate/`

## 주의사항

- 워크플로우는 자기 브랜치 디렉토리만 갱신하고 다른 브랜치 디렉토리는 유지한다.
- GitHub Pages 설정에서 gh-pages 브랜치를 소스로 지정해야 한다 (수동 1회).
- `swagger-spec.json`은 `.gitignore`에 추가하여 소스 브랜치에 커밋되지 않도록 한다.
