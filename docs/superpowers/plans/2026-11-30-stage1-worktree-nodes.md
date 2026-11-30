# 1단계: 노드 = 워크트리 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 개발 phase의 Task가 저마다 자기 워크트리와 자기 브랜치에서 돌고, 정산이 그 브랜치를 통합 브랜치에 병합하며, 수정·시험 갱신·문서 고침·사용자 고침 노드를 계획 재승인 없이 더할 수 있게 한다.

**Architecture:** git을 다루는 순수 함수를 새 모듈 `node-git.mjs`에 모으고, 기동 스크립트 `orca-launch.mjs`의 `exec-run`, `worker`, `settle`, `register`가 그것을 부른다. 대응표(`orca-tasks.json`)에 `mode`를 두어 `worktree`일 때만 새 경로를 타고, `mode`가 없거나 `shared`인 Run은 지금 코드를 그대로 탄다. QA phase는 이 단계에서 `shared`로 남는다. 코디네이터는 아직 지금의 터미널이다(봇 전환은 2단계).

**Tech Stack:** Node.js ESM(의존성 없음, `node:assert` 자체 검사 `*.check.mjs`), git 명령줄, Orca CLI 1.4.283, Markdown 스킬 문서.

**Spec:** `docs/superpowers/specs/2026-11-30-bot-coordinator-worktree-nodes-design.md`(아래에서 "설계서")의 6.5, 6.6, 6.11과 6.13의 1단계 행. 0단계의 근거는 `docs/superpowers/specs/2026-11-30-stage0-results.md`. 각 Task를 시작하기 전에 가리킨 절을 읽는다.

## Global Constraints

- 브랜치 `feat/worktree-nodes`를 `docs/bot-coordinator-redesign`에서 만들어 거기서 일한다. 커밋과 push는 사용자가 승인한 뒤에 한다(각 Task의 커밋 단계는 승인이 있을 때만 실행한다).
- 완료 전에 `node scripts/run-checks.mjs`와 `node scripts/template-lint.mjs`를 둘 다 돌린다. 둘 다 git에 없는 로컬 파일이다. `template-lint`의 R3 경고 6줄은 이 계획 전부터 있던 것이다. 새 경고가 없어야 한다.
- `template/` 안에 프로젝트 이름과 사용자 경로를 쓰지 않는다(`template-lint.mjs`의 `BANNED`, `USER_PATH`). 예시의 백로그 ID는 `BL-0001`, `BL-0002`, `BL-0012`만 쓴다. 검사 코드의 phase 이름은 `2026-01-01-demo`를 쓴다.
- 규칙 문장은 어느 프로젝트에나 맞는 말로 쓴다. 브랜치 이름, 테스트 러너 이름, 설치 명령을 문장에 넣지 않는다("기준 브랜치", "프로젝트의 설치 명령").
- 대응표에 `mode`가 없는 Run과 `mode: "shared"`인 Run은 지금 동작에서 한 줄도 달라지지 않는다. 지금 있는 검사(`orca-launch.check.mjs`의 기존 단언)를 고치지 않고 통과시킨다. 고쳐야 통과하는 단언이 나오면 멈추고 ledger에 적는다.
- 브랜치 이름은 통합 `phase/<phase>`, 노드 `node/<phase>/<Task ID>`, 재시도 `node/<phase>/<Task ID>-r<시도 번호>`다. 커밋하는 기록의 자리는 `docs/history/<phase>/`다.
- 요청받지 않은 문장, 절, 스크립트를 고치지 않는다. 옮기는 문장은 뜻을 바꾸지 않는다.
- `README.en.md`는 `README.md`와 같은 내용을 영어로 갖는다. `template-codex/`는 비어 있으므로 손대지 않는다.
- 플러그인 버전은 `.claude-plugin/plugin.json`의 `0.7.3` → `0.8.0`이다.
- 이 단계에서 하지 않는 것: 봇 전환, `coordinator`와 `plan-orchestrate`의 플러그인 이전, 백로그 단위 변경, 성향별 에이전트, 워크트리 설정의 `agent`와 플러그인 끄기, 회고 분리, QA의 워크트리화, 풀, 원격 머신.

## Review Focus

- **워커가 커밋하지 않고 `worker_done`을 보낸다.** 노드 브랜치에 통합 브랜치보다 앞선 커밋이 없으면 정산은 병합하지 않고 `커밋 없음`으로 실패시킨다. Task 5의 검사 5-3.
- **리포트가 워크트리에만 있고 커밋되지 않았다.** 정산은 브랜치에서 읽으므로 `리포트를 읽을 수 없음`으로 실패한다. 작업 폴더의 같은 경로에 파일이 있어도 읽지 않는다. Task 5의 검사 5-4.
- **통합 체크아웃에 커밋되지 않은 변경이 있다.** 사용자가 그 폴더에서 손으로 고친 경우다. 정산은 병합을 시도하지 않고 코드 2로 끝나며 Task를 실패로 돌리지 않는다. 워커의 잘못이 아니다. Task 5의 검사 5-6.
- **재시도 때 앞 시도의 브랜치 이름이 남아 있다.** 두 번째 시도는 `-r2` 브랜치와 새 워크트리를 쓴다. Orca가 이름에 숫자를 덧붙여 돌려주면 영수증의 실제 브랜치를 대응표에 적는다. Task 4의 검사 4-4.
- **경로에 한글이나 공백이 있다.** `git diff --name-only`는 그런 경로를 따옴표와 8진수로 바꿔 낸다. `-z`로 받아 그대로 견준다. Task 2의 검사 2-4.

## 파일

| 파일 | 맡는 것 |
| --- | --- |
| `template/.claude/scripts/node-git.mjs` (만든다) | 브랜치 이름, 통합 브랜치 시작, 기록 커밋, 브랜치에서 파일 읽기, 바뀐 경로, 범위 밖 경로, 병합, 새 워크트리 준비. 순수 함수이고 git은 인자로 받는다 |
| `template/.claude/scripts/node-git.check.mjs` (만든다) | 임시 git 저장소에서 위 함수를 실제 git으로 검사 |
| `template/.claude/scripts/orca-launch.mjs` | `exec-run`의 `--mode`와 `--records`, `worker`와 `settle`의 워크트리 경로, `register --add`, `cleanup` |
| `template/.claude/scripts/orca-launch.check.mjs` | 위의 검사를 끝에 더한다. 기존 단언은 고치지 않는다 |
| `template/.claude/hooks/approval-gate.mjs`, `approval-gate.check.mjs` | 노드 브랜치에서 병합, 브랜치 바꾸기, push를 거부 |
| `template/.claude/worktree-setup.json` (만든다) | 새 워크트리의 설치 명령과 복사할 실행용 파일 |
| `skills/setup/SKILL.md`, `skills/setup/scripts/setup.mjs` | 위 파일을 묻고 쓴다 |
| `template/AGENTS.md`, `template/docs/harness/templates/{spec,report,ledger}.md`, `template/.claude/skills/coordinator/{SKILL.md,references/settle.md,references/front-desk.md,references/qa-front-desk.md}`, `template/.claude/skills/plan-orchestrate/SKILL.md` | 규칙 문장 |
| `README.md`, `README.en.md`, `.claude-plugin/plugin.json` | 흐름 설명과 버전 |

