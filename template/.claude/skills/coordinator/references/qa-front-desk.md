# QA 창구의 절차

> 읽는 시점: QA 워크트리에서 연 세션이 QA 요청("QA 돌려", "이 결함만 재검")을 받았을 때. QA 창구는 코디네이터 스킬 본문을 로드하지 않고 이 파일만 읽는다. 대기와 중계는 [front-desk.md](front-desk.md)의 4절과 같다.

QA는 개발과 다른 폴더에서 돈다. QA 워크트리는 한 번 만들어 계속 쓰는 QA 전용 git 워크트리이고, 이 폴더의 세션이 QA의 창구다. 개발 폴더의 창구는 QA를 시작하지 않는다.

## 1. 처음 한 번: QA 워크트리 준비

개발 폴더의 창구가 사용자의 요청으로 한 번 한다. setup은 이 일을 하지 않는다.

1. 기준 브랜치의 끝 커밋을 브랜치 없이 여는 워크트리를 만든다. git은 같은 브랜치를 두 폴더에서 열 수 없다.

   ```text
   git fetch
   git worktree add --detach <QA 워크트리 경로> <원격 이름>/<기준 브랜치>
   ```

2. 그 폴더에서 `AGENTS.md`의 `## 명령`에 있는 설치 명령으로 의존성을 깐다.
3. git이 추적하지 않는 실행용 파일(환경 파일 등)이 필요하면 사용자에게 묻고, 승인한 것만 복사한다.
4. `node .claude/scripts/coordinator-settings.mjs generate`를 돌린다.
5. `_workspace/qa/qa-settings.json`을 쓴다. `_workspace/`는 git이 추적하지 않으므로 이 파일은 QA 워크트리에만 있다.

   ```json
   { "base": "<기준 브랜치>", "slots": 3, "standing": null }
   ```

   - `base`와 `slots`는 사용자에게 묻는다. 한 번 적으면 다시 묻지 않는다.
   - 사용자가 "QA 계획은 승인 없이 돌려도 된다"는 뜻을 분명히 말했을 때만 `standing`에 그 원문과 날짜를 적는다: `{ "response": "<원문 그대로>", "date": "<YYYY-MM-DD>" }`. 말하지 않았으면 `null`로 둔다. 창구가 짐작으로 채우지 않는다.

## 2. 시작

설정값이 있으면 사용자에게 되묻지 않고 아래 순서로 간다. 예약 도구가 보낸 요청도 같다.

1. **돌고 있는 QA가 있는지 본다.** 앞선 QA의 Run이 살아 있으면 시작하지 않고 그렇게 보고한다. QA 워크트리에서는 QA가 한 번에 하나만 돈다.
2. **기준을 연다.** 작업 트리가 깨끗한지 본 뒤 기준 브랜치를 받아 와 끝 커밋을 브랜치 없이 연다. 깨끗하지 않으면 멈추고 보고한다.

   ```text
   git status --short
   git fetch
   git checkout --detach <원격 이름>/<qa-settings.json의 base>
   ```

   의존성 목록 파일이 바뀌었으면 설치 명령을 다시 돌린다.
