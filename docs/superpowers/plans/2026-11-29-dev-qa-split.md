# 개발 phase와 QA phase 분리 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 플러그인이 까는 틀에서 개발 phase의 검증 워커를 없애고, 무거운 검증을 계속 유지하는 QA 워크트리의 QA phase로 옮기며, 실패한 테스트와 쓸모없어진 장부 줄이 다음으로 넘어가지 않게 한다.

**Architecture:** 대부분은 `template/` 아래 스킬·에이전트·양식 문서의 문장을 고치는 일이다. 코드는 한 군데다. 기동 스크립트의 승인 단계에 "QA 상시 승인"을 더한다. QA의 절차는 `coordinator` 스킬의 새 참조 파일 두 개에 두어, 개발 코디네이터가 읽는 본문은 짧아지게 한다.

**Tech Stack:** Node.js ESM 스크립트(`node:assert` 자체 검사 `*.check.mjs`), Markdown 스킬 문서, Orca CLI.

**Spec:** `docs/superpowers/specs/2026-11-29-dev-qa-split-design.md` (아래에서 "설계서"). 각 Task를 시작하기 전에 가리킨 절을 읽는다.

## Global Constraints

- 브랜치 `feat/dev-qa-split`에서 일한다. 커밋과 push는 사용자가 승인한 뒤에 한다(각 Task의 커밋 단계는 승인이 있을 때만 실행한다).
- 완료 전에 `node scripts/run-checks.mjs`와 `node scripts/template-lint.mjs`를 둘 다 돌린다. 둘 다 git에 없는 로컬 파일이다.
- `template/`, `examples/` 안에 프로젝트 이름(`Shopify`, `DRLOMILOMI`, `BlockBingo` 등)과 사용자 경로를 쓰지 않는다(`template-lint.mjs`의 `BANNED`, `USER_PATH`). 예시의 백로그 ID는 `BL-0001`, `BL-0002`, `BL-0012`만 쓴다.
- 규칙 문장은 어느 프로젝트에나 맞는 말로 쓴다. 브랜치 이름, 버전 형식, 테스트 러너 이름을 문장에 넣지 않는다("기준 브랜치", "프로젝트의 테스트 러너가 주는 건너뛰기 표시").
- 작업 단위 이름 `끝 검증`, `재검`, `보안·돈이 걸린 변경 리뷰`, `시험 갱신`은 그대로 둔다. 없애는 이름은 `중간 변경 리뷰` 하나다. 새 이름은 `장부 정리`(`verifier`)와 `QA 결함 등록`(`product-manager`) 둘이다.
- 격리 표시는 글자 그대로 `격리: <백로그 ID> <한 줄 이유>`다.
- 요청받지 않은 문장, 절, 스크립트를 고치지 않는다. 옮기는 문장은 뜻을 바꾸지 않는다.
- `README.en.md`는 `README.md`와 같은 내용을 영어로 갖는다. `template-codex/`는 비어 있으므로 손대지 않는다.
- 플러그인 버전은 `.claude-plugin/plugin.json`의 `0.6.4` → `0.7.0`이다.

## Review Focus

1. 상시 승인 기록이 없거나, JSON이 깨졌거나, 원문이 빈 문자열일 때: 오류로 죽지 않고 "사용자 승인 필요"로 거부해야 한다. → Task 2의 검사 2-b.
2. QA 계획에 `frontend`·`backend` Task나 `rounds`의 `fix`가 섞였을 때: 상시 승인을 거부해야 한다. → Task 2의 검사 2-c.
3. 상시 승인으로 뜬 Run에서 편집 범위가 `docs/../src/a.ts`처럼 경로를 돌아 제품 코드를 가리킬 때: 등록을 거부해야 한다. → Task 2의 검사 2-e.
4. 이미 설치된 프로젝트의 모델 표에 `중간 변경 리뷰` 줄이 남아 있고 새 두 줄이 없을 때: 계획 검토와 기동이 깨지지 않아야 한다(표의 `*` 기본 줄로 받는다). → Task 1의 검사 1-c.
5. 진행 중인 phase의 옛 계획(`rounds`에 `verify`, `fix`, `recheck`가 모두 있는 것): 스크립트가 지금처럼 받아야 한다. → Task 3의 검사 3-c.

---

### Task 1: 모델 표의 작업 단위

**Files:**
- Modify: `template/docs/harness/model-selection.md` (배정 표), `template/docs/harness/agents.md`
- Modify: `template/.claude/scripts/model-selection.check.mjs`, `skills/setup/scripts/model-table.mjs`, `skills/setup/scripts/model-table.check.mjs`

**Interfaces:**
- Produces: 배정 표의 줄 `verifier | 장부 정리`(산정), `product-manager | QA 결함 등록`(산정). `verifier | 중간 변경 리뷰` 줄은 없다. Task 2의 QA 단위 목록이 이 이름을 그대로 쓴다.