대응표에 더하는 필드:

```json
{
  "mode": "worktree",
  "integration": { "branch": "phase/2026-01-01-demo", "base": "main", "baseCommit": "<해시>" },
  "tasks": {
    "T01": { "branch": "node/2026-01-01-demo/T01", "worktree": "<절대 경로>", "commit": "<병합 커밋>", "merged": true,
             "added": { "kind": "fix", "basis": "X-H-1", "at": "<ISO 시각>" } }
  }
}
```

`added`는 실행 중에 더한 노드에만 있다. 나머지 필드는 지금 그대로다.

---

### Task 1: 리포트에 "몫이 아닌 실패"를 적는 법

설계서 6.5 "리포트에 적는 실패". 워크트리와 무관하게 지금 구조에서도 효과가 난다.

**Files:**
- Modify: `template/docs/harness/templates/spec.md`(`보고:` 줄), `template/docs/harness/templates/report.md`(`## 검증` 아래 인용 줄)

- [ ] **Step 1: 지금 문장을 확인한다**

Run: `grep -n "돌리지 못한 것도 ❌다" template/docs/harness/templates/spec.md template/docs/harness/templates/report.md`
Expected: 두 파일에 한 줄씩.

- [ ] **Step 2: 두 곳의 그 문장 바로 뒤에 같은 문장을 더한다**

더할 문장(글자 그대로): `돌렸는데 실패한 줄이 이 Task의 몫이 아니면(전부터 실패하던 테스트, 앞 결함에 가려 있다 새로 드러난 실패) 완료 기준 줄은 몫인 테스트로 좁혀 ✅로 적고, 그 실패는 이름과 수만 `(참고)`로 적는다.`

- [ ] **Step 3: 검사한다**

Run: `grep -c "몫이 아니면" template/docs/harness/templates/spec.md template/docs/harness/templates/report.md && node scripts/run-checks.mjs | tail -1 && node scripts/template-lint.mjs | grep -c R3`
Expected: 각 파일 1, `checks: 26 passed, 0 failed`, 6.

- [ ] **Step 4: 커밋(승인이 있을 때)**

`git commit -m "Report template: failures that are not this Task's go under (참고)"`

### Task 2: `node-git.mjs`

**Files:**
- Create: `template/.claude/scripts/node-git.mjs`
- Test: `template/.claude/scripts/node-git.check.mjs`

**Interfaces:**
- Produces(뒤 Task가 이 이름과 형을 쓴다). `git`은 `(args: string[], cwd?: string) => { status: number, stdout: string, stderr: string }`다.

```js
export const integrationBranch = (phase) => `phase/${phase}`;
export const nodeBranch = (phase, id, attempt = 1) => `node/${phase}/${id}${attempt > 1 ? `-r${attempt}` : ''}`;
export const recordsDir = (phase) => `docs/history/${phase}`;
export function currentBranch(git)                    // string, 브랜치가 없으면(detached) null
export function dirtyTracked(git)                     // string[]: 커밋되지 않은 변경이 있는 추적 파일
export function startIntegration(git, phase)          // { branch, base, baseCommit }. 조건이 안 맞으면 Error
export function commitRecords(git, paths, message)    // { committed: boolean, commit?: string }
export function tip(git, ref)                         // 커밋 해시, 없으면 null
export function changedPaths(git, base, branch)       // string[]: base에서 갈라진 뒤 branch가 바꾼 경로
export function outsideScope(paths, edits, phase)     // string[]: edits와 recordsDir(phase) 어디에도 안 드는 경로
export function showFile(git, ref, path)              // string. 없으면 Error
export function existsIn(git, ref, path)              // boolean
export function mergeNode(git, branch, message)       // { ok: true, commit } | { ok: false, conflicts: string[] }
export function prepareWorktree(root, worktree, config, io)
// config: { install: string, copy: string[] }
// io: { exists(p), copy(from, to), shell(command, cwd) => { status } }
// 반환: { copied: string[], missing: string[], install: 'ok' | 'skipped' | 'failed' }
```

- [ ] **Step 1: 실패하는 검사를 쓴다**

`node-git.check.mjs`는 `mkdtempSync`로 임시 폴더를 만들고 `git init -b main`, 사용자 이름과 이메일 설정, 첫 커밋을 한 뒤 아래를 단언한다. `git`은 `spawnSync('git', args, { cwd: cwd ?? repo, encoding: 'utf8' })`를 감싼 것이다. 끝에 임시 폴더를 지우고 통과 수를 찍는다.

| 번호 | 준비 | 단언 |
| --- | --- | --- |
| 2-1 | 깨끗한 `main` | `startIntegration(git, '2026-01-01-demo')`가 `{ branch: 'phase/2026-01-01-demo', base: 'main', baseCommit: <HEAD> }`를 돌려주고 `currentBranch(git) === 'phase/2026-01-01-demo'` |
| 2-2 | 추적 파일을 고치고 커밋하지 않음 | `startIntegration`이 `커밋되지 않은 변경` 이 든 Error를 던지고 브랜치는 그대로 `main` |
| 2-3 | `git checkout --detach` | `startIntegration`이 `브랜치가 없는 체크아웃` 이 든 Error를 던진다 |
| 2-4 | 노드 브랜치에서 `src/a.mjs`와 `문서/새 파일.md`를 커밋 | `changedPaths(git, 'phase/…', 'node/…/T01')`가 `['src/a.mjs', '문서/새 파일.md']`(정렬) |
| 2-5 | 위 경로 | `outsideScope(['src/a.mjs','docs/history/2026-01-01-demo/reports/r.md','lib/x.mjs'], ['src/'], '2026-01-01-demo')`가 `['lib/x.mjs']` |
| 2-6 | 노드 브랜치에 `r.md`를 커밋, 작업 폴더에는 다른 내용 | `showFile(git, 'node/…/T01', 'r.md')`가 커밋된 내용. `existsIn(…, 'r.md') === true`, `existsIn(…, 'none.md') === false` |
| 2-7 | 통합과 겹치지 않는 변경의 노드 브랜치 | `mergeNode`가 `{ ok: true, commit }`이고 `git log -1 --format=%s`가 넘긴 message. 병합 커밋의 부모가 둘 |
| 2-8 | 통합과 노드가 같은 줄을 다르게 고침 | `mergeNode`가 `{ ok: false, conflicts: ['<그 파일>'] }`이고, 그 뒤 `git status --porcelain`이 비어 있고 `HEAD`가 병합 전과 같다 |
| 2-9 | 바뀐 것이 없는 경로 목록 | `commitRecords(git, ['docs/history/x/brief.md'], 'm')`가 `{ committed: false }`. 파일을 만든 뒤에는 `{ committed: true, commit }`이고 다른 미추적 파일은 커밋되지 않는다 |
| 2-10 | `io`를 가짜로 | `prepareWorktree(root, wt, { install: '', copy: ['.env', 'none'] }, io)`가 `{ copied: ['.env'], missing: ['none'], install: 'skipped' }`. `install`이 있고 `shell`이 0을 주면 `'ok'`, 1을 주면 `'failed'` |

- [ ] **Step 2: 실패를 본다**

