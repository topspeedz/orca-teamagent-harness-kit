---
name: setup
description: 이 프로젝트에 하네스를 세운다. "하네스 키트 세팅", "orca-teamagent 깔아줘", "이 저장소에 Orca 하네스 세팅", "CLAUDE.md 구조 잡아줘", "문서 라우팅 설계", "승인 게이트 설계", 새 저장소·모듈 부트스트랩, 세팅을 다시 돌려 빠진 것 채우기에 사용. Orca 멀티 에이전트 틀(공통 지침, 지식 단위 에이전트 일곱 개와 그 스킬, 훅 5개, 기동·검사 스크립트, 설정, 문서 기본 구조)을 깔고 검증하고, 기반(항상 로드되는 지침, 실제로 돌려 본 검증 명령, 금지·승인 게이트, 문서 라우팅, 토큰 기준선)을 설계한다. Orca를 쓰지 않으면 기반만 설계한다. 프로젝트의 지난 작업을 보고 에이전트에 더할 스킬과 새 에이전트를 추천해 사용자가 고른 대로 만들고, 틀만 있는 스킬의 본문을 채우고, 0.5.1 프로젝트의 옛 역할을 새 구조로 옮긴다.
---

# 하네스 세팅

프로젝트 루트에서 실행한다. 아래 경로는 플러그인 안의 것이다.

- 스크립트: `${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/setup.mjs`
- 틀: `${CLAUDE_PLUGIN_ROOT}/template` (Codex를 고르면 `${CLAUDE_PLUGIN_ROOT}/template-codex`도, 자동 PR 리뷰나 Dependabot을 고르면 `${CLAUDE_PLUGIN_ROOT}/template-github`의 그 파일도)
- 세션 분석: `${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/session-digest.mjs`
- 모델 표: `${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/model-table.mjs`
- 기반 설계 절차: [references/foundation.md](references/foundation.md)

## 0. 범위 판정

Orca DAG로 워커를 굴리는지 먼저 정한다. 요청에서 알 수 없으면 묻는다.

| 상황 | 하는 일 |
| --- | --- |
| Orca로 굴린다 | 1~9단계 전부 |
| Orca를 쓰지 않는다 | 1단계 점검 → 6단계 기반 설계 → 9단계 보고. 2~5단계(Orca 틀)와 7~8단계는 하지 않는다 |
| 하네스가 있는 저장소의 새 모듈 | 6단계의 범위 모드만 |
| 빈 저장소(코드와 명령이 없다) | Orca로 굴리면 1~5단계 뒤 6단계의 빈 저장소 처리, 아니면 6단계의 빈 저장소 처리만 |
| 이미 깔린 하네스가 오작동한다 | 이 스킬의 범위가 아니다. 알리고 멈춘다 |

다시 실행해도 된다. 같은 내용의 파일은 건너뛰고 빠진 것만 채운 뒤 검증을 다시 돌린다. 세팅이 깐 뒤 사용자가 고친 파일은 건너뛴다(깔 때 `.claude/harness-install.json`에 남긴 해시와 다르면 `skipped`에 사유 `사용자가 고침`으로 나온다). 그런 파일은 그 경로가 `--approve`에 있을 때만 키트의 내용으로 덮어쓰고, 그중 기록 뒤에 키트의 내용도 바뀐 파일은 출력의 `edited`에 적힌다. 충돌로 올리지 않으므로 종료 코드는 바뀌지 않는다. 그 기록에 없는 파일이 틀과 다르면 충돌로 올릴 뿐 승인 없이 덮어쓰지 않는다. 기록에 있고 프로젝트가 고치지 않은 파일도 키트의 내용이 바뀌었으면 승인할 충돌로 올라온다. 그래서 키트를 올리면 바뀐 키트 파일이 모두 충돌 목록에 나오고(0.5.1에서 0.6.0이면 65개 안팎), 한 번의 `--approve`로 승인한다.

하지 않는 것:

- 사용자가 고르지 않은 에이전트를 만들지 않는다. 프로젝트가 쓴 역할 정의를 승인 없이 바꾸지 않는다. 0.5.1 프로젝트의 옛 역할은 사용자가 고른 대로만 agent-author가 합친다.
- 프로젝트에 없는 검증 명령을 지어내지 않는다.
- 빠진 전제(Orca, Node, superpowers 등)를 대신 설치하지 않는다.

