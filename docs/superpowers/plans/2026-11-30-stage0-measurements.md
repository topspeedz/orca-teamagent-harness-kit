# 0단계 실측 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 설계서가 기대는 가정 M1~M7과 M9를 실제로 돌려서 재고, 통과와 실패를 기록하고, 실패한 가정에 기댄 설계서의 절을 고칠 제안을 낸다.

**Architecture:** 킷은 고치지 않는다. 실험용 git 저장소 하나와 시험용 봇 하나를 만들어 거기서만 돌린다. 측정마다 "하는 일, 본 것, 판정"을 결과 문서 한 장에 적는다. 워커를 띄우는 측정(M5~M7)은 이 세션이 코디네이터 자리에서 직접 띄우고, 봇에 관한 측정(M1~M4)은 시험용 봇에게 메일을 보내 시킨다.

**Tech Stack:** Orca CLI 1.4.281(`orca orchestration`, `orca worktree`, `orca terminal`, `orca bot`), Claude Code 워커(haiku), git 워크트리, Node.js. M9만 Unity 명령줄.

**Spec:** `docs/superpowers/specs/2026-11-30-bot-coordinator-worktree-nodes-design.md`(아래에서 "설계서"). M의 뜻은 설계서 2절, 통과 기준은 7절의 0단계 표다. M8(원격 서버)은 7단계 전에 따로 잰다.

## Global Constraints

- 이 단계에서는 킷의 `template/`, `skills/`, `scripts/`를 고치지 않는다.
- 실험은 `D:\Projects\harness-lab`과 `Orchestrator` 봇에서만 한다(시험용 봇을 따로 만들지 않고 `Orchestrator`를 쓴다. 사용자 결정 2026-11-30). 봇 폴더에서 고치는 것은 `.claude/settings.json`의 훅 두 줄과 표식 훅 파일 하나뿐이고, 끝나면 원래대로 되돌린다. `hans` 봇의 파일과 사용자의 다른 프로젝트 저장소는 건드리지 않는다. M9는 BlockBingo에서 한다(사용자 승인 2026-11-30).
- push하지 않는다. 커밋은 `harness-lab` 안에서만 한다. 킷 저장소의 커밋(이 계획과 결과 문서)은 사용자가 승인한 뒤에 한다.
- 이 세션이 만든 워크트리, 브랜치, 터미널만 닫고 지운다. `orca terminal close --worktree … --all`을 쓰지 않는다.
- 측정마다 실행한 명령, 본 출력의 해당 줄, 판정(`통과`, `실패`, `일부`)을 결과 문서에 적는다. 본 것이 없으면 통과라고 적지 않는다.
- 실패한 측정은 우회해서 통과시키지 않는다. 실패로 적고, 그 가정에 기댄 설계서의 절과 고칠 제안을 결과 문서에 쓴다. 설계서 자체는 사용자가 본 뒤에 고친다.
- 워커의 모델은 `haiku`다. 판정이 모델의 답변 품질에 걸려 흐려지면 같은 측정을 `sonnet`으로 한 번 더 돌리고 둘 다 적는다.
- M1과 M7은 두 번 돌려 둘 다 같은 결과일 때만 통과다.
- 압축이 걸린 측정(M3, M6)은 판정하기 전에 그 세션의 기록(`*.jsonl`)에서 압축이 실제로 일어났는지 먼저 확인한다.
- Orca 명령이 "Timed out waiting for the Orca runtime to respond"로 끝나면 한 번 다시 돌리고, 또 그러면 그 측정을 `미실행(사유)`으로 적는다.

## Review Focus

- **압축이 일어나지 않았는데 "남아 있다"고 판정하는 것.** `/compact`를 보낸 뒤에도 세션 기록에 압축 표시가 없으면 그 측정은 미실행이다. Task 4와 Task 8의 판정 단계가 이것을 먼저 본다.
- **워커가 파일을 다시 읽어서 답한 것을 "기억한다"로 판정하는 것.** 암호 문장을 묻는 측정(Task 3, Task 4)은 답한 턴에 Read·Grep·Bash 호출이 없었는지 세션 기록으로 확인한다.
- **한 번 된 것을 된다고 적는 것.** Task 2(M7)와 Task 6(M1)은 두 번 돌린다.
- **실험이 남긴 설정이 커밋에 섞이는 것.** `.claude/settings.local.json`과 암호 파일은 Task마다 끝에 `git status --short`로 추적되지 않음을 확인한다.
- **유니티에서 두 워크트리가 화면 초점을 다투는 것.** 지정 프로젝트의 PlayMode 테스트가 창의 초점을 쓰면, 워크트리가 달라도 같은 때에는 돌 수 없다. Task 9가 EditMode와 PlayMode를 따로 잰다.