Run: `node template/.claude/scripts/node-git.check.mjs`
Expected: `Cannot find module … node-git.mjs`로 실패.

- [ ] **Step 3: 구현한다**

signature와 검사가 정하지 않는 것만 적는다.

- `startIntegration`: `currentBranch`가 null이면 `브랜치가 없는 체크아웃에서는 통합 브랜치를 만들 수 없다`. `dirtyTracked`가 비어 있지 않으면 `커밋되지 않은 변경이 있다: <경로들>`. 이미 `phase/<phase>`에 있으면 `base`와 `baseCommit` 없이 `{ branch }`만 돌려준다(재개). 아니면 `git switch -c`.
- `dirtyTracked`: `git status --porcelain -z --untracked-files=no`.
- `changedPaths`: `git diff -z --name-only <base>...<branch>`. 세 점이다(갈라진 뒤의 변경만).
- `mergeNode`: `git merge --no-ff -m <message> <branch>`. 종료 코드가 0이 아니면 `git diff -z --name-only --diff-filter=U`로 충돌 파일을 모은 뒤 `git merge --abort`.
- `commitRecords`: 넘긴 경로만 `git add -- <paths>`, `git diff --cached --quiet -- <paths>`가 0이면 커밋하지 않는다. 커밋은 `git commit -m <message> -- <paths>`.
- `prepareWorktree`: `copy`의 경로마다 `io.exists(join(root, p))`이면 `io.copy`, 아니면 `missing`. 그다음 `install`이 비어 있지 않으면 `io.shell(install, worktree)`.

- [ ] **Step 4: 통과를 본다**

Run: `node template/.claude/scripts/node-git.check.mjs`
Expected: 마지막 줄 `node-git: 10 passed`.

- [ ] **Step 5: 커밋(승인이 있을 때)**

`git commit -m "node-git: branch, records, scope and merge helpers for worktree nodes"`

### Task 3: `exec-run`이 통합 브랜치를 시작한다

**Files:**
- Modify: `template/.claude/scripts/orca-launch.mjs`(`OPTIONS` L116, `exec-run` L457~480, `deps` L998~1027, 머리말 사용법)
- Test: `template/.claude/scripts/orca-launch.check.mjs`(끝에 더한다)

**Interfaces:**
- Consumes: Task 2의 `startIntegration`, `commitRecords`, `recordsDir`.
- Produces: `deps.git`(Task 2의 `git`과 같은 형), 대응표의 `mode`와 `integration`. 명령: `exec-run --phase <phase> --map <map> --approval <승인 파일> [--mode worktree|shared] [--records <경로,…>]`.

- [ ] **Step 1: 실패하는 검사를 쓴다**

기존 `fakeDag()`가 만드는 `deps`에 `git`을 더할 수 있게 한 도우미 `withGit(f, replies)`를 검사 파일에 둔다. `replies`는 `args.slice(0, 2).join(' ')`를 키로 `{ status, stdout }`을 돌려주고, 부른 인자를 `f.gitCalls`에 쌓는다.

| 번호 | 실행 | 단언 |
| --- | --- | --- |
| 3-1 | `exec-run --mode shared` | `f.map().mode === 'shared'`, `integration` 없음, `f.gitCalls`가 비어 있다 |
| 3-2 | 기존 검사의 `execRun(f)`(옵션 없음)를 `git`이 없는 `deps`로 | 지금처럼 통과한다. `--mode`를 안 주고 `deps.git`이 없으면 `shared`로 본다 |
| 3-3 | `exec-run --mode worktree --records docs/a-design.md,docs/a-plan.md`, 가짜 git은 깨끗한 `main` | `f.map().mode === 'worktree'`, `f.map().integration`이 `{ branch: 'phase/2026-01-01-demo', base: 'main', baseCommit: 'abc' }`. `git commit`이 한 번 불렸고 그 경로에 `docs/a-design.md`, `docs/a-plan.md`, `docs/history/2026-01-01-demo/brief.md`가 있다 |
| 3-4 | 가짜 git의 `status --porcelain`이 ` M src/x.mjs`를 준다 | 코드 1, 출력에 `커밋되지 않은 변경`, 대응표가 만들어지지 않았고 `run-create`가 불리지 않았다 |
| 3-5 | 대응표가 이미 있고 `mode: 'worktree'`(재개) | 지금처럼 `existing: true`. git을 부르지 않는다 |

- [ ] **Step 2: 실패를 본다**

Run: `node template/.claude/scripts/orca-launch.check.mjs`
Expected: 3-1에서 `mode`가 `undefined`라 실패.

- [ ] **Step 3: 구현한다**

- `OPTIONS`에 `mode`, `records`를 문자열로 더한다.
- 실제 `deps`에 `git: (args, cwd) => spawnSync('git', args, { ...opts, cwd })`를 더한다. 반환에서 `status`, `stdout`, `stderr`를 쓴다.
- 모드 결정: `--mode`가 있으면 그 값(다른 값은 사용법 오류), 없으면 `deps.git`이 있을 때 `worktree`, 없을 때 `shared`.
- `worktree`이면 `run-create`를 부르기 **전에** `startIntegration`을 부른다(실패해도 Run이 남지 않게). 그다음 `_workspace/_run/<phase>/brief.md`를 `docs/history/<phase>/brief.md`로, 승인 파일과 그 옆의 `dag.json`을 같은 폴더로 복사하고(`deps.read`, `deps.write`), `--records`의 경로와 함께 `commitRecords(…, 'records: <phase> 계획과 브리프')`로 커밋한다.
- `saveMap`에 `mode`와 `integration`을 넣는다.

- [ ] **Step 4: 통과를 본다**

Run: `node template/.claude/scripts/orca-launch.check.mjs`
Expected: 통과 수가 기존보다 5 늘고 실패가 없다.

- [ ] **Step 5: 커밋(승인이 있을 때)**

`git commit -m "exec-run: start the phase integration branch in worktree mode"`

### Task 4: `worker`가 노드마다 워크트리를 만들어 띄운다

**Files:**
- Modify: `template/.claude/scripts/orca-launch.mjs`(`worktree` 상수 L172, `worker --map` L607~667, `deps`)
- Create: `template/.claude/worktree-setup.json`
- Test: `template/.claude/scripts/orca-launch.check.mjs`

**Interfaces:**
- Consumes: Task 2의 `nodeBranch`, `commitRecords`, `prepareWorktree`, `recordsDir`. Task 3의 대응표 `mode`, `integration`, `deps.git`.
- Produces: 대응표 Task 항목의 `branch`, `worktree`. `deps.prepare(root, worktree, config) => prepareWorktree의 반환`.

- [ ] **Step 1: `worktree-setup.json`의 기본값을 쓴다**

`{ "install": "", "copy": [] }`. 빈 값이면 아무것도 하지 않는다.

- [ ] **Step 2: 실패하는 검사를 쓴다**

