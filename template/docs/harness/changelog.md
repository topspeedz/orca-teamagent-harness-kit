# 하네스 변경 이력

| 날짜 | 변경 | 대상 | 근거 |
| --- | --- | --- | --- |
| 2026-11-26 | 팀과 팀장을 없애고 지식 단위 에이전트 일곱 개(`product-manager`, `research`, `frontend`, `backend`, `verifier`, `doc-steward`, `harness-engineer`)로 바꿨다. 명단은 `docs/harness/agents.md`, 전문성은 스킬, 모델은 Task 점수로 산정한다 | `.claude/agents/`, `.claude/skills/`, `docs/harness/agents.md`, `docs/harness/model-selection.md`, `docs/harness/templates/` | 키트 0.6.0. Anthropic, When to fold subagents into your main agent loop(2026-10-22) |
| 2026-11-29 | 개발 phase에서 검증 워커를 빼고 QA phase를 QA 워크트리로 옮겼다. 개발 phase는 구현 Task의 자주검증과 코디네이터의 전체 테스트 1회로 끝나고, 실패한 테스트는 고침·기대값 갱신·삭제·격리 가운데 하나로 그 phase 안에서 끝낸다. QA phase는 장부 정리부터 하고 찾기만 한다. 테스트 케이스 장부와 추적표는 QA만 고친다. QA 작업 단위뿐인 계획은 상시 승인으로 돌 수 있다. PR에 버전명을 달지 묻는다 | `coordinator`(본문, `references/qa-front-desk.md`, `references/qa-run.md`), `phase-planning`, `verifier`, `change-review`, `qa-verification`, `docs-management`, `backlog-management`, `orca-launch.mjs`, `verification.md`, 모델 표 | 사용자 결정(개발은 자주검증 수준으로 끝내고 QA는 특정 버전에서 무겁게) |