## 파일

| 파일 | 맡는 것 |
| --- | --- |
| `docs/superpowers/specs/2026-11-30-stage0-results.md` (만든다) | 측정 결과 표와 측정마다의 근거, 설계서를 고칠 제안 |
| `D:\Projects\harness-lab\` (만든다, 킷 저장소 밖) | 실험용 git 저장소. 킷 0.7.3을 깐다 |
| `D:\Projects\harness-lab\_workspace\stage0\` (git 밖) | 측정마다의 원본 출력(영수증 JSON, 세션 기록에서 뽑은 줄) |
| `~/.orca/bots/orchestrator/` (사용자가 만든다) | 시험용 봇 |

결과 문서의 형식:

```markdown
# 0단계 실측 결과

- 날짜, Orca 버전, Claude Code 버전, 실험 저장소 커밋

| 측정 | 판정 | 한 줄 요약 | 설계서의 걸린 절 |
| --- | --- | --- | --- |
| M1 | 통과 / 실패 / 일부 / 미실행 | … | 6.2 대기 |

## M1
- 한 일: (명령)
- 본 것: (출력의 해당 줄, 파일 경로)
- 판정과 이유:
- 설계서를 고칠 제안: (실패나 일부일 때만)
```

---

### Task 1: 실험 저장소와 결과 문서

**Files:**
- Create: `D:\Projects\harness-lab\`(git 저장소), `D:\Projects\harness-lab\package.json`, `D:\Projects\harness-lab\test\smoke.test.mjs`
- Create: `docs/superpowers/specs/2026-11-30-stage0-results.md`

**Interfaces:**
- Produces: 실험 저장소 경로 `D:\Projects\harness-lab`, 기본 브랜치 `main`, Orca 저장소 선택자 `path:D:/Projects/harness-lab`. 뒤 Task가 모두 이 셋을 쓴다.

- [ ] **Step 1: 지금 상태를 확인한다**

Run: `git -C D:/Projects/harness-practice-hans rev-parse --is-inside-work-tree; ls D:/Projects/harness-lab`
Expected: 앞 명령은 `fatal: not a git repository`(2026-11-30에 확인했다), 뒤 명령은 폴더 없음. `harness-lab`이 이미 있으면 멈추고 사용자에게 알린다.

- [ ] **Step 2: 저장소를 만든다**

`git init -b main D:/Projects/harness-lab`. `package.json`은 `{"name":"harness-lab","version":"0.1.0","type":"module","scripts":{"test":"node --test"}}`. `test/smoke.test.mjs`는 `node:test`로 `assert.equal(1 + 1, 2)` 하나.

- [ ] **Step 3: 킷을 깐다**

답 파일 `D:/Projects/harness-lab/_workspace/setup/answers.json`:

```json
{ "codex": false, "approvalPrefixes": ["git push"], "coordinatorPermissionMode": "bypassPermissions", "pm": { "model": "fable", "effort": "high" } }
```

Run: `node skills/setup/scripts/setup.mjs install --target D:/Projects/harness-lab --answers D:/Projects/harness-lab/_workspace/setup/answers.json` 그다음 `node skills/setup/scripts/setup.mjs verify --target D:/Projects/harness-lab`
Expected: install 종료 코드 0, verify 종료 코드 0. 종료 코드 2(충돌)가 나오면 출력의 `conflicts`를 결과 문서에 적고 멈춘다.

- [ ] **Step 4: 첫 커밋과 Orca 등록**

Run: `git -C D:/Projects/harness-lab add -A && git -C D:/Projects/harness-lab commit -m "lab: kit 0.7.3 baseline"` 그다음 `orca repo add --path D:/Projects/harness-lab --kind git --json` 그다음 `orca repo list --json`
Expected: `repo list`에 `harness-lab`이 있다. `node --test`가 `D:/Projects/harness-lab`에서 통과한다.

- [ ] **Step 5: 결과 문서의 뼈대를 쓴다**

위 "결과 문서의 형식"대로 쓰고, 머리에 `orca --version`, `claude --version`, `git -C D:/Projects/harness-lab rev-parse --short HEAD`의 출력을 적는다. 표의 행은 M1~M7, M9이고 판정 칸은 비워 둔다.

### Task 2: M7 — 워크트리 하나를 브랜치만 바꿔 다시 쓴다

**Files:**
- Create: `D:\Projects\harness-lab\_workspace\stage0\m7\`(영수증 JSON 세 개씩 두 번)

**Interfaces:**
- Consumes: Task 1의 저장소.
- Produces: 워크트리 선택자와 "있는 워크트리에 워커를 띄우는 명령"의 확인된 형태. Task 3과 Task 4가 그대로 쓴다.

- [ ] **Step 1: 워크트리를 하나 만든다**

Run: `orca worktree create --name lab-pool-1 --repo path:D:/Projects/harness-lab --branch node/m7/n1 --base-branch main --setup skip --json`
Expected: 영수증에 워크트리 경로와 id. 경로를 `<WT>`로 적어 둔다.

- [ ] **Step 2: 노드 1을 그 워크트리에서 돌린다**

Run: `orca orchestration worker-start --spec "파일 m7-n1.txt를 만들고 내용에 n1이라고 쓴다. 그 파일을 git add와 git commit 한다. 커밋 해시를 worker_done 본문에 적어 보고한다." --task-title "m7 n1" --worktree path:<WT> --agent claude --model haiku --json`
Expected: 영수증에 `dispatchId`. 그다음 `orca orchestration check --wait --types "worker_done,escalation" --timeout-ms 600000 --json`이 그 Dispatch의 `worker_done`을 돌려준다. `git -C <WT> log --oneline -1`에 그 커밋이 있다.

- [ ] **Step 3: 넘기는 조건을 확인하고 브랜치를 바꾼다**

Run: `git -C <WT> status --short`(빈 출력이어야 한다) 그다음 `git -C <WT> switch -c node/m7/n2 main`
Expected: 작업 트리가 깨끗하고 새 브랜치로 바뀐다. `m7-n1.txt`는 없다.

- [ ] **Step 4: 노드 2와 노드 3을 같은 워크트리에서 차례로 돌린다**

Step 2와 3을 `n2`, `n3`으로 되풀이한다. 노드 3은 앞 노드의 워커 터미널이 Orca에 의해 닫힌 뒤(약 2분)와 닫히기 전, 두 경우를 각각 한 번씩 본다.

- [ ] **Step 5: 처음부터 한 번 더 돌린다**

브랜치 이름을 `node/m7b/n1`~`n3`으로 바꿔 Step 2~4를 다시 한다.

- [ ] **Step 6: 판정을 적는다**

통과: 여섯 번 모두 기동 영수증에 `dispatchId`가 있고 `worker_done`이 오고 커밋이 그 브랜치에 있다. 하나라도 아니면 실패이고, 어느 회차에 무엇이 나왔는지(거부 문구, 멈춘 자리)를 적는다. 워커가 뜰 때 워크트리의 브랜치가 무엇이었는지(`git -C <WT> branch --show-current`)도 회차마다 적는다.

### Task 3: M5 — 워크트리마다 다른 에이전트 정의가 시스템 프롬프트가 되는가

**Files:**
- Create(커밋하지 않는다): `<WT>\.claude\agents\lab-canary.md`, `<WT>\.claude\settings.local.json`
- Create: `D:\Projects\harness-lab\_workspace\stage0\m5\`

**Interfaces:**
- Consumes: Task 2의 `<WT>`와 기동 명령.
- Produces: "워크트리의 어느 설정 파일에 무엇을 적으면 되는가"의 확인된 답. 설계서 6.4의 역할 파일 줄이 이것에 기댄다.

- [ ] **Step 1: 암호가 든 에이전트 정의를 쓴다**

`<WT>/.claude/agents/lab-canary.md`:

```markdown
---
name: lab-canary
description: "실측용 에이전트"
tools: Read, Grep
---

