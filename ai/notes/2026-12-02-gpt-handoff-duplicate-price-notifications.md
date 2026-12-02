# 인수인계: 동일 차량 가격변동 중복 알림 통합

작성자: gpt
날짜: 2026-12-02
대상: codex 또는 claudecode

## 프로젝트
- 경로: $HOME/Projects/sentinel-o-car
- 저장소: git@github.com:xmfldksl/sentinel-o-car.git
- 기준 branch: main
- 기준 main commit:
  80ee805428fd2310aa7f2c62ef0cb203077bb818
- 기존 작업 branch:
  review/2026-12-02-duplicate-price-notifications
- 작업 branch 확인 commit:
  045b8217f7fd805c51d6bc112b2bbc1e4068cbee

## 작업 목적
- 동일 차량의 복수 매물글에서 같은 가격변동이
  발생할 때 Telegram 알림을 한 건으로 통합
- 매물번호별 독립 가격 이력 관리 유지
- 기존 가격변동 오알림 방지 기능 유지

## 문제 현상
- 2026-12-02 동일 수집 회차에서 동일 차량의
  서로 다른 매물번호 2건에 가격 인하 발생
- 이전 가격 34,500,000원
- 변경 가격 33,500,000원
- 각각의 매물글에 대해 같은 내용의 알림 2건 발생
- 가격변동 자체는 정상이며 알림 중복이 문제
- 기존 매물번호별 가격 추적 방식은 수정하지 않음

## 확인된 원인
- src/runtime.mjs의 mergeProfileEvents가
  매물번호를 이벤트 병합 기준으로 사용
- 같은 차량의 동일 가격변동이라도
  매물번호가 다르면 별개 이벤트로 전송

## 확정 요구사항
- 가격 비교와 상태 저장은 기존 매물번호별 방식 유지
- 다음 조건을 모두 충족하는 가격변동 이벤트만 통합
  - 같은 수집 회차
  - 동일한 정규화 차량번호
  - 동일 가격변동 유형
  - 동일 이전 가격
  - 동일 변경 가격
  - 동일 판매방식
  - 동일 월 납입금 조건
  - 동일 기존 가격 조건 판정 문맥
  - 동일 Tesla 옵션 표시 문맥
- 차량번호 미확인 시 매물번호별 처리 유지
- 판매방식 미확인 등 동일성을 안전하게 확정할 수
  없는 경우 별개 알림 유지
- 이전 가격 또는 변경 가격이 다르면 별개 전송
- 비대표 매물글만 변경된 경우 해당 매물글 알림 유지
- 서로 다른 수집 회차의 이벤트는 통합하지 않음
- 기존 동일 매물번호의 프로필 간 병합 유지
- 신규·삭제·재등록·send_current 동작 유지

## Telegram 출력
- 기존 알림 머리말 및 매물 정보 유지
- 통합 대상 매물글이 2건 이상인 경우
  기존 링크 출력 부분을 다음 형식으로 변경

동일 가격변동 매물글 2건
https://fem.encar.com/cars/detail/90000001
https://fem.encar.com/cars/detail/90000002

- 모든 대상 매물글 링크 포함
- 동일 링크 중복 출력 금지
- 단일 매물글 알림은 기존 출력 형식 유지
- 병합 이벤트에 포함된 모든 stateTargets 보존
- 모든 대상 매물번호에 동일 Telegram message_id와
  전송 시각 기록
- Telegram 메시지 길이 제한 초과 가능성도 검토
- 차량번호 및 매물번호 하드코딩 금지

## 먼저 확인할 파일
- ai/CONTEXT.md
- ai/README.md
- ai/notes/2026-12-01-codex-report-listing-price-verification.md
- AGENTS.md
- README.md
- config.json
- local/README.md
- local/run.sh
- src/runtime.mjs
- src/lib.mjs
- src/index.mjs
- test/duplicate-price-notifications.test.mjs
- test/listing-price-history.test.mjs

## 작업 환경 및 안전 조치
- 현재 로컬 branch, HEAD, git status 확인
- origin 및 원격 최신 상태 확인
- 기존 미완료 변경이 있으면 임의 처리 금지
- 운영 launchd가 사용하는 저장소에서는
  작업 branch로 전환하거나 미검증 코드를 수정하지 않음
- 별도 Git worktree 또는 격리된 작업 사본에서 수정
- 기존 원격 작업 branch를 이어서 사용
- 운영 저장소의 main과 예약 실행 환경 유지
- 작업 사본에서 운영 .env.local 사용 금지

## 수정 전 검증
- 회사 환경에서 GitHub Actions로 재현 완료
- 신규 회귀 테스트 13개 중 10 pass, 3 fail
- 실패 항목:
  1. 동일 차량의 동일 가격 인하 병합
  2. 동일 차량의 동일 가격 인상 병합
  3. 복수 링크를 포함한 단일 알림 전송