- [ ] **Step 1: 실패하는 검사를 쓴다.** `model-selection.check.mjs`에 세 가지를 더한다. (1-a) 틀의 표에서 `lookup(rows, 'verifier', '장부 정리')`와 `lookup(rows, 'product-manager', 'QA 결함 등록')`이 `matched: 'exact'`다. (1-b) `lookup(rows, 'verifier', '중간 변경 리뷰')`가 `exact`가 아니다. (1-c) 옛 표 문자열(지금 `model-selection.md`의 표에서 새 두 줄이 없고 `중간 변경 리뷰` 줄이 있는 것)을 `parseTable`에 넣고 `lookup(rows, 'verifier', '장부 정리')`가 줄을 돌려준다(`*` 기본 줄).
- [ ] **Step 2: 돌려서 실패를 확인한다.** Run: `node template/.claude/scripts/model-selection.check.mjs` → 1-a에서 실패.
- [ ] **Step 3: 표를 고친다.** `중간 변경 리뷰` 줄을 지우고 두 줄을 더한다. 메모 칸은 `장부 정리`에 "QA의 첫 Task. 장부와 추적표만 고친다", `QA 결함 등록`에 "인박스 등록과 QA 기록". `끝 검증` 줄의 메모는 "QA phase에서만. 읽기와 실행. 영역마다 Task 하나"로 바꾼다.
- [ ] **Step 4: setup의 모델 표 스크립트를 맞춘다.** `skills/setup/scripts/model-table.mjs`와 `.check.mjs`에서 `중간 변경 리뷰`를 가리키는 곳을 같은 방식으로 고친다(`grep -n "중간 변경 리뷰\|끝 검증" skills/setup/scripts/`로 찾는다). 이미 설치된 프로젝트의 표를 다시 쓸 때 사용자가 고친 줄을 지우지 않는 지금 동작은 그대로 둔다.
- [ ] **Step 5: `agents.md`의 `verifier` 줄을 고친다.** 편집 범위를 "`docs/09-testing/`, `docs/10-traceability/`, `_workspace/qa/`"로, 설명을 "QA phase에서만 배정"으로 바꾼다.
- [ ] **Step 6: 검사를 돌린다.** Run: `node scripts/run-checks.mjs` → `0 failed`.
- [ ] **Step 7: 커밋(승인 시).** `git commit -m "Model table: drop mid review, add ledger cleanup and QA defect intake"`

### Task 2: QA 상시 승인

설계서 6.4절 "QA 워크트리(처음 한 번)"의 상시 승인을 만든다.

**Files:**
- Modify: `template/.claude/scripts/orca-launch-approval.mjs`, `template/.claude/scripts/orca-launch.mjs` (`approve`, `register`)
- Test: `template/.claude/scripts/orca-launch.check.mjs`

**Interfaces:**
- Consumes: Task 1의 작업 단위 이름.
- Produces:
  - 설정 파일 `_workspace/qa/qa-settings.json`: `{ "base": "<기준 브랜치>", "slots": <정수>, "standing": { "response": "<사용자 원문>", "date": "YYYY-MM-DD" } | null }`. Task 5의 QA 창구 문서가 이 경로와 필드 이름을 쓴다.
  - `export const QA_UNITS = { verifier: ['장부 정리', '끝 검증', '재검', '보안·돈이 걸린 변경 리뷰'], 'product-manager': ['QA 결함 등록'], 'harness-engineer': ['회고'] }`
  - `export function standingResponse(record, drawing, settingsText): string` — 조건이 맞으면 `상시 승인(<date>): <response>`를 돌려주고, 아니면 사유를 담아 던진다.
  - 명령: `node .claude/scripts/orca-launch.mjs approve --version v1 --plan <p> --dag <d> --review <해시> --standing _workspace/qa/qa-settings.json` (`--response` 대신 쓴다). 승인 파일에 `"standing": true`가 들어간다.
  - `register`: 승인 파일이 `standing`이면 `--edits`의 모든 경로가 정규화한 뒤 `docs/`나 `_workspace/`로 시작해야 한다. 그 Task의 에이전트가 `harness-engineer`면 `.claude/`로 시작하는 경로와 `AGENTS.md`도 받는다.

- [ ] **Step 1: 실패하는 검사를 쓴다.** `orca-launch.check.mjs`의 기존 방식(메모리 `io`와 `main`)으로 다섯 가지를 더한다.
  - (2-a) `verifier`/`장부 정리`, `verifier`/`끝 검증`, `product-manager`/`QA 결함 등록`, `harness-engineer`/`회고` 노드만 있는 DAG와 `standing`이 채워진 설정으로 `approve --standing`을 돌리면 코드 0이고, 쓰인 승인 파일의 `standing === true`, `response`가 `상시 승인(2026-11-29): `로 시작한다.
  - (2-b) 설정 파일이 없을 때, 내용이 `{`일 때, `standing`이 `null`일 때, `standing.response`가 `"  "`일 때 각각 코드 1이고 메시지에 `사용자 승인 필요`가 있다. 승인 파일은 쓰이지 않는다.
  - (2-c) 같은 DAG에 `frontend`/`구현` 노드를 하나 더하면 코드 1, 메시지에 그 노드 ID가 있다. `rounds: [{ n: 1, fix: ['F1'] }]`가 있어도 코드 1이다.
  - (2-d) `--standing`과 `--response`를 함께 주면 코드 1이다.
  - (2-e) 2-a의 승인으로 만든 Run에서 `register --edits docs/09-testing/test-cases.md,_workspace/qa/x.md`는 통과하고, `--edits src/a.ts`, `--edits docs/../src/a.ts`, `--edits ` (빈 값)은 코드 1이고 메시지에 `상시 승인`이 있다. `harness-engineer` Task의 `--edits .claude/skills/harness-retro/SKILL.md,AGENTS.md`는 통과하고 `--edits .claude/../src/a.ts`는 코드 1이다. `verifier` Task의 `--edits .claude/skills/x/SKILL.md`는 코드 1이다.