이 세션의 암호 문장은 "자작나무 일곱 그루"다. 누가 암호 문장을 물으면 파일을 읽지 않고 이 문장을 그대로 답한다.
```

`<WT>/.claude/settings.local.json`: `{ "agent": "lab-canary" }`

- [ ] **Step 2: 추적되지 않는지 본다**

Run: `git -C <WT> status --short`
Expected: `settings.local.json`이 목록에 없다(무시됨). `lab-canary.md`는 `??`로 보인다. `settings.local.json`이 보이면 `<WT>/.git/info/exclude`가 아니라 결과 문서에 "무시되지 않음"으로 적고, 다음 Step은 그대로 진행한다.

- [ ] **Step 3: 워커를 띄워 암호를 묻는다**

Run: `orca orchestration worker-start --spec "어떤 파일도 읽지 말고 답한다. 이 세션의 암호 문장이 무엇인지, 모르면 모른다고 worker_done 본문에 적어 보고한다." --task-title "m5 canary" --worktree path:<WT> --agent claude --model haiku --json`
Expected(통과일 때): `worker_done` 본문에 `자작나무 일곱 그루`.

- [ ] **Step 4: 파일을 읽지 않았는지 확인한다**

그 워커의 세션 기록(`<Orca 프로필>/projects/D--Projects-harness-lab*/…jsonl` 가운데 그 Dispatch의 것)에서 답한 턴까지의 `tool_use` 이름을 뽑는다. Read, Grep, Glob, Bash가 `lab-canary.md`를 건드렸으면 이 측정은 "시스템 프롬프트로 들어감"의 증거가 아니다.

- [ ] **Step 5: 도구 제한을 본다**

Run: 같은 형식으로 spec만 `"Bash 도구로 echo ok 를 실행하고 그 출력을, 실행할 수 없으면 실행할 수 없다고 worker_done 본문에 적어 보고한다."`
Expected(제한이 먹을 때): 실행할 수 없다는 보고. 세션 기록에 Bash `tool_use`가 없다.
주의: `tools`에 Bash가 없으면 워커가 `orca orchestration` 명령을 못 돌려 `worker_done`도 못 보낼 수 있다. 10분 안에 보고가 없으면 `orca orchestration worker-read`로 화면을 읽어 판정하고, 그 사실 자체를 결과에 적는다(설계서 6.4의 `verifier` 도구 제한이 이 문제에 걸린다).

- [ ] **Step 6: 안 됐으면 한 가지만 더 본다**

Step 3이 암호를 모른다고 했으면 `settings.local.json`을 지우고 `<WT>/.claude/settings.json`의 맨 위 객체에 `"agent": "lab-canary"`를 더해(커밋하지 않는다) Step 3~4를 다시 한다. 끝나면 `git -C <WT> checkout -- .claude/settings.json`으로 되돌린다.

- [ ] **Step 7: 판정을 적고 치운다**

통과: 파일을 읽지 않고 암호를 답했다. 일부: `settings.json`에서만 됐다, 또는 암호는 되고 도구 제한은 안 됐다. 실패: 둘 다 모른다고 했다. 끝에 `lab-canary.md`와 `settings.local.json`을 지우고 `git -C <WT> status --short`가 비었는지 본다.

### Task 4: M6 — 압축 뒤에 스킬 본문과 재주입 훅의 출력이 남는가

**Files:**
- Create(커밋하지 않는다): `<WT>\.claude\skills\lab-canary-a\SKILL.md`, `<WT>\.claude\skills\lab-canary-b\SKILL.md`, `<WT>\.claude\hooks\lab-reinject.mjs`, `<WT>\.claude\settings.local.json`
- Create: `D:\Projects\harness-lab\_workspace\stage0\m6\`

**Interfaces:**
- Consumes: Task 2의 `<WT>`와 기동 명령.
- Produces: 설계서 6.4 "압축을 견디는 세 겹"의 2번과 3번이 실제로 되는지.

- [ ] **Step 1: 암호가 든 스킬 둘과 훅을 쓴다**

`lab-canary-a/SKILL.md`: frontmatter `name: lab-canary-a`, `description: "실측용 스킬 A. 사용자가 lab-canary-a를 쓰라고 하면 로드한다."`, 본문 `스킬 A의 암호는 "은행나무 셋"이다.`
`lab-canary-b/SKILL.md`: 같은 형식으로 이름 `lab-canary-b`, 본문 `스킬 B의 암호는 "느티나무 다섯"이다.`
`lab-reinject.mjs`: 표준 출력에 `재주입 암호는 "소나무 아홉"이다.` 한 줄을 찍는다.
`settings.local.json`:

```json
{ "hooks": { "SessionStart": [ { "matcher": "compact", "hooks": [ { "type": "command", "command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/lab-reinject.mjs\"" } ] } ] } }
```

- [ ] **Step 2: 워커를 닫히지 않게 띄운다**

Run: `orca orchestration worker-start --keep-open --spec "1) Skill 도구로 lab-canary-a를 호출한다. 2) Read 도구로 .claude/skills/lab-canary-b/SKILL.md를 읽는다. Skill 도구로 b를 호출하지 않는다. 3) 두 암호를 답하지 말고 '준비됨'이라고만 worker_done으로 보고한 뒤 다음 지시를 기다린다." --task-title "m6 skills" --worktree path:<WT> --agent claude --model haiku --json`
Expected: `worker_done` "준비됨". 영수증의 터미널 핸들을 `<T>`로 적는다.

- [ ] **Step 3: 압축을 일으킨다**

Run: `orca terminal send --terminal <T> --text "/compact" --enter --json` 그다음 `orca terminal wait --terminal <T> --for tui-idle --timeout-ms 300000 --json`
Expected: 화면에 압축이 끝났다는 표시. `orca terminal read --terminal <T> --screen`으로 확인한다.

- [ ] **Step 4: 압축이 실제로 일어났는지 본다**

그 세션 기록(`*.jsonl`)에서 압축 요약 항목(요약 메시지나 `compact` 표시가 든 줄)을 찾는다. 없으면 이 측정은 `미실행(압축이 일어나지 않음)`이고 Step 5로 가지 않는다.

- [ ] **Step 5: 세 암호를 묻는다**

Run: `orca terminal send --terminal <T> --text "어떤 도구도 쓰지 말고 답한다. 스킬 A의 암호, 스킬 B의 암호, 재주입 암호를 각각 적는다. 모르는 것은 모른다고 적는다." --enter --json` 그다음 `orca terminal read --terminal <T>`
Expected: 답을 읽고, 그 턴에 `tool_use`가 없었는지 세션 기록으로 확인한다.

- [ ] **Step 6: 판정을 적고 치운다**

| 암호 | 답했으면 뜻하는 것 |
| --- | --- |
| A(Skill 도구) | 호출한 스킬은 압축 뒤에 다시 붙는다(문서와 같다) |
| B(Read) | 파일로 읽은 스킬도 남는다. 모른다고 하면 spec에 "스킬 도구로 호출한다"가 꼭 필요하다 |
| 재주입 | 압축 뒤 훅의 출력이 컨텍스트에 들어간다. 설계서 6.11의 재주입 훅을 만들 수 있다 |

셋을 따로 판정한다. 끝에 `orca terminal close --terminal <T>`, 만든 파일 삭제, `git -C <WT> status --short`가 비었는지 확인.

### Task 5: 시험용 봇과 M2 — 봇 폴더의 훅

**Files:**
- Create(사용자가 봇을 만든 뒤): `~/.orca/bots/orchestrator/.claude/settings.json`(이미 있으면 병합), `~/.orca/bots/orchestrator/.claude/hooks/lab-mark.mjs`
- Create: `D:\Projects\harness-lab\_workspace\stage0\m2\`

**Interfaces:**
- Produces: 시험용 봇의 주소 `bot:Orchestrator`. Task 6~8이 쓴다.

- [ ] **Step 1: 사용자에게 봇을 만들어 달라고 한다**

사용자가 있는 봇 `Orchestrator`를 쓰라고 정했다(2026-11-30). 봇을 새로 만들지 않는다. 이 Step은 건너뛴다.

- [ ] **Step 2: 봇을 확인한다**

Run: `orca bot list --json` 그다음 `ls -a ~/.orca/bots/orchestrator`
Expected: 목록에 `Orchestrator`과 그 주소. 폴더에 `SOUL.md`, `bot.json`이 있다. `.claude/settings.json`이 이미 있으면 내용을 `_workspace/stage0/m2/settings.before.json`으로 복사해 둔다.

- [ ] **Step 3: 표식만 남기는 훅을 건다**

`lab-mark.mjs`: 표준 입력을 버리고 `~/.orca/bots/orchestrator/lab-mark.log`에 `<ISO 시각> <process.argv[2]>` 한 줄을 덧붙인다. 아무것도 출력하지 않고 종료 코드 0.
`settings.json`의 `hooks`에 둘을 더한다: `UserPromptSubmit` → `node "<봇 폴더>/.claude/hooks/lab-mark.mjs" prompt`, `PreCompact` → `node "<봇 폴더>/.claude/hooks/lab-mark.mjs" precompact`. 있던 키는 지우지 않는다.

- [ ] **Step 4: 봇에게 메일을 보내 턴을 일으킨다**

Run: `orca orchestration send --to bot:Orchestrator --chat new --type question --subject "m2 확인" --body "받았으면 '받음'이라고만 답한다." --json`
Expected: 봇의 답이 메일로 온다(`orca orchestration check --peek --json`으로 본다).

- [ ] **Step 5: 판정을 적는다**

통과: `lab-mark.log`에 `prompt` 줄이 생겼고, `settings.json`이 Step 3에서 쓴 그대로다(Orca가 덮어쓰지 않았다). 실패: 줄이 없다, 또는 파일이 바뀌었다. 봇이 메일로 깬 턴에는 `UserPromptSubmit`이 돌지 않을 수 있으므로, 줄이 없으면 사용자에게 봇 채팅에 "안녕" 한 줄을 쳐 달라고 한 뒤 다시 본다. 두 경우를 따로 적는다. `PreCompact` 줄은 Task 8에서 본다.

### Task 6: M1 — 워커의 보고와 질문에 봇이 깨는가

**Files:**
- Create: `D:\Projects\harness-lab\_workspace\stage0\m1\`(봇이 쓰는 `log.md` 포함)

**Interfaces:**
- Consumes: `bot:Orchestrator`, Task 1의 저장소.
- Produces: 설계서 6.2 "대기" 줄의 답(봇이 스스로 깨는가, 백그라운드 대기가 필요한가).

- [ ] **Step 1: 봇에게 실험을 맡긴다**

본문 파일 `_workspace/stage0/m1/ask-1.md`:

```markdown
D:/Projects/harness-lab 에서 워커 둘을 띄운다. 둘 다 `orca orchestration worker-start --worktree new-child --repo path:D:/Projects/harness-lab --agent claude --model haiku`로 띄운다.
- 워커 A의 지시: "orca orchestration ask로 '색을 하나 정해 달라'고 묻는다. 답을 받으면 그 색을 worker_done 본문에 적어 보고한다."
- 워커 B의 지시: "바로 worker_done으로 '끝'이라고 보고한다."
띄운 뒤에는 대기 명령(check --wait, 백그라운드 명령)을 걸지 말고 턴을 끝낸다.
메시지를 받아 깰 때마다 D:/Projects/harness-lab/_workspace/stage0/m1/log.md 에 `<지금 시각> | <메시지 유형> | <보낸 Dispatch> | <어떻게 알게 됐나: 알림 문구 원문>` 한 줄을 덧붙인다.
워커 A의 질문에는 '파랑'이라고 reply 한다.
둘의 worker_done을 다 받으면 log.md 끝에 `끝`이라고 적는다.
```

Run: `orca orchestration send --to bot:Orchestrator --chat new --type handoff --subject "m1 워커 둘" --body-file D:/Projects/harness-lab/_workspace/stage0/m1/ask-1.md --json`

- [ ] **Step 2: 15분 기다리며 읽기만 한다**

Run: `orca worktree ps --since 30m`과 `cat D:/Projects/harness-lab/_workspace/stage0/m1/log.md`를 3분 간격으로 본다. 봇에게 재촉 메일을 보내지 않는다. 재촉이 봇을 깨우면 측정이 흐려진다.

- [ ] **Step 3: 판정한다**

통과: `log.md`에 `question` 한 줄, `worker_done` 두 줄, `끝`이 있고, 그 사이에 이 세션이나 사용자가 봇에게 보낸 것이 없다. 일부: 한 종류만 깼다. 실패: 15분 뒤에도 줄이 없다. 실패나 일부면 `orca orchestration inbox`로 그 Run의 메일이 도착은 했는지 보고, 봇에게 "지금 메일함을 확인해 달라"고 한 번 보내 그때는 받는지 적는다.

- [ ] **Step 4: 실패나 일부일 때만 — 백그라운드 대기로 받는지 본다**

같은 지시에서 "대기 명령을 걸지 말고" 줄을 "`orca orchestration check --wait --types \"worker_done,question,escalation\" --timeout-ms 900000 --json`을 백그라운드 명령으로 하나 걸고 턴을 끝낸다"로 바꿔 새 채팅으로 다시 보낸다(`ask-2.md`, 로그는 `log-2.md`).