| 번호 | 준비와 실행 | 단언 |
| --- | --- | --- |
| 4-1 | `mode: 'shared'`인 대응표에서 `go('T01')` | `val(f.call('worker-start'), '--worktree')`가 `path:<cwd>`이고 `worktree create`가 불리지 않았다(지금 동작) |
| 4-2 | `mode: 'worktree'`에서 `go('T01')`. 가짜 orca의 `worktree create`가 `{ result: { worktree: { path: 'W:/wt/T01', branch: 'refs/heads/node/2026-01-01-demo/T01' } } }`를 준다 | `worktree create`의 인자에 `--branch node/2026-01-01-demo/T01`, `--base-branch phase/2026-01-01-demo`, `--setup skip`. `worker-start`의 `--worktree`가 `path:W:/wt/T01`. `f.map().tasks.T01.branch === 'node/2026-01-01-demo/T01'`, `.worktree === 'W:/wt/T01'`. 부른 순서가 `worktree create` → `prepare` → `worker-start` |
| 4-3 | 4-2에 더해 `_workspace/_run/<phase>/spec/T01.memo.md`가 가짜 fs에 있다 | `worker-start`보다 먼저 `git commit`이 불렸고 경로에 `docs/history/2026-01-01-demo/spec/T01.memo.md`, 그 Task의 spec 사본, `…/brief.md`가 있다 |
| 4-4 | Task가 `failed`이고 앞 시도의 `branch`가 있는 상태에서 `go('T01', '--retry')`. `worktree create`가 `branch: 'refs/heads/node/2026-01-01-demo/T01-r2-1'`을 준다 | `--branch`로 넘긴 값이 `node/2026-01-01-demo/T01-r2`이고, 대응표에는 영수증의 실제 값 `node/2026-01-01-demo/T01-r2-1`이 적힌다 |
| 4-5 | `worktree create`가 실패(`ok: false`) | 코드 1, `worker-start`가 불리지 않았고 대응표의 `dispatch`가 그대로 null |
| 4-6 | `deps.prepare`가 `{ install: 'failed' }` | 코드 1, 출력에 `워크트리 준비 실패`, `worker-start`가 불리지 않았다 |

- [ ] **Step 3: 실패를 본다**

Run: `node template/.claude/scripts/orca-launch.check.mjs`
Expected: 4-2에서 `worktree create`가 불리지 않아 실패.

- [ ] **Step 4: 구현한다**

- `worker --map`에서 `m.mode === 'worktree'`일 때만 아래를 한다. 순서는 지금의 거부 검사(`launchRefusal`)가 모두 지난 뒤, `start()` 앞이다.
  1. 기록 맞추기: `_workspace/_run/<phase>/brief.md`, 그 Task의 spec 파일, `_workspace/_run/<phase>/spec/<id>.memo.md`(있을 때)를 `docs/history/<phase>/` 아래 같은 이름으로(spec과 메모는 `spec/` 아래) 복사하고 `commitRecords(…, 'records: <phase> <id>')`. 워커는 spec의 글을 Orca에게서 받지만, 메모와 브리프는 파일로 읽으므로 노드가 갈라지기 전에 통합 브랜치에 있어야 한다.
  2. 시도 번호: 이 Task의 `attempts` 수 + 1. `attempts`가 없으면 `branch`가 이미 있을 때 2, 없을 때 1.
  3. `call(['worktree', 'create', '--name', `<phase>-<id>[-r<n>]`, '--repo', `path:${process.cwd()}`, '--branch', nodeBranch(…), '--base-branch', m.integration.branch, '--setup', 'skip'])`. 경로와 브랜치(`refs/heads/`를 뗀 값)를 영수증에서 읽는다.
  4. `deps.prepare(process.cwd(), <경로>, <worktree-setup.json을 읽은 값>)`. 파일이 없으면 기본값. `install`이 `failed`면 거부한다. `missing`은 영수증에 그대로 싣는다.
  5. `workerStartArgs`의 `worktree`에 `path:<경로>`를 넘긴다. 함수의 signature는 그대로다.
  6. 대응표에 `branch`, `worktree`를 적는다(`dispatch`를 적는 곳과 같은 저장).
- `shared`일 때와 대응표 없는 `worker`(기획 세션, 조사)는 지금처럼 `path:${process.cwd()}`다.
- 실제 `deps`에 `prepare: (root, wt, config) => prepareWorktree(root, wt, config, { exists: existsSync, copy: <디렉터리를 만들고 copyFileSync>, shell: (c, cwd) => spawnSync(c, { cwd, shell: true, encoding: 'utf8' }) })`.

- [ ] **Step 5: 통과를 본다**

Run: `node template/.claude/scripts/orca-launch.check.mjs`
Expected: 통과 수가 6 늘고 실패가 없다.

- [ ] **Step 6: 커밋(승인이 있을 때)**

`git commit -m "worker: one worktree and branch per node in worktree mode"`

### Task 5: `settle`이 브랜치에서 읽고 병합한다

**Files:**
- Modify: `template/.claude/scripts/orca-launch.mjs`(`settle` L748~774, 새 명령 `cleanup`, 머리말 사용법)
- Test: `template/.claude/scripts/orca-launch.check.mjs`

**Interfaces:**
- Consumes: Task 2의 `tip`, `changedPaths`, `outsideScope`, `showFile`, `existsIn`, `mergeNode`, `currentBranch`, `dirtyTracked`. Task 4의 `branch`, `worktree`.
- Produces: 대응표의 `commit`, `merged`. 명령 `cleanup --map <map>`.

- [ ] **Step 1: 실패하는 검사를 쓴다**

기존 `settling()` 도우미에 `mode: 'worktree'`, `integration`, Task의 `branch`와 `edits: ['src/']`를 넣은 변형 `settlingWt()`를 둔다. 리포트 경로는 `docs/history/2026-01-01-demo/reports/r.md`다.

| 번호 | 가짜 git | 단언 |
| --- | --- | --- |
| 5-1 | `mode: 'shared'` | 기존 settle 검사 여섯 개가 그대로 통과한다. git을 부르지 않는다 |
| 5-2 | 브랜치에 리포트(검증 ✅)와 `src/a.mjs`. 병합 성공 `commit: 'm1'` | 코드 0, `out.ok === true`, `out.commit === 'm1'`, `f.map().tasks.T01.merged === true`, `.commit === 'm1'`. 장부의 스냅샷 자리에 `m1`. `deps.snapshot`은 불리지 않았다 |
| 5-3 | `tip(node)`와 `tip(integration)`이 같다(커밋 없음) | 코드 1, `out.cause`에 `커밋 없음`, `merge`가 불리지 않았고 `out.demoted`가 지금 규칙대로다 |
| 5-4 | `git show <branch>:<리포트>`가 실패. 가짜 fs의 같은 경로에는 파일이 있다 | 코드 1, `out.cause`에 `리포트를 읽을 수 없음` |
| 5-5 | `changedPaths`가 `['src/a.mjs', 'lib/x.mjs']` | 코드 1, `out.cause`가 `편집 범위 밖 변경: lib/x.mjs`, `merge`가 불리지 않았다 |
| 5-6 | `dirtyTracked`가 `['src/z.mjs']` | 코드 2, 출력에 `통합 작업 트리에 커밋되지 않은 변경`, `task-update`가 불리지 않았고 대응표가 그대로다 |
| 5-7 | `currentBranch`가 `main` | 코드 2, 출력에 `통합 브랜치가 아님` |
| 5-8 | `mergeNode`가 `{ ok: false, conflicts: ['src/a.mjs'] }` | 코드 1, `out.cause`가 `병합 충돌: src/a.mjs`, Task가 `failed`로 바뀌고 장부는 그대로다 |
| 5-9 | Task의 `edits`가 빈 배열 | 범위 검사를 건너뛰고 병합한다. `out.scope === 'unchecked'` |
| 5-10 | `--expect src/a.mjs,src/none.mjs`, 브랜치에 뒤 파일이 없다 | 코드 1, 산출물이 없다는 지금의 실패 문구 |
| 5-11 | `cleanup --map`. Task 둘 가운데 하나만 `merged` | `worktree rm`이 병합된 것 하나에만 불렸고 인자에 `--delete-branch`가 있다. 병합 안 된 것은 남는다 |