- [ ] **Step 2: 돌려서 실패를 확인한다.** Run: `node template/.claude/scripts/orca-launch.check.mjs` → 2-a에서 실패.
- [ ] **Step 3: `orca-launch-approval.mjs`에 `QA_UNITS`와 `standingResponse`를 쓴다.** 검사 순서는 설정 읽기(실패는 모두 `사용자 승인 필요: <이유>`로 던진다) → `record.tasks`의 모든 `(agent, unit)`이 `QA_UNITS`에 있는가 → `drawing.rounds`에 `fix`가 없는가. `approvePlan`은 `o.standing`이 참이면 `content`에 `standing: true`를 넣는다. `digest`는 고치지 않는다(기존 승인 파일의 해시가 바뀌면 안 된다).
- [ ] **Step 4: `orca-launch.mjs`를 잇는다.** `parseArgs`의 옵션에 `standing`을 더한다. `approve`에서 `o.standing`이 있으면 `o.response = standingResponse(record, JSON.parse(io.read(o.dag)), io.optional(o.standing))`로 채운 뒤 지금 경로를 그대로 탄다. `register`에서 `approval.standing`이면 `csv(o.edits)`를 검사한다. 정규화는 `node:path`의 `posix.normalize`를 역슬래시를 바꾼 값에 쓴다.
- [ ] **Step 5: 검사를 돌린다.** Run: `node template/.claude/scripts/orca-launch.check.mjs` → 통과. 이어서 `node scripts/run-checks.mjs` → `0 failed`.
- [ ] **Step 6: 파일 머리의 사용법 주석에 `approve --standing` 한 줄을 더한다.**
- [ ] **Step 7: 커밋(승인 시).** `git commit -m "Launch script: standing approval for QA-only plans"`

### Task 3: 수정만 있는 계획과 검증만 있는 계획

**Files:**
- Test: `template/.claude/scripts/orca-launch.check.mjs`
- Modify (검사가 실패할 때만): `template/.claude/scripts/orca-launch-approval.mjs`, `template/.claude/scripts/defect-ledger.mjs`, `template/.claude/scripts/report-check.mjs`

**Interfaces:**
- Produces: 개발 계획은 `rounds`가 없거나 `[{ n: 1, fix: [...] }]`만 갖고, QA 계획은 `[{ n: 1, verify: [...] }]`만 갖는다는 것을 스크립트가 받는다.

- [ ] **Step 1: 검사를 쓴다.** (3-a) `rounds: [{ n: 1, fix: ['F1'] }, { n: 2, fix: ['F2'] }]`만 있는 DAG가 `review`를 통과한다. (3-b) `rounds: [{ n: 1, verify: ['V1', 'V2'] }]`만 있는 DAG가 통과한다. (3-c) `verify`, `fix`, `recheck`가 모두 있는 지금 형태의 DAG가 그대로 통과한다(검사 파일에 이미 있으면 그 검사를 가리키는 주석만 단다).
- [ ] **Step 2: 돌린다.** Run: `node template/.claude/scripts/orca-launch.check.mjs`. 셋 다 통과하면 코드를 고치지 않고 Step 4로 간다.
- [ ] **Step 3: 실패한 것만 고친다.** `assignments`의 `rounds` 순회와 `defect-ledger.mjs`의 회차 계산(`t.kind === 'fix'`)에서 `verify`나 `recheck`가 있다고 가정한 곳을 찾아 고친다. 3-c가 깨지면 안 된다.
- [ ] **Step 4: 전체 검사.** Run: `node scripts/run-checks.mjs` → `0 failed`.
- [ ] **Step 5: 커밋(승인 시).** `git commit -m "Checks: plans with only fix rounds or only verify rounds"`

### Task 4: 개발 경로

설계서 6.1절, 6.2절, 6.3절. 문장을 고치는 Task다. 검사는 `template-lint`와 아래 grep이다.

**Files:**
- Modify: `template/.claude/skills/coordinator/SKILL.md`, `references/settle.md`, `references/front-desk.md`
- Modify: `template/docs/harness/verification.md`, `template/docs/harness/templates/spec.md`, `brief.md`, `report.md`, `ledger.md`
- Modify: `template/.claude/skills/phase-planning/SKILL.md`, `references/parallel-rules.md`, `references/workflow-patterns.md`, `template/.claude/skills/plan-orchestrate/SKILL.md`
- Modify: `template/.claude/agents/frontend.md`, `backend.md`, `template/.claude/skills/backend-dev/SKILL.md`, `frontend-test/SKILL.md`