## 1. 점검

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/setup.mjs" inspect --target .
```

출력 JSON을 사용자에게 표로 보여 준다.

| 칸 | 거짓이거나 비었을 때 |
| --- | --- |
| `git` | git 저장소가 아니다. 알리고 계속할지 묻는다 |
| `orca` | Orca CLI가 없다. 코디네이터와 워커를 띄울 수 없다고 알린다 |
| `superpowers` | 계획 도구(`brainstorming`, `writing-plans`)가 없다고 알린다 |
| `globalDiagramSkills` | 참인 그림 스킬은 전역 사본을 쓰고 프로젝트에 깔지 않는다 |
| `codex` | Codex를 함께 쓸 수 없다. 2단계의 Codex 질문에 이 사실을 붙인다 |
| `githubRemote` | origin이 GitHub 저장소가 아니다. 2단계의 자동 PR 리뷰·Dependabot 질문에 "GitHub 원격이 없어 파일만 깔리고, 원격을 붙이기 전에는 돌지 않는다"를 붙인다 |
| `existing` | 이미 있는 지침·설정 파일. 3단계에서 충돌로 올라올 수 있다고 알린다 |

`migration`이 비어 있지 않으면 옛 명단(`docs/harness/team-org.md`)을 쓰던 0.5.1 프로젝트다. 3단계 깔기가 물러난 파일을 지우고 7단계가 옛 역할을 옮기므로, 작업 트리를 먼저 커밋해 달라고 하고 답을 기다린다. 되돌릴 때는 그 커밋으로 돌아간다. `migration`은 옮기기의 마지막 단계가 `docs/harness/team-org.md`를 지울 때까지 남으므로 7단계에서 `inspect`를 다시 돌려도 같은 값을 받는다.

`existing`에 `package.json`이나 `Makefile`이 있으면 읽어서 프로젝트의 검증 명령(테스트, 린트, 빌드)을 찾아 보고에 적는다. 없으면 없다고 적는다.

## 2. 질문 (일곱 개, 세 번에 나눠)

**첫 번째 (질문 도구로 네 개).**

1. Codex를 함께 쓰는가 (예 / 아니오).
2. 사람 승인이 필요한 행위는 무엇인가. 명령의 접두어로 받는다(예: `git push`, `gh pr create`, 배포 명령). 여러 개를 고를 수 있게 하고 직접 적을 수 있게 한다.
3. 코디네이터 터미널의 권한 모드: `default` / `acceptEdits` / `bypassPermissions`. `default`와 `acceptEdits`에서는 승인 목록에 없는 셸 명령마다 코디네이터가 승인 화면에서 멈추고, 사용자가 그 터미널에서 직접 승인해야 이어진다(멈추면 Orca가 창구에 `escalation`으로 알린다). 지켜보지 않고 돌릴 것이면 `bypassPermissions`를 고르라고 함께 알린다. 승인이 필요한 명령은 권한 질문이 실제로 뜨는 세션만 실행한다는 것을 함께 알린다. 승인 없이 도는 모드면 코디네이터는 커밋까지만 하고 push와 PR은 창구에 넘긴다.
4. PM의 model과 effort: `fable/high` (권장) / `opus/high` / 직접 적기. model은 `fable`·`opus`·`sonnet`, effort는 `medium`·`high`·`xhigh`·`max` 가운데서 고른다. 요구에서 계획까지 `product-manager` 한 세션이 이 값 하나로 뜬다고 함께 알린다. 답은 모델 표의 `product-manager | 기획` 행에 들어간다. 목록 밖의 값은 3단계가 거절한다.

**두 번째 (질문 도구로 두 개, 추천값 `예`를 먼저 둔다).**

5. Claude 자동 PR 리뷰를 깔까 (예 / 아니오). `.github/workflows/claude-code-review.yml`, `.github/review-prompt.md`, `.github/prompt-audit-prompt.md`를 깐다. PR마다 Claude가 리뷰 코멘트를 달고, 지침 md를 바꾼 PR에는 prompt audit 코멘트를 단다. 리뷰 기준은 이 틀의 `change-review` 스킬과 `docs/harness/verification.md`다. 돌리려면 저장소 시크릿 `CLAUDE_CODE_OAUTH_TOKEN`과 Claude GitHub 앱이 필요하고, 3단계 뒤 그 준비를 확인해 돕는다고 함께 알린다. 토큰을 쓴다는 것도 알린다.
6. Dependabot을 깔까 (예 / 아니오). `.github/dependabot.yml`로 GitHub Actions를 매주 갱신하는 PR을 받는다. 자동 PR 리뷰의 액션은 SHA로 고정돼 있어 이 PR로 올린다.

**세 번째 (코디네이터에 남길 플러그인과 스킬).** 이 기계의 목록을 읽는다.

```sh
node "${CLAUDE_PLUGIN_ROOT}/template/.claude/scripts/coordinator-settings.mjs" inventory
```

목록을 표로 보여 주고 남길 것을 적어 달라고 한다. 선택지가 많아 질문 도구로 고르게 하지 않는다.

- 기본으로 남는 것은 감독 절차에 꼭 필요한 것뿐이다: `coordinator`, `orchestration`, `orca-cli`, `dag-swimlane`, `waterfall-timeline`.
- 남길 근거는 코디네이터나 그 세션의 서브에이전트가 실제로 부르는 것, 절차에 로드하라고 적힌 것이다. 워커 spec에 적어 넘기는 스킬은 워커가 로드하므로 남길 근거가 아니다.
- 끄면 잃는 기능을 고르기 전에 알린다. 예: 메모리 플러그인을 끄면 코디네이터 세션은 기록되지 않는다.

답을 `_workspace/setup/answers.json`에 쓴다(`_workspace/`는 깔기 뒤 `.gitignore`로 빠진다). 다시 실행할 때는 이 파일을 보여 주고 바꿀 것만 묻는다.

```json
{
  "codex": false,
  "approvalPrefixes": ["git push"],
  "coordinatorPermissionMode": "default",
  "pm": { "model": "fable", "effort": "high" },
  "prReview": true,
  "dependabot": true
}
```

`prReview`·`dependabot`이 없는 옛 answers 파일은 `아니오`로 본다. 다시 실행할 때 두 질문을 묻고 답을 더한다.

남길 목록은 이 파일에 넣지 않고 4단계에서 쓴다.

## 3. 깔기

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/setup.mjs" install --target . --answers _workspace/setup/answers.json
```

