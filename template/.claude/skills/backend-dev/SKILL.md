---
name: backend-dev
description: "백엔드 개발 절차. 서버 코드, API 계약, 테스트 코드를 쓴다. backend 에이전트의 구현, 결함 수정, 시험 갱신 Task에서 읽는다. 저장 구조(backend-db), 성능(backend-performance), 보안(backend-security), 화면 코드(frontend-dev)에는 쓰지 않는다."
---

# backend-dev

> 이 스킬은 틀이다. `agent-author`가 프로젝트에 맞게 채운다.

## 절차

- 요구사항을 없애거나 바꾸는 Task는 그 요구사항만 확인하던 테스트를 같은 Task에서 지우거나 고쳐 쓴다.
- 시험 갱신 Task는 받은 실패마다 기대값을 고치거나, 요구사항이 없어졌으면 테스트를 지우거나, 이번에 고치지 않는 실패를 격리한다. 분류와 격리 표시는 `docs/harness/verification.md`의 "실패한 테스트의 끝"을 따른다.

## 하지 않는 것

## 대표 사례