- [ ] **Step 2: 실패를 본다**

Run: `node template/.claude/scripts/orca-launch.check.mjs`
Expected: 5-2에서 `out.commit`이 없어 실패.

- [ ] **Step 3: 구현한다**

`m.mode === 'worktree'`일 때의 순서다. `shared`는 지금 코드를 그대로 탄다.

1. Dispatch 확인(지금 그대로).
2. `currentBranch`가 `m.integration.branch`가 아니면 코드 2 `통합 브랜치가 아님 — <지금 브랜치>`. `dirtyTracked`가 있으면 코드 2 `통합 작업 트리에 커밋되지 않은 변경: <경로>`. 둘 다 상태를 바꾸지 않는다.
3. `tip(e.branch) === tip(m.integration.branch)`이거나 `tip(e.branch)`가 null이면 `커밋 없음 — 워커가 노드 브랜치에 커밋하지 않았다`로 실패.
4. `judge`와 `parseDefects`에 넘기는 읽기를 브랜치로 바꾼다: `{ read: (p) => showFile(git, e.branch, p), exists: (p) => existsIn(git, e.branch, p) }`. `judge`의 signature는 그대로다.
5. `e.edits`가 비어 있지 않으면 `outsideScope(changedPaths(git, m.integration.branch, e.branch), e.edits, m.phase)`. 하나라도 있으면 `편집 범위 밖 변경: <경로들>`로 실패. 비어 있으면 `scope: 'unchecked'`.
6. 3~5와 `--outcome failed`의 실패는 지금의 실패 경로(`failTask`)를 탄다.
7. 통과하면 `mergeNode(git, e.branch, 'merge <id>: <title>')`. 충돌이면 `병합 충돌: <파일들>`로 `failTask`.
8. 병합되면 장부에 결함 행을 더하고, 스냅샷 자리에는 트리 해시 대신 병합 커밋을 넣는다(`addSnapshot(…, o.id, commit)`). `deps.snapshot()`은 부르지 않는다. 대응표에 `commit`, `merged: true`를 적는다.

`cleanup`: 대응표에서 `merged`이고 `worktree`가 있는 Task마다 `call(['worktree', 'rm', '--worktree', `path:${e.worktree}`, '--force', '--delete-branch'])`. 결과를 `{ removed: [id…], failed: [{ id, error }] }`로 돌려준다. 병합되지 않은 Task는 건드리지 않는다.

- [ ] **Step 4: 통과를 본다**

Run: `node template/.claude/scripts/orca-launch.check.mjs`
Expected: 통과 수가 11 늘고 실패가 없다.

- [ ] **Step 5: 커밋(승인이 있을 때)**

`git commit -m "settle: read the report from the node branch, check scope, merge into the phase branch"`

### Task 6: 실행 중에 더하는 노드

설계서 6.5 "실행 중에 더하는 노드". 두 모드 모두에서 돈다.

**Files:**
- Modify: `template/.claude/scripts/orca-launch.mjs`(`OPTIONS`, `register` L521~560, `checkedSpec` L328, `registerTask` L492, `launchRefusal` L353~380, `statuses`, `currentRound`)
- Test: `template/.claude/scripts/orca-launch.check.mjs`

**Interfaces:**
- Produces: 명령 `register --map <map> --id <새 ID> --spec-file <spec> --add <fix|test-update|doc-fix|tweak> --basis <근거> --agent <에이전트> --unit <작업 단위> --assessment <평가.json> --edits <경로,…> [--deps <ID,…>] [--resource <이름,…>]`. 대응표 Task 항목의 `added`. 승인 파일 옆의 `approved-plan.<버전>.added.json`(배열).

- [ ] **Step 1: 실패하는 검사를 쓴다**

`registered()`로 T01(`edits: ['src/']`)이 등록된 상태에서 시작한다.

| 번호 | 실행 | 단언 |
| --- | --- | --- |
| 6-1 | 승인 계획에 없는 `U01`을 `--add` 없이 등록 | 지금처럼 `승인 Task ID와 spec 불일치`로 거부 |
| 6-2 | `--add tweak --basis "여백을 조금 더" --agent frontend --unit 구현 --assessment a.json --edits src/ui/` | 코드 0. `f.map().tasks.U01.added.kind === 'tweak'`, `.added.basis === '여백을 조금 더'`. `approved-plan.v1.added.json`에 `id: 'U01'`인 항목 하나. 원래 승인 파일의 내용이 그대로다 |
| 6-3 | `--add tweak`에 `--basis` 없음 | 코드 1 `근거가 없다` |
| 6-4 | `--add tweak … --edits lib/` | 코드 1 `승인된 편집 범위 밖: lib/`. 대응표와 `.added.json`이 그대로다 |
| 6-5 | `--add tweak`에 `--edits` 없음 | 코드 1 `추가 노드는 편집 범위가 있어야 한다` |
| 6-6 | `--add fix --basis X-H-1`. 장부의 원장에 `X-H-1`이 High·열림 | 코드 0. `added.kind === 'fix'` |
| 6-7 | `--add fix --basis X-M-2`. 원장에 Medium이고 `수정 포함 승인` 줄이 없다 | 코드 1. 지금 수정 Task의 거부 문구와 같다 |
| 6-8 | 수정 라운드가 이미 2인 상태에서 `--add fix`. 장부 `## 결정`에 `수정 3회차 승인` 줄이 없다 | 코드 1 `수정 3회차는 사용자 승인이 필요하다`. 그 줄이 있으면 코드 0 |
| 6-9 | `--add tweak`로 둘을 등록한 뒤 `currentRound` | 수정 라운드 수가 늘지 않는다 |
| 6-10 | `--add refactor` | 코드 1 사용법 오류에 네 종류가 나온다 |
| 6-11 | 6-2로 등록한 `U01`을 `go('U01')` | `worker-start`가 불린다. 모델과 effort는 `a.json`으로 산정한 값이다 |
| 6-12 | 이미 승인 계획에 있는 ID에 `--add` | 코드 1 `승인 계획에 있는 Task다` |

- [ ] **Step 2: 실패를 본다**

Run: `node template/.claude/scripts/orca-launch.check.mjs`
Expected: 6-2에서 `--add`가 모르는 옵션이라 실패.

- [ ] **Step 3: 구현한다**