- 세 항목 모두 실제 이벤트 2건, 기대값 1건
- 로컬 작업 사본에서도 동일 실패를 재현한 뒤 수정
- 기존 회귀 테스트 삭제 및 기대값 약화 금지

## 구현 방향
- src/runtime.mjs
  - 기존 mergeProfileEvents의 매물번호별 병합 유지
  - 기존 가격 충돌 경고 및 대표 선택 유지
  - 기존 병합 결과를 대상으로 가격변동 이벤트만
    차량 단위 추가 병합
  - normalizeVehicleNo 재사용
  - 통합 대상 매물번호 및 stateTargets 모두 보존
  - 조건 문맥이 충돌하는 이벤트는 통합하지 않음
- src/lib.mjs
  - formatTelegramMessage에 복수 매물글 링크 출력 추가
  - 기존 formatListingUrl의 URL 정규화 방식 재사용
  - 단일 링크 및 다른 종류의 알림 형식 유지
- src/index.mjs
  - 병합 이벤트의 복수 매물글 정보를
    formatTelegramMessage에 전달
  - 기존 stateTargets 기반 전송 이력 기록 유지
- 현재 구현을 읽고 최소 범위 수정
- 함수명·필드명·import 추측 금지
- 가격 비교·대표 매물 선정·상태 저장 구조 변경 금지

## 테스트 방법
- 수정 전 신규 회귀 테스트 실패 확인
- 수정 후 실행:
  node --test test/duplicate-price-notifications.test.mjs
- 기존 가격 이력 관련 테스트 실행:
  node --test test/listing-price-history.test.mjs
- 기대 결과: 관련 테스트 18개 통과
- 추가 검증:
  - 같은 차량의 동일 가격변동 병합
  - 서로 다른 판매방식 및 월 납입금 분리
  - 다른 가격 조건 및 Tesla 옵션 문맥 분리
  - 차량번호 미확인 시 분리
  - 동일 매물글의 복수 프로필 병합 유지
  - 복수 매물글 링크 중복 제거
  - 모든 대상의 가격 및 전송 이력 보존
  - 다음 수집 회차 중복 전송 없음
  - 다른 회차의 실제 가격변동 알림 유지
  - 기존 신규·삭제·재등록 이벤트 유지
- 필요한 추가 회귀 테스트 작성
- 전체 npm test 실행
- 기존 테스트 기준 예상 전체 269개
- 추가 테스트 작성 시 전체 건수 증가 허용
- 실패·skip·cancel 0개 확인
- git diff --check 실행

## 문서 및 임시 파일 정리
- README 영문·한글에 가격변동 알림 병합 기준 명시
- 매물번호별 가격 이력 관리 방식은 유지한다고 명시
- 버전 1.1.0 유지
- 전체 테스트 통과 후 임시 workflow 삭제
  .github/workflows/temporary-duplicate-price-test.yml
- 신규 회귀 테스트는 영구 유지

## 금지 작업
- 운영 상태 파일 초기화 또는 임의 변경
- 운영 저장소에서 미검증 코드 실행
- launchd 설정 변경 및 재설치
- launchctl kickstart
- local/run.sh 수동 실행
- npm run scrape 실행
- 실제 엔카 수집 및 Telegram 전송
- config.json 및 .env.local 변경
- 외부 패키지 추가
- 기존 테스트 삭제·skip·assertion 약화
- 무관한 리팩터링
- reset --hard 및 force push
- 비밀값·인증 URL·운영 상태 원문 기록

## Git 작업
- 코드·테스트·README 변경 commit
  fix: merge identical vehicle price notifications / 동일 차량의 가격변동 중복 알림 통합
- 임시 workflow 삭제 commit
  chore: remove temporary regression workflow / 임시 회귀 테스트 워크플로 삭제
- ai/ 문서는 별도 commit
  docs(ai): record duplicate notification fix / 중복 알림 수정 기록
- 작업 branch에 push
- main 병합 전 검토 가능한 상태로 준비
- 사용자 확인 없이 main 병합 및 운영 반영 금지

## 완료 시
- ai/templates/report.md 형식 사용
- ai/notes/2026-12-02-작성자-report-duplicate-price-notifications.md 작성
- ai/CONTEXT.md 50줄 이내 갱신
- ai/DECISIONS.md에 확정된 알림 병합 기준 추가
- 수정 전후 테스트 결과
- 변경 파일 및 핵심 diff
- 전체 테스트 및 diff 검사 결과
- branch, commit hash, push 여부
- 임시 workflow 삭제 여부
- 운영 환경 및 상태 파일 보존 여부
- 남은 제한사항 보고

실제로 수행하지 않은 작업은 완료로 보고하지 않는다.