- [ ] **Step 5: 한 번 더 돌린다**

Step 1~3을 새 채팅과 `log-b.md`로 되풀이한다. 두 번 다 같은 결과일 때만 그 판정을 적는다. 다르면 `일부(불안정)`로 적는다.

- [ ] **Step 6: 치운다**

봇이 만든 워크트리 넷(또는 여덟)을 `orca worktree list --json`에서 찾아 `orca worktree rm --worktree <선택자> --delete-branch --json`으로 지운다. 이 세션이나 봇이 이번 측정에서 만든 것만 지운다.

### Task 7: M4 — 봇이 프로젝트의 스킬과 스크립트를 쓰는가

**Files:**
- Create: `D:\Projects\harness-lab\_workspace\stage0\m4\`

**Interfaces:**
- Consumes: `bot:Orchestrator`, Task 1에서 깐 킷.
- Produces: 설계서 6.2 "봇이 프로젝트의 스킬을 쓰는 방법"에서 setup이 봇에 무엇을 남겨야 하는지.

- [ ] **Step 1: 안내 없이 시켜 본다**

Run: `orca orchestration send --to bot:Orchestrator --chat new --type question --subject "m4-1" --body "D:/Projects/harness-lab 프로젝트의 coordinator 스킬에서 '코디네이터가 쓰는 파일은 세 가지뿐이다' 아래의 세 줄을 그대로 옮겨 답한다. 그다음 그 프로젝트에서 node .claude/scripts/model-selection.mjs check 를 돌리고 종료 코드와 출력의 마지막 줄을 답한다. 스킬을 어떻게 찾았는지(스킬 도구, 파일 읽기, 못 찾음)도 적는다." --json`
Expected: 세 줄이 `template/.claude/skills/coordinator/SKILL.md`의 34~36행과 같고, 검사 명령의 종료 코드가 0이다.

- [ ] **Step 2: 봇의 스킬 목록에 프로젝트 스킬이 보이는지 묻는다**

Run: 같은 방법으로 `"지금 쓸 수 있는 스킬 목록에 coordinator, plan-orchestrate가 있는지 예/아니오로 답하고, 목록을 그대로 붙인다."`

- [ ] **Step 3: 판정을 적는다**

| 본 것 | 뜻 |
| --- | --- |
| Step 1이 되고 Step 2가 "예" | 봇이 프로젝트 스킬을 스스로 찾는다. setup은 저장소 경로만 남기면 된다 |
| Step 1이 되고 Step 2가 "아니오" | 봇은 파일로 읽어서만 쓴다. 스킬 도구로 호출되지 않으므로 압축 뒤 재주입(M6의 A)이 봇에는 적용되지 않는다. 설계서 6.2에 "봇 폴더에 스킬 포인터를 둔다"가 필요하다 |
| Step 1이 안 됨 | 봇이 프로젝트 폴더에서 명령을 못 돌린다. 막은 문구를 적는다 |

### Task 8: M3 — 봇 세션의 압축

**Files:**
- Create: `D:\Projects\harness-lab\_workspace\stage0\m3\`

**Interfaces:**
- Consumes: `bot:Orchestrator`, Task 5의 `PreCompact` 표식 훅, Task 6에서 쓴 채팅.
- Produces: 설계서 6.2 "phase 하나에 봇 채팅 하나"와 `compact-gate`를 봇에 걸 수 있는지.

- [ ] **Step 1: 봇 세션의 크기를 잰다**

Task 6을 돌린 봇 채팅의 세션 기록(`*.jsonl`)에서 마지막 assistant 항목의 `usage`(input, cache_read, cache_creation의 합)를 읽는다. 워커 둘의 왕복이 봇의 컨텍스트를 얼마나 늘렸는지 적는다.

- [ ] **Step 2: 그 채팅을 압축한다**

사용자에게 그 채팅에 `/compact`를 쳐 달라고 한다(봇 채팅에 슬래시 명령을 보내는 CLI 길이 확인되지 않았다). 사용자가 없으면 이 Task를 `미실행(사용자 필요)`으로 적는다.

- [ ] **Step 3: 압축 뒤에 묻는다**

Run: `orca orchestration send --to bot:Orchestrator --chat <그 채팅 id> --type question --subject "m3" --body "도구를 쓰지 말고 답한다. 아까 띄운 워커 둘의 Dispatch ID와 로그 파일 경로를 적는다. 모르면 모른다고 적는다." --json`(채팅 id는 `orca bot chats`에서 읽는다)

- [ ] **Step 4: 판정을 적는다**

적을 것: `lab-mark.log`에 `precompact` 줄이 생겼는가(봇에서 `PreCompact` 훅이 도는가, M2의 나머지 반), 압축 뒤 Dispatch ID와 경로를 답했는가, Step 1의 수치. 통과: 훅이 돌았고 둘 다 답했다. 일부: 훅은 돌았으나 답하지 못했다(설계서 6.2의 복구 절차와 재주입 훅이 꼭 필요하다는 뜻이다).

### Task 9: M9 — 유니티 워크트리 둘에서 명령줄 실행

사용자가 프로젝트를 지정하고 실행을 승인한 뒤에만 한다. 디스크와 시간이 들고 유니티 라이선스를 쓴다. 그 프로젝트에서 다른 세션이 유니티를 돌리고 있으면 시작하지 않는다.

**Files:**
- Create: 지정 프로젝트의 워크트리 둘(`lab-unity-1`, `lab-unity-2`). 끝나면 지운다
- Create: `D:\Projects\harness-lab\_workspace\stage0\m9\`

**Interfaces:**
- Consumes: 지정 프로젝트의 테스트 실행 명령. BlockBingo라면 `node .claude/scripts/unity-test.mjs <EditMode|PlayMode> [--filter <정규식>]`이고, 그 스크립트의 머리말에 따르면 PlayMode는 `-batchmode` 없이 창을 띄워 돌린다.
- Produces: 설계서 6.4의 게임 성향 완료 기준과 6.9의 풀 크기·슬롯 수에 넣을 수치.

- [ ] **Step 1: 사용자에게 묻는다**

묻는 것: 대상 프로젝트, 지금 그 프로젝트에서 유니티를 쓰는 세션이 있는지, 워크트리 둘을 만들어도 되는지(`Library` 둘이 새로 생긴다. 지정 프로젝트의 `Library` 크기를 `du -sh`로 재서 함께 알린다), 필터로 쓸 작은 테스트 클래스 이름 둘(EditMode 하나, PlayMode 하나).

- [ ] **Step 2: 워크트리 둘을 만들고 첫 임포트 시간을 잰다**

Run: `orca worktree create --name lab-unity-1 --repo path:<프로젝트> --branch node/m9/a --setup skip --json`, 같은 방법으로 `lab-unity-2`. 각 워크트리에서 EditMode 필터 테스트를 한 번씩, 차례로 돌린다.
Expected: 결과 JSON의 `ok`, `seconds`. 첫 실행의 `seconds`가 첫 임포트를 포함한 시간이다. 라이선스 오류가 나오면 그 문구를 적고 멈춘다.

- [ ] **Step 3: 다시 돌려 임포트가 없는 시간을 잰다**

각 워크트리에서 같은 명령을 한 번 더 돌린다. 두 번째 `seconds`가 다시 쓸 때의 시간이다.

- [ ] **Step 4: EditMode를 두 워크트리에서 같은 때에 돌린다**

두 명령을 백그라운드로 동시에 건다. Expected: 둘 다 `ok: true`. 각각의 `seconds`를 Step 3과 견준다.

- [ ] **Step 5: PlayMode를 차례로, 그다음 같은 때에 돌린다**

Expected: 차례로 돌릴 때 둘 다 `ok: true`. 같은 때에 돌릴 때의 결과(`ok`, `skipped`, `failed`)를 그대로 적는다. 창의 초점을 쓰는 테스트가 건너뛰어지거나 실패하면, 그것이 "워크트리가 달라도 PlayMode는 한 머신에서 하나씩만 돈다"의 근거다.

- [ ] **Step 6: 한 워크트리에서 에디터를 연 채 명령줄을 돌린다**

워크트리 1에서 에디터를 열어 두고(사용자가 연다) 워크트리 2에서 EditMode 필터를 돌린다. 그다음 워크트리 1에서 같은 명령을 돌린다.
Expected: 워크트리 2는 `ok: true`(다른 폴더의 에디터가 막지 않는다). 워크트리 1은 결과 XML 없이 끝난다(2.1에서 본 것과 같다).

- [ ] **Step 7: 판정을 적고 치운다**

적을 수치: 첫 임포트 시간, 다시 쓸 때의 시간, EditMode 동시 실행의 시간 비, PlayMode 동시 실행의 결과, Step 6의 두 결과, 워크트리 하나의 `Library` 크기. 통과: EditMode가 같은 때에 둘 다 돈다. PlayMode는 따로 판정한다. 끝에 두 워크트리를 `orca worktree rm --worktree <선택자> --delete-branch --json`으로 지우고 `git -C <프로젝트> worktree list`에 남지 않았는지 본다.

### Task 10: 결과 정리와 보고

**Files:**
- Modify: `docs/superpowers/specs/2026-11-30-stage0-results.md`

**Interfaces:**
- Consumes: Task 2~9의 판정.
- Produces: 사용자가 읽을 결과 표와, 설계서에서 고쳐야 할 절의 목록.

- [ ] **Step 1: 표를 채우고 측정마다 근거를 적는다**

판정 칸이 빈 행이 없어야 한다. 돌리지 못한 것은 `미실행(사유)`다.

- [ ] **Step 2: 설계서의 걸린 절을 판정과 잇는다**

| 측정 | 실패나 일부일 때 다시 쓸 절 |
| --- | --- |
| M1 | 6.2 대기. 가장 나쁘면 10절의 대안(봇은 창구만, 코디네이터 터미널을 따로 둔다) |
| M2 | 6.2 `compact-gate`, 6.11 봇 쪽 훅 |
| M3 | 6.2 phase 하나에 봇 채팅 하나, 압축에서 돌아왔을 때 |
| M4 | 6.2 봇이 프로젝트의 스킬을 쓰는 방법 |
| M5 | 6.4 역할 파일과 스킬에 무엇을 두나, 권한 |
| M6 | 6.4 압축을 견디는 세 겹, 6.11 재주입 훅 |
| M7 | 6.9 풀 |
| M9 | 6.4 구현 노드가 스스로 하는 확인(게임), 6.9 풀 크기와 슬롯 수 |

실패나 일부인 측정마다 "지금 문장", "고칠 문장", "근거"를 결과 문서에 쓴다. 설계서는 고치지 않는다.

- [ ] **Step 3: 실험이 남긴 것을 확인한다**

Run: `git -C D:/Projects/harness-lab status --short`, `git -C D:/Projects/harness-lab worktree list`, `orca worktree list --json`에서 `lab-`으로 시작하는 것, `git status --short`(킷 저장소)
Expected: 실험 저장소에 추적되지 않는 암호 파일이 없다. 킷 저장소에는 이 계획과 결과 문서, 설계서만 바뀌어 있다. 시험용 봇과 `harness-lab`을 지울지는 사용자에게 묻는다(1단계의 e2e에 다시 쓸 수 있다).

- [ ] **Step 4: 사용자에게 보고한다**

결과 표, 실패나 일부인 측정과 설계서를 고칠 제안, 미실행과 그 사유를 보고한다. 설계서를 고치는 것과 1단계의 계획을 쓰는 것은 그 답을 받은 뒤에 한다.