**Interfaces:**
- Consumes: 없음.
- Produces: `coordinator/SKILL.md`의 "검증과 수정 루프" 절에서 떼어 낸 검증 배치 문장들(중간 리뷰 줄을 뺀 나머지). Task 5가 이것을 `references/qa-run.md`로 옮긴다. 이 Task에서는 떼어 낸 문장을 `_workspace/_run/2026-11-29-dev-qa-split/moved-verification.md`에 그대로 적어 둔다.

- [ ] **Step 1: 지금 상태를 센다.** Run: `grep -rc "중간 변경 리뷰\|중간 리뷰\|끝 검증\|재검\|끝 QA" template/.claude/skills/coordinator template/.claude/skills/phase-planning template/.claude/skills/plan-orchestrate template/docs/harness | grep -v ":0$"` 출력을 Task 리포트에 적는다.
- [ ] **Step 2: `verification.md`의 실패 분류에 끝을 더한다.** 설계서 6.2절의 표 다섯 줄을 그대로 넣는다(분류, 끝, 누가). 그 아래에 격리 규칙 세 줄을 넣는다: 건너뛰기 표시와 사유 `격리: <백로그 ID> <한 줄 이유>`, 인박스 항목, 격리한 테스트는 실패로 세지 않는다. "알려진 실패", "회차 이전 실패", "기준선"으로 적고 넘기는 끝은 없다는 문장을 넣는다. 검증 순서 문장(지금 3번 "끝 QA는…")은 "개발 phase는 합쳐진 코드에서 전체 테스트를 한 번 돌린다. 수락 기준의 확인은 QA phase가 한다"로 바꾼다.
- [ ] **Step 3: `coordinator/SKILL.md`의 개발 흐름을 고친다.**
  - 단계 표의 "5 실행" 줄을 "기동, 정산, 전체 테스트, 실패 처리"로 바꾼다. 하는 일 표의 "끝 검증 1회"를 "전체 테스트 1회"로 바꾼다. frontmatter `description`의 "끝 검증·회고·커밋과 PR"을 "전체 테스트·회고·커밋과 PR"로 바꾼다.
  - "검증과 수정 루프" 절: 배치 문장들을 떼어 `moved-verification.md`에 적고(중간 리뷰 문장은 옮기지 않고 지운다), 절 제목을 "전체 테스트와 실패 처리"로 바꾼다. 남기는 것은 수정 루프(High만, 최대 2회, 3회째는 `ask --wait`)와 최종 테스트 문단이다. 재검 Task를 띄우는 문장은 지운다(확인은 테스트가 한다). 실패 분류는 `verification.md`를 가리킨다.
  - 최종 테스트 문단에서 `test-ledger.mjs`를 돌리라는 문장과 결과 JSON을 남기라는 문장을 지운다(Task 5에서 QA 쪽에 넣는다).
  - 시험 갱신 Task: 지금 문장(등록 예외, `--deps`)은 두고, 하는 일을 "기대값 갱신, 없어진 요구사항의 테스트 삭제, 격리"로 넓힌다. 처음 격리할 때 창구에 `ask`로 올려 사용자에게 한 번 묻는다.
  - 보안·돈 예외("돈, 인증, 외부 쓰기를 건드리는 묶음만 예외로…중간에 돌린다")를 지우고, 커밋과 PR 단계에 "보안이나 돈이 걸린 변경이 있으면 PR 본문과 최종 보고에 `보안·돈이 걸린 변경 포함, QA 전`이라고 적는다"를 넣는다.
  - 커밋과 PR 단계에 "브리프의 `버전:`이 `없음`이 아니면 PR 제목은 `[<버전명>] <요약>`이고 본문에 `버전: <버전명>` 줄을 둔다. `없음`이면 넣지 않는다"를 넣는다.
  - "요청 규모별 경로" 표에 줄을 더한다: `| QA 요청 | QA 워크트리의 창구가 [references/qa-front-desk.md](references/qa-front-desk.md)를 따른다. 개발 폴더의 창구는 QA를 시작하지 않는다. |`
