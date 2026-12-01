## 2026-11-30 — Scheduled workflow auto-disabled again → weekly API keepalive
- **요청**: GitHub 메일 "Build & Deploy daily redirect workflow has been disabled" (60일 비활성).
- **결과**: 워크플로 재활성(`gh workflow enable`). 10/1 빈 커밋으로 넘긴 뒤 60일 만에 재발 → `deploy.yml` 에 주 1회(월 06:30 UTC) `keepalive` 잡 추가: `actions: write` 토큰으로 enable API 호출 → 커밋 없이 비활성 타이머 초기화.