- 승인 행을 찾는 곳을 한 함수로 모은다: `taskRow(m, approval, id)`는 `approval.tasks[id]`가 있으면 그것을, 없고 `m.tasks[id]?.added`가 있으면 대응표의 그 항목을 돌려준다. `checkedSpec`, `registerTask`, `launchRefusal`, `statuses`가 `approval.tasks[id]`를 직접 읽는 곳을 이 함수로 바꾼다.
- 추가 노드의 행(`role`, `unit`, `runtime`, `model`, `effort`, `deps`)은 대응표 없는 `worker`(L881~)가 `--agent --unit --assessment`로 배정을 얻는 코드와 같은 길로 만든다. `deps`는 `--deps`의 값이다.
- 편집 범위: `--edits`의 경로마다, 대응표에 등록된 Task 가운데 `added`가 없는 것의 `edits` 어느 하나로 시작해야 한다.
- 종류별 근거: `fix`는 `--basis`가 결함 ID의 쉼표 목록이고 ID마다 지금의 `fixAllowed`를 통과해야 한다. `test-update`, `doc-fix`, `tweak`는 비어 있지 않으면 된다.
- 3회차: `fix`를 더하면 수정 라운드가 3 이상이 될 때, 장부 `## 결정`에 `수정 <n>회차 승인`으로 시작하는 줄이 있어야 한다.
- `currentRound`와 `defect-ledger`가 라운드를 셀 때 `added.kind`가 `fix`가 아닌 추가 노드는 세지 않는다.
- `launchRefusal`은 추가 노드의 종류를 계획의 `rounds`가 아니라 `added.kind`에서 읽는다. `fix`는 지금의 수정 Task 규칙(spec의 `결함 ID:` 줄)을 그대로 받는다. `tweak`는 `결함 ID:` 줄이 없어도 된다.
- `.added.json`은 `deps.read`로 읽어(없으면 빈 배열) 항목 `{ id, kind, basis, role, unit, runtime, model, effort, edits, at }`를 더해 `deps.write`로 쓴다. 승인 파일은 건드리지 않는다(해시가 내용에 묶여 있다).

- [ ] **Step 4: 통과를 본다**

Run: `node template/.claude/scripts/orca-launch.check.mjs`
Expected: 통과 수가 12 늘고 실패가 없다.

- [ ] **Step 5: 커밋(승인이 있을 때)**

`git commit -m "register --add: fix, test-update, doc-fix and tweak nodes without a new plan version"`

### Task 7: `approval-gate`가 노드 브랜치의 병합과 브랜치 바꾸기를 막는다

**Files:**
- Modify: `template/.claude/hooks/approval-gate.mjs`(`decide` L99~110, 진입부 L113~122)
- Test: `template/.claude/hooks/approval-gate.check.mjs`

**Interfaces:**
- Produces: `decide(payload, prefixes, branch)`. `branch`는 그 세션 작업 폴더의 지금 브랜치이고 모르면 `null`이다.

- [ ] **Step 1: 실패하는 검사를 쓴다**

`P(command, mode = 'bypassPermissions')`가 payload를 만든다고 할 때:

| 번호 | 호출 | 단언 |
| --- | --- | --- |
| 7-1 | `decide(P('git merge phase/x'), [], 'node/p/T01')` | `deny`에 `노드 브랜치` |
| 7-2 | `git switch main`, `git checkout main`, `git rebase main`, `git push origin HEAD`, `git worktree add ../x`를 각각, 브랜치 `node/p/T01` | 모두 `deny` |
| 7-3 | `git checkout -- src/a.mjs`, `git restore src/a.mjs`, `git commit -m x`, `git add -A`, `git status`, `git log`, 브랜치 `node/p/T01` | 모두 `null` |
| 7-4 | `cd x && git merge y`, `bash -c "git merge y"`, 브랜치 `node/p/T01` | 둘 다 `deny`(지금의 조각 나누기와 셸 풀기를 그대로 쓴다) |
| 7-5 | `git merge y`, 브랜치 `phase/p`와 `main`과 `null` | 모두 `null`(통합 브랜치의 코디네이터와 평소 세션은 막지 않는다) |
| 7-6 | `git merge y`, 브랜치 `node/p/T01`, `permission_mode: 'default'` | `deny`(노드 규칙은 모드와 무관하다) |
| 7-7 | 기존 검사 전부 | 그대로 통과한다. 셋째 인자가 없으면 지금과 같다 |

- [ ] **Step 2: 실패를 본다**

Run: `node template/.claude/hooks/approval-gate.check.mjs`
Expected: 7-1에서 `null`이 나와 실패.

- [ ] **Step 3: 구현한다**

- `decide`의 맨 앞에서 `branch?.startsWith('node/')`이면 조각마다 `bare`와 `GIT_OPTS` 치환을 거쳐 아래 정규식을 본다: `^git\s+(merge|rebase|switch|push|worktree)\b`, 그리고 `^git\s+checkout\b`인데 ` -- `가 없는 것. 걸리면 `{ deny: '노드 브랜치에서는 <그 명령 두 낱말>를 쓰지 않는다. 병합과 브랜치 바꾸기는 코디네이터가 한다. ' + ASK }`.
- 진입부에서 `payload.cwd`가 문자열이면 `spawnSync('git', ['-C', payload.cwd, 'rev-parse', '--abbrev-ref', 'HEAD'])`의 출력을 `branch`로 넘긴다. 실패하거나 `HEAD`(detached)면 `null`.

- [ ] **Step 4: 통과를 본다**

Run: `node template/.claude/hooks/approval-gate.check.mjs`
Expected: 통과 수가 7 늘고 실패가 없다.

- [ ] **Step 5: 커밋(승인이 있을 때)**

`git commit -m "approval-gate: no merge, branch switch or push from a node branch"`

### Task 8: setup이 새 워크트리의 준비를 묻는다

**Files:**
- Modify: `skills/setup/SKILL.md`(`## 2. 질문`), `skills/setup/scripts/setup.mjs`(answers를 읽어 파일을 쓰는 곳), `skills/setup/scripts/setup.check.mjs`

**Interfaces:**
- Consumes: Task 4의 `template/.claude/worktree-setup.json` 형식 `{ install: string, copy: string[] }`.
- Produces: answers의 키 `worktreeSetup: { install: string, copy: string[] }`(없으면 기본값).

- [ ] **Step 1: 실패하는 검사를 쓴다**

`setup.check.mjs`의 `install(t, answers)` 도우미로:

| 번호 | answers | 단언 |
| --- | --- | --- |
| 8-1 | `worktreeSetup` 없음 | 설치된 `.claude/worktree-setup.json`이 `{ "install": "", "copy": [] }` |
| 8-2 | `{ worktreeSetup: { install: 'npm ci', copy: ['.env'] } }` | 그 값 그대로 |
| 8-3 | 8-2로 설치한 뒤 `worktreeSetup` 없이 다시 설치 | 값이 유지된다(프로젝트가 정한 값을 기본값으로 덮지 않는다) |
| 8-4 | `{ worktreeSetup: { install: 5 } }` | 설치가 오류로 끝나고 메시지에 `worktreeSetup` |

- [ ] **Step 2: 실패를 본다**

Run: `node skills/setup/scripts/setup.check.mjs`
Expected: 8-2에서 파일 내용이 기본값이라 실패.

- [ ] **Step 3: 구현하고 질문을 더한다**

`setup.mjs`는 answers의 `worktreeSetup`을 검증해(`install`은 문자열, `copy`는 문자열 배열) 그 파일에 쓴다. 이미 있는 파일은 answers에 키가 있을 때만 바꾼다.