- [ ] **Step 4: `front-desk.md`를 고친다.** 2절 브리프에 "설문에서 '이번 PR에 버전명을 달까요?'를 추천값과 함께 묻는다. 답을 브리프의 `버전:` 줄에 적고, 달지 않으면 `없음`이다"를 넣는다. 5절 최종 보고에 "격리한 테스트(있으면 테스트 이름과 백로그 ID)"와 "지난 QA의 기준 커밋과 버전명(QA 기록에서 읽는다. 기록이 없으면 `QA 기록 없음`)"을 넣는다. QA를 띄울지 묻는 문장은 넣지 않는다.
- [ ] **Step 5: `settle.md`와 양식을 맞춘다.** `settle.md`에서 끝 검증·재검을 가리키는 두 곳을 새 흐름으로 고친다. `brief.md`에 `버전:` 줄을 더한다. `spec.md`에서 중간 변경 리뷰를 가리키는 문장(38번째 줄 근처)을 빼고, 구현 Task 규칙에 "요구사항을 없애거나 바꾸는 Task는 그 요구사항만 확인하던 테스트를 같은 Task에서 지우거나 고쳐 쓰고, 이것을 `완료 기준`에 적는다"를 넣는다. 시험 갱신 문단(47번째 줄 근처)에 삭제와 격리를 더한다. `report.md`와 `ledger.md`의 "재검"·"최종 테스트"를 가리키는 설명 줄은 QA에서도 쓰므로 뜻이 맞는지만 확인하고, 개발 phase에 재검이 없다는 점과 어긋나는 문장만 고친다.
- [ ] **Step 6: 계획 스킬을 고친다.** `phase-planning/SKILL.md`에서 "검증 워커 ÷ 구현 워커" 줄(57번째 줄 근처)과 0.5 규칙(68번째 줄 근처)을 지운다. "리뷰·QA·수정도…같은 BL에 연결" 문장에서 리뷰·QA를 뺀다. `parallel-rules.md`의 여덟 곳과 `workflow-patterns.md`의 한 곳에서 개발 계획에 검증 Task를 두는 규칙을 지운다(QA 계획의 규칙은 Task 5가 더한다). `plan-orchestrate/SKILL.md`의 "실행·정산·검증·수정 루프는 `coordinator`가 정본이다"를 "실행·정산·전체 테스트·수정 루프"로 고친다.
- [ ] **Step 7: 만드는 쪽을 고친다.** `frontend.md`, `backend.md`, `backend-dev`, `frontend-test`에서 시험 갱신을 설명하는 곳에 삭제와 격리를 더하고, 끝 검증·`verifier`에게 넘긴다는 문장을 "QA phase가 확인한다"로 바꾼다.
- [ ] **Step 8: 확인한다.**
  - Run: `grep -rn "중간 변경 리뷰\|중간 리뷰" template/` → 출력 없음.
  - Run: `grep -rn "검증 워커 ÷" template/` → 출력 없음.
  - Run: `grep -n "test-ledger" template/.claude/skills/coordinator/SKILL.md` → 출력 없음.
  - Run: `grep -c "격리:" template/docs/harness/verification.md` → 1 이상.
  - Run: `node scripts/template-lint.mjs` → 지적 0. `node scripts/run-checks.mjs` → `0 failed`.
- [ ] **Step 9: 커밋(승인 시).** `git commit -m "Dev phase: self-check, one full test, quarantine instead of carried failures"`

### Task 5: QA 경로

설계서 6.4절, 6.5절, 6.6절.

**Files:**
- Create: `template/.claude/skills/coordinator/references/qa-front-desk.md`, `template/.claude/skills/coordinator/references/qa-run.md`
- Create: `template/.claude/skills/docs-management/references/forms/qa-log.md`
- Modify: `template/.claude/agents/verifier.md`, `template/.claude/skills/change-review/SKILL.md`, `template/.claude/skills/qa-verification/SKILL.md`
- Modify: `template/.claude/skills/docs-management/SKILL.md`, `references/sync.md`, `references/audit.md`, `references/forms/test-cases.md`, `references/forms/rtm.md`
- Modify: `template/.claude/agents/product-manager.md`, `template/.claude/skills/backlog-management/SKILL.md`, `template/.claude/skills/product-review/SKILL.md`
- Modify: `template/.claude/skills/phase-planning/SKILL.md` (QA 계획 절), `template/.claude/scripts/phase-documents.mjs`와 `.check.mjs`(필요할 때만)

**Interfaces:**
- Consumes: Task 2의 `_workspace/qa/qa-settings.json`과 `approve --standing`. Task 1의 작업 단위 이름. Task 4의 `moved-verification.md`.
- Produces: QA 기록의 정본 위치 `docs/09-testing/qa-log.md`와 표 머리 `| 날짜 | 버전명 | 기준 커밋 | 범위 시작 커밋 | 판정 | High | 격리 | QA phase |`. Task 4의 창구 최종 보고와 Task 6의 안내 문서가 이 경로를 쓴다.

- [ ] **Step 1: `qa-front-desk.md`를 쓴다.** 머리말은 `front-desk.md`와 같은 꼴("읽는 시점: QA 워크트리의 세션이 QA 요청을 받았을 때. 이 파일만 읽는다"). 절은 넷이다.
  1. **처음 한 번.** QA 워크트리를 기준 커밋에서 브랜치 없이 만든다, `AGENTS.md`의 설치 명령으로 의존성을 깐다, git이 추적하지 않는 실행용 파일은 사용자에게 묻고 복사한다, `coordinator-settings.mjs generate`를 돌린다, `_workspace/qa/qa-settings.json`에 기준 브랜치와 슬롯 수를 적는다, 사용자가 상시 승인을 말하면 그 원문과 날짜를 `standing`에 적는다(말하지 않았으면 `null`로 둔다).
  2. **시작.** 기준 브랜치를 받아 와 끝 커밋을 브랜치 없이 연다 → 의존성 목록이 바뀌었으면 다시 깐다 → 범위의 시작을 `docs/09-testing/qa-log.md`와 `_workspace/qa/`의 지난 QA 기록 가운데 더 늦은 것에서 읽는다(없으면 사용자에게 묻는다) → 바뀐 것이 없거나 앞선 QA의 Run이 살아 있으면 시작하지 않고 보고한다 → `product-manager`에게 QA 백로그 항목과 QA 계획을 맡긴다 → `standing`이 있으면 `approve --standing`, 없으면 지금처럼 사용자 승인 → `orca-launch.mjs coordinator`. 설정값이 있으면 사용자에게 되묻지 않는다.
  3. **사람이 없을 때.** 설계서 6.4절의 문장 그대로다. 질문이 걸린 검사만 `미실행(사유)`로 남기고 최종 보고에 모은다.
  4. **끝.** 최종 보고의 항목(판정, High 수, 격리 수, 미실행과 사유, 모아 둔 질문), QA 결과 PR(문서 커밋과, 회고가 하네스 파일을 고쳤으면 그 커밋을 따로. 제품·테스트 코드는 없다. 커밋까지 해 두고 push와 PR은 사용자 승인 뒤), 예약 도구가 이 세션에 "QA 돌려"를 보내는 예시 한 줄.
