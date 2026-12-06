## 2026-12-04 — Daily redirect → Code 75 (LeetCode 75 practice site) + admin editor
- **요청**: leetcode.thedailyutils.com 을 오늘의 문제 리다이렉트 대신 LeetCode 75 를 브라우저에서 푸는 공개 사이트로. 문제를 직접 고칠 관리자 편집 기능도.
- **결과**: daily 빌드·cron·keepalive 삭제. Astro 7 + React + CodeMirror 6 + Pyodide(v314.0.8, Web Worker, 시간 초과 시 worker 종료). 75문제 카탈로그, 1단계 10문제(Array/String 9 + Move Zeroes) — 설명·테스트는 자체 작성, 문제당 20~22개 테스트(공개 3), `gen-tests.py --check` 10/10. 진도·코드 localStorage. `/admin/`: GitHub fine-grained 토큰으로 문제 파일 로드·편집·Fill/Check(브라우저 Pyodide)·한 커밋 저장. CI 가 배포 전 check. Playwright 로 Run/Submit/오답/무한루프/새로고침/진도/모바일(375px) 확인, reference 미노출 확인.

## 2026-12-05 — 로그인·진도 동기화 서버 배포 (code75-api)
- **요청**: Code 75 로그인 서버 배포.
- **결과**: D1 `code75`(f0599345-…) 생성·스키마 적용, Worker `code75-api` 를 `leetcode-api.thedailyutils.com` 에 배포. GitHub OAuth App `Code 75`(id 4087454, client `Ov23liH78OJxYBAVWUBk`, callback `/auth/callback`), Secret 은 Worker secret 으로만 저장. `/` 는 OAuth 설정 전 503 → 이제 200, 사이트에 Sign in 노출. 실제 GitHub 로그인(daiyongg-kim) → 세션 1, 에디터 입력이 D1 progress 에 저장되는 것 확인.

## 2026-12-04 — leetcode.thedailyutils.com 전환 완료
- **요청**: leetcode.thedailyutils.com 을 LeetCode 75 풀이 사이트로.
- **결과**: Cloudflare Redirect Rule `leetcode → leetcode.daiyongkim.com` 삭제, DNS `leetcode` 를 CNAME `daiyongg-kim.github.io`(DNS only)로 변경, Pages 인증서 발급(만료 2027-03-04)·HTTPS 강제. https://leetcode.thedailyutils.com/ 200 확인.

## 2026-12-04 — leetcode-daily 에서 분리: 새 repo code75
- **요청**: leetcode.daiyongkim.com 은 오늘의 릿코드 그대로, leetcode.thedailyutils.com 을 LeetCode 75 풀이 사이트로.
- **결과**: leetcode-daily 의 Code 75 이력을 그대로 가져와 `daiyongg-kim/code75` 로 분리. CNAME·canonical·sitemap → leetcode.thedailyutils.com, 관리자 편집 대상 repo → code75. leetcode-daily 는 오늘의 문제 리다이렉트로 복원.

## 2026-12-04 — GitHub 로그인 + 진도 동기화 (Cloudflare Worker + D1)
- **요청**: 내 진도를 맥북·맥미니·아이폰 어디서든 이어서 보기 — 로그인 + 진도 저장 서버.
- **결과**: `worker/`(code75-api, `leetcode-api.thedailyutils.com`, D1 `code75`) — GitHub OAuth(공개 프로필만), 세션 토큰은 해시만 저장, `/sync`(solved 합집합·코드 최신 우선)·`PUT /progress/:slug`. 사이트: 헤더 Sign in/아바타, `src/lib/sync.ts`, progress.ts 에 타임스탬프·리셋 기록, 개인정보 페이지 갱신. 로컬(wrangler dev + Playwright)에서 두 기기 동기화·로그아웃·비로그인 확인, 기존 e2e 회귀 통과. **배포 대기**: wrangler login, GitHub OAuth App, D1 생성. 도메인: 사용자 결정으로 `leetcode.daiyongkim.com` 을 본 주소로 유지, `leetcode.thedailyutils.com` 은 Cloudflare Redirect Rule 그대로(canonical·sitemap 을 daiyongkim 으로 변경).

## 2026-11-30 — Scheduled workflow auto-disabled again → weekly API keepalive
- **요청**: GitHub 메일 "Build & Deploy daily redirect workflow has been disabled" (60일 비활성).
- **결과**: 워크플로 재활성(`gh workflow enable`). 10/1 빈 커밋으로 넘긴 뒤 60일 만에 재발 → `deploy.yml` 에 주 1회(월 06:30 UTC) `keepalive` 잡 추가: `actions: write` 토큰으로 enable API 호출 → 커밋 없이 비활성 타이머 초기화.