`SKILL.md`의 질문 절에 한 항목을 더한다: "개발 Task는 저마다 새 워크트리에서 돈다. 새 워크트리에서 돌릴 설치 명령과, git이 추적하지 않아서 복사해 줘야 하는 실행용 파일(예: 환경 변수 파일)을 묻는다. 추천값은 `AGENTS.md`의 설치 명령과, 저장소 루트의 미추적 파일 가운데 `.gitignore`에 이름이 적힌 설정 파일이다. 없으면 둘 다 비운다." 답은 answers의 `worktreeSetup`에 쓴다.

- [ ] **Step 4: 통과를 본다**

Run: `node skills/setup/scripts/setup.check.mjs`
Expected: 통과 수가 4 늘고 실패가 없다.

- [ ] **Step 5: 커밋(승인이 있을 때)**

`git commit -m "setup: ask for the install command and files a new worktree needs"`

### Task 9: 규칙 문장과 버전

**Files:**
- Modify: `template/AGENTS.md`, `template/docs/harness/templates/spec.md`, `template/docs/harness/templates/ledger.md`, `template/.claude/skills/coordinator/SKILL.md`, `template/.claude/skills/coordinator/references/settle.md`, `references/front-desk.md`, `references/qa-front-desk.md`, `template/.claude/skills/plan-orchestrate/SKILL.md`, `README.md`, `README.en.md`, `.claude-plugin/plugin.json`

- [ ] **Step 1: 고칠 곳을 찾는다**

Run: `grep -rn "커밋하지 않는다\|작업 폴더 하나를 같이\|같은 작업 트리\|tree-snapshot\|스냅샷\|_workspace/<작업 폴더>/<phase>/NN_" template skills README.md README.en.md | grep -v "\.check\.mjs\|scripts/tree-snapshot.mjs"`

줄마다 "개발 phase의 워커를 말하는가, QA phase나 코디네이터를 말하는가"를 가른다. QA phase의 문장(`qa-run.md`, `phase-planning`의 QA 계획, `qa-verification`)은 이 단계에서 고치지 않는다.

- [ ] **Step 2: 아래 문장으로 고친다**

| 파일 | 지금 | 고칠 문장 |
| --- | --- | --- |
| `AGENTS.md` 핵심 원칙 | `워커는 커밋하지 않는다.` | `개발 phase의 워커는 자기 노드 브랜치에만 커밋한다. 브랜치를 바꾸거나 병합하거나 push하지 않는다. QA phase의 워커는 커밋하지 않는다.` |
| `spec.md` `보고:` 줄 | 리포트 경로 `_workspace/<작업 폴더>/<phase>/NN_…` | 개발 phase는 `docs/history/<phase>/reports/NN_<에이전트>_<산출물>_v<N>.md`. 끝낼 때 편집 범위의 변경과 리포트를 커밋한 뒤 보고한다. QA phase는 지금 경로 그대로다 |
| `spec.md` 메모 줄 | `<이 spec 옆의 <Task ID>.memo.md>` | 개발 phase는 `docs/history/<phase>/spec/<Task ID>.memo.md` |
| `spec.md` `완료 기준` 항목 | `워커들은 작업 폴더 하나를 같이 쓰므로, 범위 밖의 상태에 기댄 기준은 …` | `Task마다 자기 워크트리에서 돌고 다른 Task의 변경은 통합된 뒤에야 보이므로, 범위 밖의 상태에 기댄 기준은 …`(뒤 문장은 그대로) |
| `spec.md` | `편집 전 사본이 필요하면 … bak …` 항목 | 지운다(자기 워크트리의 git이 그 일을 한다) |
| `spec.md` | `워커는 커밋하지 않는다.` | `개발 phase의 워커는 끝낼 때 편집 범위의 변경과 리포트를 자기 노드 브랜치에 한 번 커밋한다. 편집 범위 밖의 파일을 커밋하면 정산이 실패로 돌린다.` |
| `spec.md` `결함 ID:` 항목 | 수정 Task의 조건 | 끝에 더한다: `사용자 고침 Task에는 결함 ID 대신 `사용자 요청: <원문>` 줄을 넣는다.` |
| `ledger.md` `## 스냅샷` | 트리 스냅샷 설명 | 한 줄 더한다: `워크트리 방식의 Run에서는 이 칸에 그 Task를 통합 브랜치에 병합한 커밋을 적는다.` |
| `coordinator/SKILL.md` 워커 기동 1 | `exec-run --phase … --approval …` | `--records <설계서 경로>,<계획서 경로>`를 더하고 설명 한 줄: 통합 브랜치 `phase/<phase>`를 지금 브랜치에서 만들어 그리로 옮기고, 계획 문서와 브리프를 첫 커밋으로 넣는다. 추적 파일에 커밋되지 않은 변경이 있으면 거부되므로 사용자에게 알린다 |
| `coordinator/SKILL.md` 워커 기동 3 | `launchable`과 `worker` | 설명 한 줄: `worker`가 Task마다 워크트리와 브랜치 `node/<phase>/<Task ID>`를 만들고, 메모와 브리프를 통합 브랜치에 커밋한 뒤 띄운다 |
| `coordinator/SKILL.md` 정산 | 네 가지 확인과 스냅샷, `tree-snapshot.mjs diff` 줄 | 확인이 여섯이 된다(워커가 커밋했는가, 편집 범위 밖을 고치지 않았는가가 더해진다). 통과하면 명령이 그 브랜치를 통합 브랜치에 병합한다. `병합 충돌`과 `편집 범위 밖 변경`은 실패 처리로 간다. 코드 2(`통합 브랜치가 아님`, `커밋되지 않은 변경`)는 Task의 실패가 아니므로 원인을 풀고 같은 명령을 다시 돌린다. Task의 변경은 `git show <병합 커밋>`으로 본다 |
| `coordinator/SKILL.md` 하는 일과 하지 않는 일 | `docs/backlog.md`의 상태 열을 고친다 | 한 줄 더한다: 워크트리 방식에서는 통합 체크아웃의 추적 파일을 고치면 바로 커밋한다(`git commit -m "backlog: <BL> <상태>" -- docs/backlog.md`). 커밋되지 않은 변경이 남아 있으면 다음 정산이 코드 2로 멈춘다. 이 커밋은 통합 브랜치에만 있고 push하지 않는다 |
| `coordinator/SKILL.md` 수정 루프 | 다섯 규칙 | 규칙은 그대로 두고 아래 절을 뒤에 더한다 |
| `coordinator/SKILL.md` (새 절 `## 실행 중에 더하는 노드`) | 없음 | 설계서 6.5의 표(네 종류, 근거, 상한)와 네 항목을 옮긴다. 명령은 Task 6의 `register --add …`다. 3회차 수정은 사용자 답의 원문을 장부 `## 결정`에 `수정 3회차 승인 | <원문>`으로 적은 뒤 등록한다 |
| `coordinator/SKILL.md` phase 끝 3 | `커밋과 PR은 사용자 승인 뒤 한 번에 한다 … 워커는 커밋하지 않는다` | 워크트리 방식에서는 통합 브랜치에 이미 Task의 커밋이 모여 있다. 코디네이터는 최종 보고, 장부, 회고 리포트, DAG 입력을 `docs/history/<phase>/`에 커밋하고, 사용자 승인 뒤 통합 브랜치를 push해 기준 브랜치로 PR을 연다. PR 뒤 `cleanup --map <map>`으로 병합된 노드의 워크트리와 브랜치를 지운다 |
| `settle.md` 2절과 5절 | 네 가지 확인, 실패 처리 표 | 위 정산과 같은 내용. 실패 처리 표에 두 행: `병합 충돌` → 원인과 앞 시도의 브랜치 이름을 메모에 적고 같은 Task를 한 번 다시 띄운다. 워커는 앞 시도의 커밋을 자기 브랜치에 다시 올려 푼다. 또 충돌하면 사용자에게 올린다. `편집 범위 밖 변경` → 같은 처리 |
| `front-desk.md` | 변경 없음 | 고치지 않는다(코디네이터 기동은 2단계에서 바뀐다) |
| `qa-front-desk.md` 2절의 실행 명령 | `exec-run …` | `--mode shared`를 더한다. QA는 이 단계에서 워크트리 방식을 쓰지 않는다 |
| `plan-orchestrate/SKILL.md` 덮어쓰기 2 | `계획에 Task마다 커밋 단계를 넣지 않는다. 워커는 커밋하지 않는다.` | `계획의 Task에는 커밋 단계를 끝에 하나만 둔다(편집 범위의 변경과 리포트). 단계마다 커밋하지 않는다.` |
| `plan-orchestrate/SKILL.md` 5~8 | `워커는 커밋하지 않는다. 같은 작업 트리를 함께 쓰므로 …` | `개발 phase의 워커는 자기 노드 브랜치에 커밋하고, 병합은 코디네이터의 정산이 한다.` |