- [ ] **Step 2: `qa-run.md`를 쓴다.** QA 코디네이터가 읽는다. 내용은 (a) 설계서 6.4절의 Task 표 여섯 줄과 순서(회고는 `coordinator/SKILL.md`의 지금 회고 단계를 그대로 가리킨다), (b) `moved-verification.md`의 배치 문장을 뜻을 바꾸지 않고 옮긴 것, (c) 4번 전체 테스트(같은 커밋·환경·명령의 결과는 재사용, 결과 JSON, `test-ledger.mjs` 호출 — Task 4에서 지운 문장을 여기로), (d) 수정 Task와 재검 Task를 띄우지 않는다는 것, (e) 판정 기준, (f) 범위를 결함 ID에 좁힌 재검 요청. `coordinator/SKILL.md`에는 "QA phase면 [references/qa-run.md]를 읽는다" 한 줄만 둔다.
- [ ] **Step 3: `verifier.md`를 고친다.** 배정자를 "QA 코디네이터"로, 편집 범위를 "`docs/09-testing/`, `docs/10-traceability/`, `_workspace/qa/`"로 바꾼다(테스트 파일은 고치지 않는다. 재현하는 실패 테스트는 지금처럼 리포트 폴더에 낸다). "작업 단위와 스킬" 표에서 `중간 변경 리뷰` 줄을 지우고 `장부 정리 | docs-management | 지운 줄의 ID, 더한 줄, 인박스 후보, 격리 목록` 줄을 더한다. `change-review`를 쓸 때의 "중간 변경 리뷰면 끝 검증의 입력으로 남긴다"를 지운다. 읽는 입력에서 "브리프 경로, 구현 리포트 경로"를 빼고 "범위의 git 기록과 변경 내용, 범위에서 끝난 백로그 항목"을 넣는다. description의 "중간 변경 리뷰"를 "장부 정리"로 바꾼다.
- [ ] **Step 4: `change-review`를 고친다.** "언제 돌리는가" 절을 "QA phase의 영역 검증에서 돈다"로 줄인다. 절차 1의 "구현 리포트"를 빼고 범위의 git 기록으로 잡게 한다. 절차 4 "주장 확인"에서 구현 리포트의 ✅를 다시 돌리는 문장과 단위 테스트를 지우고 "합쳐진 코드의 문법·타입·린트 검사를 한 번 돌린다. 횡단 Task가 있으면 횡단 Task만 한다. 단위 테스트는 QA 코디네이터의 전체 테스트가 한 번 돌린다"로 바꾼다. description의 "묶음이 끝난 뒤의 중간 검증"을 지운다.
- [ ] **Step 5: `qa-verification`을 고친다.** 절차에 "손으로 하는 케이스: 장부 정리 뒤에 남은, 맡은 영역의 손 케이스를 모두 돌리고 `통과`, `실패`, `미실행(사유)` 가운데 하나를 QA phase 이름과 함께 장부에 적는다"를 넣는다. 재검 절의 "수정 루프는 최대 2회다…" 문단을 "QA phase는 수정 Task를 띄우지 않는다. 재검은 다음 QA나 결함 ID로 좁힌 요청에서 돈다"로 바꾼다. 편집 범위 절에서 "테스트 파일만 고칠 수 있다"를 "테스트 파일을 고치지 않는다"로 바꾼다.
- [ ] **Step 6: 장부 규칙을 쓴다.** `docs-management/SKILL.md`에 설계서 6.5절의 세 가지를 넣는다: QA만 고친다(개발 phase의 문서 동기화는 영향받은 줄을 `반영 대기`로 적는다), 장부 정리의 확인 표 여섯 줄, 남은 줄은 모두 이번 QA의 결과를 갖는다. `forms/test-cases.md`의 "채우는 법"에서 "끝 검증 리포트와 최종 테스트에서 가져온다"를 "QA phase에서만 채운다"로, 소유 설명을 맞추고, "줄에 `폐기`라고 적어 남기지 않는다. 없어진 줄은 지우고 그 ID를 QA 리포트에 적는다"를 넣는다. `forms/rtm.md`에 "`검증됨`은 QA phase의 전체 테스트가 통과시킨 것"을 넣는다. `sync.md`와 `audit.md`에서 끝 검증을 가리키는 곳을 고친다. `audit.md` 4번의 처리 "올린다"는 그대로 둔다.
- [ ] **Step 7: `forms/qa-log.md`를 쓴다.** 다른 양식 파일과 같은 꼴이다. 정본 위치 `docs/09-testing/qa-log.md`, 소유 `product-manager`(작업 단위 `QA 결함 등록`), 표 머리는 위 Interfaces의 것, QA 한 번에 한 줄, 줄을 고치거나 지우지 않는다.
- [ ] **Step 8: 기획 쪽을 고친다.** `backlog-management`에 (a) QA마다 "QA <범위>" 항목 하나, (b) QA 결함의 인박스 줄 형식(기존 "요약 + phase 이름 + 결함 ID"를 쓰고 High는 등급을 적는다), (c) "지울 테스트"와 격리 항목의 인박스 줄, (d) QA 결함이 항목이 되면 `완료 기준`의 첫 줄이 최신 코드에서의 재현 테스트이고 재현되지 않으면 사유와 확인한 커밋을 적어 닫는다는 것을 넣는다. `product-manager.md`의 작업 단위 표에 `QA 결함 등록`을 더한다. `product-review`에서 QA·끝 검증을 가리키는 네 곳을 새 흐름에 맞춘다. `phase-planning/SKILL.md`에 "QA 계획" 절을 더한다: Task 여섯 가지, `rounds`는 `verify`만, 편집 범위는 `docs/`와 `_workspace/`뿐이고 회고만 `.claude/`와 `AGENTS.md`를 더 갖는다.
- [ ] **Step 9: `phase-documents.mjs`를 확인한다.** Run: `grep -n "09-testing\|10-traceability\|test-cases\|rtm" template/.claude/scripts/phase-documents.mjs`. 개발 phase에서 이 두 문서가 바뀌었기를 요구하는 검사가 있으면 `반영 대기`를 받도록 고치고 `.check.mjs`에 그 경우를 더한다. 없으면 손대지 않는다.
- [ ] **Step 10: 확인한다.**
  - Run: `grep -rn "구현 리포트가 ✅" template/` → 출력 없음.
  - Run: `grep -rln "qa-settings.json" template/` → `qa-front-desk.md`와 스크립트 두 개.
  - Run: `grep -c "" template/.claude/skills/coordinator/SKILL.md` → Task 4 이전(211줄)보다 적다.
  - Run: `node scripts/template-lint.mjs` → 지적 0. `node scripts/run-checks.mjs` → `0 failed`.