스크립트가 하는 일:

- 없는 파일은 복사하고, 같은 내용의 파일은 건너뛴다. 줄바꿈(CRLF, LF)만 다른 파일은 같은 파일로 본다. git이 체크아웃할 때 줄바꿈을 바꾸는 저장소에서 새 워크트리나 클론의 키트 파일이 `사용자가 고침`으로 잡히지 않게 하기 위해서다. 손으로 키트의 내용과 같게 맞춘 파일은 설치 기록도 그 내용으로 고친다.
- `docs/backlog.md`, `docs/backlog-archive.md`, `docs/harness/changelog.md`는 없을 때만 깐다. 있으면 프로젝트의 백로그와 이력이라 충돌로 올리지 않고, `--approve`에 그 경로가 있어도 덮어쓰지 않는다(`skipped`에 사유 `프로젝트 기록 유지`).
- 제품 문서는 [초안 경로표](references/document-drafts.json)에 따라 [docs-management의 양식](../../template/.claude/skills/docs-management/SKILL.md#문서-배치와-양식)에 연결된 `docs/harness/templates/product-docs/`의 정본 12개에서 만든다. 새 프로젝트에는 코드 지도와 12개 번호 폴더의 초안이 하나씩 생긴다. API·DB 계약, ADR, 런북의 초안 이름은 `draft.md`다. 기존 파일, 색인에 등록된 정본과 `해당 없음` 영역은 건너뛰며, 저장소 루트에 변경 이력이 있으면 그 파일을 쓴다.
- Codex를 선택하면 프로젝트에 설치된 기본 에이전트 Markdown에서 `.codex/agents/<이름>.toml`을 생성한다. 기존 TOML이 생성 이후 수정됐거나 같은 이름의 다른 파일이면 충돌로 보고한다. 엔진별 `.agent-toggle-off` 원문과 상태를 보존한다.
- `.claude/settings.json`은 훅, `permissions` 항목, 없는 `env` 키만 더한다. 프로젝트가 이미 정한 `env` 값은 바꾸지 않는다. `.gitignore`는 없는 줄만 덧붙인다. 둘은 충돌로 올리지 않는다.
- 승인 접두어를 `permissions.ask`(`Bash(<접두어>:*)`, `PowerShell(<접두어>:*)`)와 `.claude/hooks/approval-gate.config.json`에 넣는다. 둘은 늘 같이 고친다. `permissions.ask`에만 있으면 무인 워커가 확인 화면에서 멈춘다.
- 모델 표 `docs/harness/model-selection.md`의 `product-manager | 기획` 행에만 고른 model과 effort를 넣는다. 사용자 표·모델·기존 역할·진행 중인 phase의 기동 기록은 보존한다. answers에 옛 키 `planner.effort`가 있으면 거절하므로 `pm`으로 바꾼다.
- 옛 키트가 깔았던 물러난 파일(`team-lead`·`team-qa` 스킬, `team-skill.md` 양식, 옛 역할 `planner`·`code-reviewer`·`qa-inspector`의 `.claude/agents/`·`.codex/agents/` 파일)을 지운다. 설치 기록의 해시와 같은 파일만 바로 지우고 출력의 `retired`에 적는다. 프로젝트가 고쳤거나 기록에 없는 파일은 `conflicts`로 올리고 `--approve`에 그 경로가 있을 때만 지운다. 꺼진 사본(`.agent-toggle-off`)과 `docs/harness/team-org.md`는 지우지 않는다. 7단계의 옮기기가 지운다.
- setup이 깔았다가 프로젝트가 지운 기본 에이전트의 역할 파일은 다시 깔지 않는다(`skipped`에 사유 `사용자가 지움`). 꺼 둔 에이전트는 지운 것으로 보지 않는다. 그 밖의 빠진 파일은 다시 깐다.
- 요청 접수 라우팅(`AGENTS.md` §규모별 경로, coordinator의 요청 규모별 경로, `front-desk.md`의 요청 분류, plan-orchestrate의 접수 경로)은 파일 단위 판정보다 먼저 본다. 옛 키트가 깐 문구가 그대로 한 번씩 있고 같은 표·문단에 창구가 직접 처리하는 다른 규칙이 없으면 그 행·문장만 새 문구로 바꾸고 출력의 `routed`에 적는다. 프로젝트의 앞뒤 절, 다른 행, 개행 형식은 그대로 둔다. 이미 새 문구면 쓰지 않는다. 설치 기록은 setup이 쓴 내용만 가리키므로 프로젝트가 고친 파일은 부분 갱신 뒤에도 `사용자가 고침`(기록이 없으면 충돌)으로 남는다.
- 그 라우팅을 프로젝트가 고쳤거나(조건을 바꾼 행, 충돌하는 추가 규칙, 옛 문구 중복, 일부만 새 문구), 위치를 정할 수 없으면 그 파일의 라우팅은 쓰지 않고 출력의 `routing`에 경로·줄·현재(`current`)·제안(`proposed`)·충돌 줄(`conflicts`)과 `id`로 적는다.
- 전역에 있는 그림 스킬은 건너뛴다(사유 `전역에 있음`).
- `.claude/coordinator.keep.json`이 없으면 `coordinator-settings.mjs init-keep`으로 만들고, `permissionMode`에 고른 권한 모드를 넣는다.
- `prReview`가 참이면 `template-github`의 리뷰 파일 세 개를, `dependabot`이 참이면 `.github/dependabot.yml`을 다른 파일과 같은 규칙으로 깐다. 다른 이름의 기존 워크플로는 건드리지 않는다. 내용이 다른 기존 `dependabot.yml`은 병합하지 않고 충돌로 올린다. 그 파일에 `github-actions` 항목이 없으면 손으로 넣을 항목을 `notices`에 적는다.

출력의 `conflicts`가 비지 않으면(코드 2) 내용이 다른 기존 파일이다. 생성된 Agent TOML은 프로젝트의 `.claude/agents/<이름>.md`와 이름·설명·본문을 대조한다. 틀에서 복사하는 파일은 아래 명령으로 차이를 보여 준다.

```sh
git diff --no-index -- "${CLAUDE_PLUGIN_ROOT}/template/<경로>" "<경로>"
```

모델 표와 `approval-gate.config.json`은 틀에 답을 넣은 값으로 비교된다는 것을 함께 알린다. 사용자가 덮어써도 된다고 한 경로만 쉼표로 이어 다시 실행한다.

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/setup.mjs" install --target . --answers _workspace/setup/answers.json --approve "CLAUDE.md,AGENTS.md"
```

승인받지 못한 충돌은 그대로 두고 보고에 적는다. 재설치 중 충돌이 있으면 이미 복사한 경로와 보류된 경로를 구분해 알린다. Codex 역할 동기화가 보류되면 `skipped`에 `.codex/agents/`가 표시된다.

출력의 `routing`이 비지 않으면 항목마다 경로, 줄, 현재와 제안의 차이, `conflicts`를 보여 주고 "현행 유지"와 "이 부분 적용" 중에서 고르게 한다. 상태가 `ambiguous`나 `duplicate`면 같은 규칙의 후보 위치가 여럿이므로 적용할 위치를 고르게 한다. 같은 규칙을 다른 문구로 이미 옮긴 파일(ask 동의 규칙 등 새 규칙의 표지가 있고 파일 어디에도 `창구가 직접`·`창구가 바로` 줄이 없는 파일)은 반영된 것으로 보고 제안도 쓰기도 하지 않는다. `missing`은 옛 문구도, 새 규칙(같은 문구나 다른 문구)도, 고친 흔적도 찾지 못한 진짜 누락이라 `id`가 없다. 제안 문구를 보여 주고, 넣을지와 넣을 위치를 사용자가 정해 손으로 넣는다. 답을 받기 전이나 유지를 고르면 아무것도 쓰지 않는다. 적용을 고른 항목의 `id`만 쉼표로 이어 다시 실행한다.

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/setup.mjs" install --target . --answers _workspace/setup/answers.json --routing "<id>,<id>"
```

`--routing`은 고른 항목의 줄만 바꾼다. 같은 파일의 다른 항목, 파일의 나머지 내용은 그대로 둔다. 파일 전체 덮어쓰기 승인(`--approve`)은 이 선택을 대신하지 않으므로, 라우팅을 고치려고 `--approve`를 권하지 않는다. 보여 준 뒤 그 줄이 바뀌었으면 `id`가 맞지 않아 적용하지 않고 출력의 `stale`에 적는다. 그때는 새 `routing` 항목을 다시 보여 주고 다시 묻는다.

출력의 `notices`는 그대로 보여 준다. 출력의 `edited`는 프로젝트가 고쳤고 키트의 내용도 바뀐 파일이다(0.5.1 프로젝트면 모델 표, `AGENTS.md`, 프로젝트가 고친 기본 역할 파일과 `docs/DOCUMENTATION_INDEX.md`). 목록을 사용자에게 보여 주고, 사용자가 승인한 경로만 `install --approve <경로>`로 덮어쓴다. 목록 전체를 묻지 않고 승인하지 않는다. 프로젝트가 이미 손으로 옮긴 파일도 설치 기록에 옛 설치의 해시가 남아 있어 다음 실행에서 `edited`에 다시 나오는데, 승인하면 키트의 내용으로 바뀌어 프로젝트가 쓴 내용(`AGENTS.md`면 프로젝트의 절)이 사라지므로 다시 승인을 권하거나 스스로 승인하지 않고, 사용자가 그 경로를 다시 고를 때만 덮어쓴다. 덮어쓰면 프로젝트가 고친 줄이 사라지므로 종류마다 이렇게 권한다. 기본 역할 파일은 승인한 뒤 프로젝트가 고친 줄을 git에서 다시 넣는다. 모델 표는 승인한 뒤 프로젝트의 행과 사용자가 고정한 값을 git에서 다시 넣거나, 손으로 옮긴다. `AGENTS.md`는 프로젝트의 절이 들어 있으므로 `## 하네스` 절을 손으로 옮긴다(승인했다면 프로젝트의 절을 git에서 되살린다). `docs/DOCUMENTATION_INDEX.md`는 옮기기 절차대로 한다. 키트의 바뀐 부분을 손으로 옮긴 파일은 `install --merged <경로,...>`로 알린다. 설치 기록이 지금 키트의 내용을 가리키게 되어, 그 파일은 키트가 다시 바뀔 때까지 `edited`에 나오지 않는다. 파일은 덮어쓰지 않는다. 설치 기록에 없어 매번 충돌로 올라오는 프로젝트 소유 파일(예: 프로젝트가 직접 쓴 `AGENTS.md`)도 같은 방법으로 충돌에서 뺀다. 바뀐 부분을 옮기지 않은 파일에는 쓰지 않는다. 그러면 옛 흐름이 남은 채로 목록에서 사라진다. 승인하지 않은 파일은 0.5.1 판으로 남아 7단계에서 부르는 agent-author의 "0.5.1 프로젝트 옮기기" 5단계대로 옮긴다고 알린다. 옮기기 전에는 5단계 검증이 그 파일 때문에 실패할 수 있다(예: 모델 표에 행이 없는 에이전트).

### GitHub 준비 (자동 PR 리뷰를 골랐을 때만)

상태를 읽는다. 읽기만 하고, 시크릿은 이름이 있는지만 본다.

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/setup.mjs" github --target .
```

| 칸 | 값 | 뜻 |
| --- | --- | --- |
| `gh` | 거짓 | gh CLI가 없다 |
| `login` | 거짓 | `gh auth login`이 안 됐다 |
| `repo` | null | origin이 GitHub이 아니다 |
| `permission` | `ADMIN`이 아님 | 시크릿을 보거나 넣을 수 없다 |
| `secret` | 참 / 거짓 / null | `CLAUDE_CODE_OAUTH_TOKEN` 있음 / 없음 / 확인 불가 |
| `app` | 늘 null | gh의 사용자 토큰으로는 앱 설치를 읽을 수 없다 |

표로 보여 주고, 빠진 단계마다 할지 묻고 답을 받은 뒤 돕는다. 거절한 단계는 하지 않고 9단계 보고의 남은 일에 적는다.

- **시크릿이 없을 때.** 토큰은 이 세션을 거치지 않는다. `claude setup-token`이나 `gh secret set`을 Bash 도구나 `!` 접두어로 돌리지 않는다. 출력과 입력이 대화 기록에 남는다. 사용자에게 자기 터미널(다른 창)에서 아래 두 줄을 실행하라고 보여 준다. 이미 가진 토큰이 있으면 첫 줄은 건너뛴다.

  ```sh
  claude setup-token
  gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo <repo>
  ```

  두 번째 줄은 값을 묻는 입력에 토큰을 붙여 넣는다. 사용자가 했다고 하면 `github` 명령을 다시 돌려 `secret`이 참인지 보여 준다.
- **앱.** "Claude GitHub 앱 설치 페이지를 열까요?"를 묻고, 예면 `https://github.com/apps/claude/installations/new`를 연다(Windows `start "" <주소>`, macOS `open`, Linux `xdg-open`). 설치했는지는 사용자의 답으로 받고, 실제로 도는지는 첫 PR에 `claude[bot]` 코멘트가 달리는지로 본다고 알린다. `/install-github-app`은 권하지 않는다. 자기 워크플로를 따로 만들어 이 워크플로와 겹칠 수 있다.
- **토큰.** 토큰 값을 묻거나 받지 않고, 파일·answers·보고·로그에 쓰지 않는다. 사용자가 대화에 토큰을 붙여 넣으면 쓰지 말고, 그 토큰을 폐기하고 새로 발급하라고 권한다.
- **수동.** `gh`가 없거나, 로그인이 안 됐거나, `ADMIN`이 아니거나, `repo`가 null이면 위 대신 세 줄로 안내한다. ① 저장소 Settings > Secrets and variables > Actions에 `CLAUDE_CODE_OAUTH_TOKEN`을 넣는다(`claude setup-token`으로 발급). ② github.com/apps/claude를 설치한다. ③ Dependabot은 `.github/dependabot.yml`만 있으면 돈다.

워크플로를 처음 더하는 PR은 액션이 그 워크플로 파일을 검증하느라 자기 자신을 리뷰하지 못하고 "코멘트 0건"으로 실패할 수 있다고 함께 알린다.

## 4. 생성

`.claude/coordinator.keep.json`에서 2단계에서 남기기로 한 항목을 `"keep"`으로 바꾼다. 나머지는 `"off"`로 둔다. 그다음 코디네이터 설정을 만든다.

```sh
node .claude/scripts/coordinator-settings.mjs generate
```

출력의 `kept`, `off`, 미분류 개수를 보고에 옮긴다. `경고: 분류되지 않은 항목`이 나오면 그 항목을 남길 목록에 넣을지 사용자에게 묻는다.

## 5. 검증

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/setup.mjs" verify --target .
```

`.claude/` 아래 셀프테스트 전부, `node .claude/scripts/model-selection.mjs check`, 명단 `docs/harness/agents.md`의 에이전트마다(꺼진 에이전트는 빼고) `node .claude/scripts/agent-definition.mjs --agent <이름>`을 돌려 표로 찍는다. 하나라도 실패하면 코드 1이다. 실패를 고치려고 틀의 파일을 고치지 않는다. 실패한 줄을 그대로 보고에 옮긴다.

## 6. 기반 설계

[references/foundation.md](references/foundation.md)를 읽고 따른다. Orca 틀을 깔았으면 깔린 `AGENTS.md`와 `.claude/settings.json`을 채우고, 깔지 않았으면 그 문서의 기본 구조로 새로 쓴다.

- 1단계에서 찾은 검증 명령을 실제로 한 번씩 돌려 표로 남기고(V1), 통과한 명령만 지침의 `명령` 절에 적는다.
- 그중 전체 테스트 명령이 무엇인지 물어 `AGENTS.md`의 그 줄 끝에 `(전체 테스트)`를 붙인다. 추천값을 보여 주되 사용자가 고르기 전에는 파일에 쓰지 않는다. 전체 테스트 명령이 없거나 사용자가 고르지 않으면 어느 줄에도 붙이지 않는다. 그러면 기동 스크립트는 그 검사를 건너뛴다.
- 어느 세션에서도 금지할 명령을 물어 `permissions.deny`에 더한다.
- 문서 라우팅 표를 채우고 `/context`로 토큰 기준선을 잡는다.

파일을 쓰거나 설정을 바꾸기 전에 범위를 보여 주고 승인받는다. 다시 실행할 때는 이미 채워진 절을 건드리지 않고 빈 것만 묻는다.

## 7. 에이전트 단위 구성

[references/agent-units.md](references/agent-units.md)를 읽고 따른다. 시작하기 전에 사용자에게 권한다: 에이전트 단위 설계는 무거운 일이니 지금 세션의 모델이나 effort를 높여 달라(예: `/model opus`, `/effort max`). 권한 뒤 턴을 끝내고 답을 기다린다. 사용자가 높였다고 하거나 그대로 하라고 하면 이어 간다.

1. `inspect` 출력(1단계의 것이나 다시 돌린 것)의 `migration`이 비어 있지 않으면, 먼저 3단계의 설치 결과를 커밋할지 사용자에게 묻고 커밋한다. agent-author의 옮기기는 `git status --short` 확인으로 시작하므로 커밋하지 않은 설치 변경이 있으면 멈춘다. 그다음 agent-author의 "0.5.1 프로젝트 옮기기"를 다른 구성보다 먼저 따른다. 프로젝트가 추가한 역할을 단위로 합치거나 따로 남기고, 옛 역할 파일·옛 팀 스킬·`docs/harness/team-org.md`를 지운다. 3단계에서 승인하지 않아 `사용자가 고침`으로 건너뛴 키트 파일(모델 표, `AGENTS.md` 등)도 그 절차의 5단계에서 옮긴다.
2. 지난 세션 기록과 기존 파이프라인을 모은다(`session-digest.mjs`).
3. 근거와 함께 기존 에이전트에 더할 스킬, 기본 에이전트의 이름·스킬·편집 범위 바꾸기, 새 에이전트를 추천하고 설문으로 고르게 한다: 추천대로 / 골라서·고쳐서 / 직접 적기 / 지금은 만들지 않음. 새 에이전트는 agent-units.md 2절의 세 기준 가운데 하나가 사실일 때만 추천한다.
4. 색인의 정본(없으면 설치 초안), 양식, 문서·절과 미배정 상태를 확인한다. 실제로 결정·구현·검증할 전문가와 근거를 제시해 역할 생성·나중에 배정·해당 없음 중 선택받는다. PRD·SRS는 `product-manager`, 색인은 `doc-steward`가 맡는다. 새 역할은 agent-author의 전문 판단 질문과 프로젝트의 `docs/harness/templates/agent.md`를 함께 사용한다. 수락된 역할·절만 역할 정의와 명단·모델 표에 등록하고, 추천을 거절한 범위는 미배정, 제외한 범위는 해당 없음으로 색인에 남긴다. 이미 지정되거나 제외된 범위는 추천에서 뺀다.
5. `node "${CLAUDE_PLUGIN_ROOT}/skills/setup/scripts/setup.mjs" inspect --target .`를 다시 돌려 `unfilledSkills`를 받는다. 비어 있지 않으면 agent-author의 "스킬 본문 채우기"를 따른다.
6. "더 필요한 스킬이나 에이전트가 있는지" 묻는다. 없다고 할 때까지 3~5를 되풀이한다.

## 8. 모델 표

[references/agent-units.md](references/agent-units.md)의 "모델 표 설문"을 따른다. 표의 모든 줄을 Artifact 페이지로 띄운다. 고정 역할, Codex 치환표(사용 시), 승인 DAG의 Task별 직접 지정 여부(기본 켬)도 함께 받는다. 새 줄은 추천값으로 채우고, 기존 줄은 지금 값을 두고 추천을 참고로만 보여 준다. 사용자가 저장했다고 알리면 그 값을 읽어 표에 반영하고 `node .claude/scripts/model-selection.mjs check`를 돌린다. 사용자가 저장하지 않은 값은 표에 쓰지 않는다. 구조도에서 같은 설문을 열면 현재 프로젝트 표를 읽고 저장 즉시 변경 행을 반영한다. 적용 중 충돌이 표시되면 다시 열어 외부 변경을 확인한다.

## 9. 보고

사용자에게 다음을 알린다. Orca 틀을 깔지 않았으면 6단계의 것만 알린다.

- 깔린 것: 3단계의 `written`, 라우팅만 바꾼 `routed`.
- 자동 PR 리뷰·Dependabot: 깔았는지, GitHub 준비 표의 마지막 상태와 남은 단계. 리뷰를 깔았으면 PR 지시어(`[skip review]`, `review-rounds: N`, `Review-Applied:`, `review-model:`, `review-effort:`, `audit-rounds: N`)는 `.github/workflows/claude-code-review.yml`의 머리 주석이 정본이라고 알린다.
- 라우팅 선택: `routing` 항목마다 고른 답(유지, 적용, 손으로 넣기)과 남은 항목.
- 건너뛴 것: `skipped`와 사유, 승인받지 못한 `conflicts`.
- 실패한 검증: 5단계 표의 ❌ 줄, 8단계 `node .claude/scripts/model-selection.mjs check`가 실패했으면 그 출력.
- 8단계의 결과: 모델 표에서 바뀐 줄(없으면 없다고)과 `node .claude/scripts/model-selection.mjs check`의 결과.
- 6단계의 산출물: V1 표(검증 명령이 없으면 없다고), 게이트 표(deny, ask, 훅), 라우팅 표, 토큰 기준선(또는 측정하지 못한 사유), 하지 않기로 한 것.
- 다음 할 일: 더한 스킬과 만든 에이전트, 채운 스킬, 옮긴 역할(0.5.1 프로젝트), 건너뛴 추천. 스킬이나 에이전트를 나중에 더 넣으려면 `/orca-teamagent-harness-kit:agent-author`을 안내한다.
- 요구사항이 흐릿하거나 많은 요청은 2단계 기획(요구사항 정리, 항목화, 검토, 묶음 승인)을 거친 뒤 설계와 계획으로 간다.
- 제품 문서는 3단계에서 만들어진 초안 경로를 알려 준다. 기존 코드의 내용을 채우려면 '문서 초기화'를 요청할 수 있고, 이후에는 장부의 `## 라이브 문서 확인`에 행이 있는 phase마다 6단계에서 바뀐 내용을 반영한다.
- 브라우저 설정: 이 프로젝트의 세션은 기본으로 Playwright 브라우저를 창 없이, 세션마다 따로 띄운다(QA를 병렬로 돌리기 위한 값이다). 직접 여는 세션에서 창이 보이고 로그인 상태가 유지되는 브라우저를 쓰려면 `claude --settings .claude/front-desk.settings.json`으로 열어야 한다고 전한다.
- Orca 워커 세션 이름은 `[BL번호 - Agent명] 할 일 또는 백로그 제목 모델/effort` 형식이다. 예: `[BL-0012 - verifier] 결제 흐름 검증 opus/medium`. BL번호가 없으면 phase 이름을 쓰고, effort가 없는 모델은 모델명만 표시한다.
- 워커의 깊이: 이 틀은 워커를 두 단(코디네이터, 에이전트)까지 띄운다. Orca는 워커가 워커를 띄우는 깊이에 한도를 두므로, 코디네이터가 에이전트 워커를 띄우지 못하면 Orca 설정에서 그 한도를 확인해야 한다고 전한다.
- force push: 막지 않고 항상 사용자 승인을 거친다. 대화형 세션은 확인 질문을 받고, 무인 워커는 승인 훅이 막은 뒤 `ask`로 올린다. 어느 세션에서도 막아야 하는 명령이 따로 있으면 `permissions.deny`에 넣으라고 전한다.
- 워커의 권한 모드: `worker-start`로 뜨는 워커의 권한 모드는 명령 옵션으로 정할 수 없고 Orca의 "새 에이전트 탭" 설정을 따른다. 그 설정의 위치는 CLI에서 확인하지 못했으므로 Orca 설정 화면에서 직접 찾아야 한다고 전한다.
