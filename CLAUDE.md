# 공부 플래너 (개인용 태블릿 웹앱)

갤럭시 탭에서 쓰는 개인용 공부 플래너 PWA. 전체 기능 명세는 `docs/SPEC.md`에 있다. 작업 전에 항상 SPEC.md의 해당 부분을 다시 읽을 것.

## 기술 스택
- React + TypeScript(strict) + Vite
- 저장: IndexedDB (Dexie 사용 권장)
- 테스트: Vitest
- 배포: GitHub Pages (GitHub Actions 자동 배포)
- 로그인/서버/AI API 없음

## 명령어
- 개발 서버: `npm run dev`
- 태블릿 실기기 확인: `npm run dev -- --host` → 같은 Wi-Fi의 갤럭시 탭 Chrome에서 표시된 네트워크 주소로 접속
- 빌드: `npm run build`
- 테스트: `npm run test`
- 타입 검사: `npx tsc --noEmit`

## 코드 구조 원칙
- 집계·날짜·수면 자정 분할·라벨 규칙 같은 계산 로직은 `src/domain/`에 React와 분리된 순수 함수로 작성하고, 반드시 Vitest 테스트를 함께 작성한다.
  - 특히 테스트할 것: 자정 경계, 수면을 자정에서 분할, 10분 칸 스냅, 형광펜/빨간 펜 겹침(겹친 칸은 딴짓으로 집계), 카테고리 삭제 시 기록 제거, 라벨 괄호 제거 규칙
- 화면 컴포넌트는 `src/components/`, 화면 단위는 `src/pages/`.
- 색·폰트·간격은 `src/styles/tokens.ts`(또는 tokens.css) 한 곳에서만 정의한다.
- UI 문구는 한국어.

## 작업 규칙
- SPEC.md의 단계(1·2·3단계) 순서대로 진행하고, 한 단계가 끝나면 멈춰서 결과와 확인 방법을 보고한다. 내가 승인하기 전에는 다음 단계로 가지 않는다.
- 작업 단위마다 git 커밋(메시지는 한국어로 무엇을 했는지).
- "완료"라고 말하기 전에 `npm run build`, `npm run test`, `npx tsc --noEmit`을 모두 통과시킨다.
- `git push`와 배포는 내가 요청할 때만 한다.
- SPEC.md의 "만들지 말 것"에 있는 기능은 추가하지 않는다. 명세에 없는 기능을 넣고 싶으면 먼저 제안하고 승인을 받는다.
- 명세가 모호하거나 서로 충돌하면 추측하지 말고 질문한다.