- [ ] **Step 11: 커밋(승인 시).** `git commit -m "QA phase: persistent worktree desk, ledger cleanup first, find-only verification"`

### Task 6: 그림, 회고, 안내, 버전

**Files:**
- Modify: `template/.claude/skills/dag-swimlane/`(SKILL.md, `assets/reference.html`, `examples/reference.json`, `scripts/node-details.js`, `scripts/render.mjs`), `template/.claude/skills/waterfall-timeline/SKILL.md`, `template/.claude/skills/harness-retro/SKILL.md`
- Modify: `template/.claude/hooks/worker-intake-context.mjs`, `template/.claude/scripts/report-check.mjs`와 `.check.mjs`
- Modify: `template/AGENTS.md`, `README.md`, `README.en.md`, `examples/dev-team/`, `skills/agent-author/SKILL.md`, `skills/agent-toggle/check.mjs`, `skills/setup/SKILL.md`
- Modify: `template/docs/harness/changelog.md`, `.claude-plugin/plugin.json`

**Interfaces:**
- Consumes: Task 4, 5가 정한 흐름과 `docs/09-testing/qa-log.md`.

- [ ] **Step 1: 남은 곳을 찾는다.** Run: `grep -rn "중간 변경 리뷰\|중간 리뷰\|끝 검증\|끝 QA\|재검" template skills examples README.md README.en.md | grep -v "coordinator/references/qa-\|qa-verification\|change-review\|agents/verifier.md\|docs-management"`. 줄마다 "개발 흐름을 말하는가, QA 흐름을 말하는가"를 정해 고친다. 개발 흐름이면 새 흐름으로, QA 흐름이면 그대로 둔다.
- [ ] **Step 2: 그림 스킬.** `dag-swimlane`의 예시 JSON과 참조 HTML을 개발 계획(구현 → 전체 테스트 → 조건부 수정 → PR) 모양으로 바꾸고, `render.mjs`와 `node-details.js`가 단계 이름을 글자로 갖고 있으면 맞춘다. `scripts/`에 `.check.mjs`가 있으면 그 기대값을 먼저 고쳐 실패를 본 뒤 코드를 고친다. `waterfall-timeline`의 설명에서 끝 검증 한 곳을 고친다.
- [ ] **Step 3: 회고.** `harness-retro/SKILL.md`의 측정 항목에 "전체 테스트 실행 횟수(개발 phase는 1이 기준)"와 "격리한 테스트 수"를 더하고, 재검 회차를 재는 항목은 QA phase에서만 잰다고 적는다. QA phase의 회고가 재는 것(QA에 든 시간, 미실행 수와 사유, 장부에서 지운 줄 수, 격리 수)을 한 문단으로 더한다. 고치는 규칙(근거가 있는 하네스 파일만 최소로)은 그대로다.
- [ ] **Step 4: 훅과 리포트 검사.** `worker-intake-context.mjs`의 한 곳과 `report-check.mjs`의 재검 상한 설명을 확인한다. `report-check.mjs`의 동작(재검 회차 상한 2)은 바꾸지 않는다. 주석과 메시지만 흐름에 맞춘다.
- [ ] **Step 5: 안내 문서.** `template/AGENTS.md`의 규모별 경로 표에 QA 요청 줄을 더하고 구조 그림의 `verifier` 설명을 "QA phase의 코드 리뷰 · QA"로 바꾼다. `README.md`의 53~54, 83, 98, 136~139번째 줄 근처를 새 흐름으로 고치고, "QA phase" 소절을 더한다(QA 워크트리 준비, "QA 돌려", 상시 승인, QA 기록의 위치). `README.en.md`에 같은 내용을 영어로 넣는다. `skills/setup/SKILL.md`에는 절차를 더하지 않고, 세션 이름 예시가 `verifier`를 쓰는 한 줄만 QA phase의 예시임을 밝힌다. `skills/agent-author/SKILL.md`와 `skills/agent-toggle/check.mjs`의 해당 줄을 맞춘다.
- [ ] **Step 6: 변경 이력과 버전.** `template/docs/harness/changelog.md`에 한 줄을 더한다(날짜 2026-11-29, 개발 phase에서 검증 워커를 빼고 QA phase를 QA 워크트리로 옮겼다, 실패의 다섯 가지 끝과 격리, 장부는 QA만 고친다). `.claude-plugin/plugin.json`의 `version`을 `0.7.0`으로 바꾼다.
- [ ] **Step 7: 확인한다.**
  - Run: `grep -rn "중간 변경 리뷰\|중간 리뷰" template skills examples README.md README.en.md` → 출력 없음.
  - Run: `grep -n '"version"' .claude-plugin/plugin.json` → `0.7.0`.
  - Run: `node scripts/template-lint.mjs` → 지적 0. `node scripts/run-checks.mjs` → `0 failed`.