3. **범위를 잡는다.** 범위는 "지난 QA의 기준 커밋부터 이번 기준 커밋까지"다. 지난 QA의 기준 커밋은 `docs/09-testing/test-cases.md`의 `## QA 기록` 마지막 줄과 `_workspace/_run/`에 남은 지난 QA phase의 브리프(범위 칸) 가운데 더 늦은 것에서 읽는다. 지난 QA 결과 PR이 아직 머지되지 않았으면 브리프에만 있다. 지난 QA의 판정이 통과가 아니었어도 시작점은 그 QA의 기준 커밋이다. 기록이 하나도 없으면(첫 QA) 사용자에게 시작 커밋을 묻는다. 범위에 변경이 없으면 시작하지 않고 그렇게 보고한다.
4. **브리프를 쓴다.** phase 이름은 `<YYYY-MM-DD>-qa-<기준 커밋 앞 7자>`다. 양식 `docs/harness/templates/brief.md`에 요청 원문, 범위(시작 커밋, 기준 커밋), 버전명(범위의 마지막 PR이 단 것. 없으면 `없음`), 슬롯 수를 적는다. 접수 경로 칸에는 `QA`라고 적는다.
5. **기획을 맡긴다.** `product-manager`가 이번 QA의 백로그 항목("QA <범위>") 하나를 만들고 QA 계획과 DAG를 쓴다(`backlog-management`, `phase-planning`의 QA 계획 절). 설계 단계는 없다. 입력은 범위의 git 기록과 변경 내용, 그 범위에서 끝난 백로그 항목의 수락 기준, `AGENTS.md`의 명령이다. 개발 phase의 브리프, 계획, 구현 리포트는 넘기지 않는다.
6. **승인.** `qa-settings.json`의 `standing`이 있으면 사용자에게 묻지 않고 그 기록으로 승인한다.

   ```text
   node .claude/scripts/orca-launch.mjs review --version v1 --plan <계획.md> --dag <dag.json>
   node .claude/scripts/orca-launch.mjs approve --version v1 --plan <계획.md> --dag <dag.json> --review <해시> --standing _workspace/qa/qa-settings.json
   ```

   스크립트가 `사용자 승인 필요`로 거부하면(기록이 없다, 계획에 QA 작업 단위가 아닌 Task가 있다, 수정 회차가 있다) 계획을 고쳐서 넘기지 않는다. 승인 그림을 보여 주고 사용자의 답을 받아 `--response`로 승인한다(`plan-orchestrate`의 계획 승인 질문과 같다). 사용자가 없으면 거기서 멈추고 보고한다.
7. **코디네이터를 띄운다.** [front-desk.md](front-desk.md) 3절의 명령 그대로다. 코디네이터 spec의 "로드할 스킬"에 `coordinator`와 "QA phase: `references/qa-run.md`를 함께 읽는다"를 적는다.

## 3. 사람이 없을 때

예약으로 돌 때는 코디네이터의 `question`을 사용자에게 중계할 수 없다. "사용자가 없다. 그 질문이 걸린 검사만 `## 검증`에 `(참고) 미실행`으로 남기고 나머지를 진행한다"고 `reply`하고, 질문 원문을 브리프의 `## 사용자 결정`에 `답 대기`로 적는다. 승인이 필요한 명령(push, PR)의 `ask`에는 답하지 않고 사용자가 돌아올 때까지 둔다.

## 4. 끝

- `worker_done`을 받으면 `_workspace/_run/<phase>/report.md`를 읽고 사용자에게 보고한다. 판정, High 수, 격리된 테스트 수, 미실행과 그 사유, 답을 기다리는 질문을 담는다. 예약으로 돌았으면 사용자가 이 세션에 돌아왔을 때 보고한다.
- **QA 결과 PR.** 코디네이터가 기준 커밋에서 만든 브랜치에 커밋까지 해 둔다. 문서 커밋 하나, 회고가 하네스 파일을 고쳤으면 그 커밋 하나다. 제품 코드와 테스트 코드는 없다. 사용자가 승인하면 기준 브랜치의 끝을 받아 맞춘 뒤 push하고 PR을 연다. base는 `qa-settings.json`의 `base`다. `docs/backlog.md`가 충돌하면 사용자에게 묻는다.
- QA 리포트와 장부는 QA 워크트리의 `_workspace/`에 그대로 둔다. 지우지 않는다. 개발 쪽의 수정 Task가 여기서 재현 테스트를 찾는다.

## 5. 예약

키트는 예약 장치를 만들지 않는다. 사용자가 쓰는 예약 도구가 이 폴더의 세션에 "QA 돌려" 한 마디를 보내면 2절이 그대로 돈다. 예를 들어 Orca의 자동화나 운영체제의 예약 작업이 QA 워크트리 폴더에서 에이전트 세션에 그 문장을 넣는다.
