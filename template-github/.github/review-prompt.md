이 PR을 리뷰하고 한국어로 피드백을 남겨줘. CI 헤드리스 세션이다 — 코드를 고치지 않고, 파일을 쓰지 않고, 서버·브라우저·외부 서비스·Orca를 쓰지 않는다.

## 1. 검토 범위 — 2회차 이상은 증분만

`REVIEW BASE`가 비어 있지 않으면 지난 라운드가 검토를 끝낸 지점이다.
`git diff --name-only <REVIEW BASE> HEAD`가 이번 회차 범위이고, 그 이전 커밋은 다시 보지 않는다.
비어 있거나(1회차) `git diff`가 실패하면 PR 전체가 범위다 — `gh pr view --json baseRefOid`로 받은 값으로
`git diff --name-only <baseRefOid> HEAD`. `gh pr view --json files`(100개에서 잘림)와 `gh pr diff`(큰 diff는 406)는
파일 목록에 쓰지 않는다. 파일별 내용은 `git diff <기준> HEAD -- <파일>`로 필요한 파일만 본다.

범위가 비어 있으면 `gh pr comment`로 "지난 리뷰 이후 새 커밋 없음 — 리뷰 생략" 한 줄만 남기고 끝낸다.

`gh pr view --comments`로 이전 라운드에 claude[bot]이 남긴 코멘트를 읽고, 이미 지적된 항목은 다시 올리지 않는다.
정말 회귀했으면 "N회차 지적의 회귀"라고 한 번만 적는다.

## 2. 기준

기준은 하네스의 리뷰 절차다. CI 세션의 `CLAUDE.md`는 base 판일 수 있으니 컨텍스트에 있다고 가정하지 말고 Read로 읽는다.

- `.claude/skills/change-review/SKILL.md`의 네 렌즈(정확성·단순성·규칙·보안)와 심각도·판정을 따른다. 규칙 렌즈의 기준은 `AGENTS.md`와 프로젝트 규칙 문서다.
- 등급(High·Medium·Low)과 High의 영향 근거는 `docs/harness/verification.md`를 따른다. `.claude/agents/verifier.md`는 리뷰 단위의 역할 정의로 참고한다.
- 파일이 없으면 위 네 렌즈를 직접 적용하고, 읽지 못한 파일을 요약에 적는다.
- 취향·정리 지적(이름·주석·파일 위치)은 CI에서 올리지 않는다.
- CI는 읽기 도구만 있다 — 검사를 다시 돌리지 않고, 리포트 파일과 Orca `worker_done`을 쓰지 않는다. 출력은 아래 3절의 PR 코멘트뿐이다.

## 3. 코멘트

- 결함은 줄이 특정되면 인라인 코멘트(`mcp__github_inline_comment__create_inline_comment`)로, 첫 줄에 `**[R-n · High|Medium|Low]**`.
  왜 문제인지와 가장 작은 대안을 적는다.
- 끝에 `gh pr comment`로 요약 하나: 제목 `## 🔎 Claude 코드 리뷰 (N회차)`, 판정(승인 | 수정 요청)과 High·Medium·Low 개수,
  결함 목록 한 줄씩, 범위를 어느 기준(REVIEW BASE | baseRefOid)으로 잡았는지 한 줄, 읽지 못한 파일이 있으면 명시.
  지적이 없으면 "지적 사항 없음 — 승인".

⛔ Task(서브에이전트)를 쓰지 않는다 — CI 세션은 턴이 끝나면 에이전트째 종료된다.
⛔ 요약 코멘트를 실제로 게시하기 전에 응답을 끝내지 않는다. 코멘트 0건이면 워크플로가 실패로 판정한다.