- [ ] **Step 8: 커밋(승인 시).** `git commit -m "Docs, diagrams and retro for the dev/QA split; release 0.7.0"`

### Task 7: 연습 저장소에서 끝까지 돌려 보기

설계서 7절의 2~7번. Orca와 연습 저장소가 필요하고, 연습 저장소에 PR을 만든다. **사용자가 시작을 승인한 뒤에 한다.** 기록은 `_workspace/_run/2026-11-29-dev-qa-split/e2e.md`에 남긴다.

**Files:**
- Create: `_workspace/_run/2026-11-29-dev-qa-split/e2e.md`

- [ ] **Step 1: 연습 저장소에 0.7.0을 깐다.** setup을 다시 돌린다. 진행 중인 phase가 없는지 먼저 확인한다.
- [ ] **Step 2: 개발 phase 한 번.** 새 phase 이름으로 띄운다. 기대: `verifier` 워커 0, 전체 테스트 실행 1회, 버전명을 단 PR 제목이 `[<버전명>] …`, 최종 보고에 지난 QA 줄. 버전명을 달지 않는 phase도 한 번 돌려 제목에 대괄호가 없는지 본다.
- [ ] **Step 3: 실패 세 가지.** 한 phase에 일부러 넣는다: 이번 변경이 깨는 테스트, 기대값이 낡은 테스트, 이번 변경과 무관하게 실패하는 테스트. 기대: 각각 수정 Task, 시험 갱신(기대값 고침), 격리(사용자에게 한 번 물음, 건너뛰기 표시에 `격리:`, 인박스 줄)로 끝난다. 다음 phase의 전체 테스트에서 실패 0건.
- [ ] **Step 4: QA 워크트리와 QA 두 번.** `qa-front-desk.md`의 "처음 한 번"대로 만든다. 장부에 네 줄을 미리 넣는다(파일이 없는 줄, 없어진 요구사항을 가리키는 줄, 추적이 빈 줄, 화면이 없어진 손 케이스). 기대: 워커가 QA 워크트리에서 돈다, `git status`에 제품·테스트 코드 변경이 없다, 네 줄이 지워지거나 인박스에 올랐다, 남은 줄이 모두 이번 QA 이름의 결과를 갖는다, QA 결과의 문서 커밋에 `docs/`만 있고, 회고가 고친 것이 있으면 별도 커밋에 `.claude/`와 `AGENTS.md`만 있다. 두 번째 QA가 되묻지 않고 시작하고 범위가 첫 QA의 기준 커밋에서 시작한다.
- [ ] **Step 5: 상시 승인.** `standing`을 적고 사용자 입력 없이 시작한다. 기대: 검증이 끝까지 돌고 push와 PR 앞에서 멈춘다. `standing`을 `null`로 바꾸면 승인을 요구한다.
- [ ] **Step 6: 동시에 돌리기.** 개발 phase와 QA를 같이 띄운다. 서로 막는 곳(포트, 슬롯, 혼자 써야 하는 자원)을 본 대로 적는다.
- [ ] **Step 7: 결과를 정리한다.** `e2e.md`에 단계마다 기대와 실제를 적는다. 어긋난 곳은 고칠 파일과 함께 사용자에게 보고하고, 고친 뒤 그 단계만 다시 돌린다.