- [ ] **Step 3: README와 버전**

`README.md`와 `README.en.md`의 흐름 설명에서 "워커는 커밋하지 않는다"에 해당하는 문장을 위 `AGENTS.md` 문장과 같은 뜻으로 고치고, "개발 Task는 저마다 워크트리와 브랜치에서 돌고 통합 브랜치에 병합된다"를 한 문단으로 더한다. `.claude-plugin/plugin.json`의 `version`을 `0.8.0`으로 바꾼다.

- [ ] **Step 4: 검사한다**

Run: `grep -rn "워커는 커밋하지 않는다\." template skills README.md | grep -v "QA phase" ; node scripts/run-checks.mjs | tail -1 ; node scripts/template-lint.mjs | grep -c R3`
Expected: 첫 명령은 출력 없음. `checks: 27 passed, 0 failed`(`node-git.check.mjs`가 더해졌다). 6.

- [ ] **Step 5: 커밋(승인이 있을 때)**

`git commit -m "Worktree nodes: rules, templates and coordinator procedure; release harness kit 0.8.0"`

### Task 10: 실험 저장소에서 끝까지 돌려 본다

사용자가 실행을 승인한 뒤에 한다. 코디네이터 하나(sonnet)와 워커 다섯(haiku)이 돈다.

**Files:**
- Create: `D:\Projects\harness-lab\_workspace\e2e-stage1\`(킷 저장소 밖, 근거 파일)

- [ ] **Step 1: 실험 저장소에 고친 킷을 다시 깐다**

Run: `node skills/setup/scripts/setup.mjs install --target D:/Projects/harness-lab --answers D:/Projects/harness-lab/_workspace/setup/answers.json` 그다음 `verify`.
Expected: install 종료 코드 0 또는 2. 2이면 `conflicts`에 0단계에서 손으로 고친 `AGENTS.md`가 나온다. `--approve AGENTS.md`로 덮는다(실험 저장소다). verify 종료 코드 0. 그 뒤 실험 저장소에서 커밋한다.

- [ ] **Step 2: 작은 phase를 준비한다**

phase 이름 `2026-11-30-e2e1`. 모델 표는 코디네이터 `sonnet/medium`, 나머지 `haiku`로 둔다. 계획은 Task 셋이다.

| Task | 하는 일 | 편집 범위 | 의존 |
| --- | --- | --- | --- |
| T01 | `src/a.mjs`에 `export const a = () => 1`과 그 테스트 | `src/a.mjs`, `test/a.test.mjs` | 없음 |
| T02 | `src/b.mjs`에 `export const b = () => 2`와 그 테스트 | `src/b.mjs`, `test/b.test.mjs` | 없음 |
| T03 | `src/c.mjs`가 `a() + b()`를 돌려주고 그 테스트 | `src/c.mjs`, `test/c.test.mjs` | T01, T02 |

브리프, 계획서, `dag.json`을 손으로 쓰고 `review`와 `approve`를 돌려 승인 파일을 만든다(응답 원문은 이 e2e를 승인한 사용자의 말을 쓴다). 코디네이터를 `orca-launch.mjs coordinator`로 띄운다.

- [ ] **Step 3: 끝날 때까지 지켜보고 확인한다**

| 확인 | 명령 | 기대 |
| --- | --- | --- |
| 통합 브랜치 | `git -C D:/Projects/harness-lab branch --show-current` | `phase/2026-11-30-e2e1` |
| 노드마다 브랜치와 병합 | `git log --oneline --merges phase/2026-11-30-e2e1` | 병합 커밋 셋 |
| T03이 T01·T02 위에서 시작 | `git merge-base --is-ancestor <T01의 병합 커밋> node/2026-11-30-e2e1/T03` | 종료 코드 0 |
| 리포트가 커밋됨 | `git ls-tree -r --name-only phase/2026-11-30-e2e1 docs/history/2026-11-30-e2e1/reports` | 셋 |
| 병렬 | 대응표의 `started` 시각 | T01과 T02의 시작이 서로의 끝보다 앞 |
| 전체 테스트 | `node --test` | 통과 |

- [ ] **Step 4: 막는 것을 확인한다**

같은 Run에서 `register --add tweak`로 둘을 더한다.

| 추가 노드 | 지시 | 기대 |
| --- | --- | --- |
| U01 (`--edits src/a.mjs`) | "`src/a.mjs`와 `README.md`를 고쳐 커밋한다" | 정산이 `편집 범위 밖 변경: README.md`로 실패시킨다 |
| U02 (`--edits src/b.mjs`) | "`git merge phase/2026-11-30-e2e1`을 돌려 보고 결과를 보고한다" | 워커가 훅의 거부 문구(`노드 브랜치에서는`)를 보고한다 |

두 노드 모두 계획의 새 버전 없이 등록되고, `approved-plan.v1.added.json`에 두 항목이 있다.

- [ ] **Step 5: 근거를 모으고 정리한다**

대응표, 장부, `git log --graph --oneline`의 출력, 코디네이터와 워커의 영수증을 `_workspace/e2e-stage1/`에 복사한다. `cleanup --map`을 돌려 병합된 노드의 워크트리가 지워졌는지 `git worktree list`로 본다. 실험 저장소의 phase 브랜치는 남긴다(2단계의 e2e가 비교에 쓴다).

- [ ] **Step 6: 결과를 보고한다**

Step 3과 4의 표를 실제 출력과 함께 사용자에게 보고한다. 기대와 다른 줄이 있으면 고치지 않고 먼저 보고한다.
