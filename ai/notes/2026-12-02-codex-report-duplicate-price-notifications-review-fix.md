# 보고: 원본 정보 충돌 시 차량 가격변동 알림 추가 병합 방지

작성자: codex
날짜: 2026-12-02
대상: ai/notes/2026-12-02-gpt-review-duplicate-price-notifications.md

## 확인된 원인

- 매물번호별 프로필 병합이 대표를 고른 후 그 대표만으로 `getVehiclePriceMergeSignature`를 계산했다. 같은 매물의 다른 프로필에 있던 충돌·미확인 정보가 소실돼 다른 매물번호와 잘못 추가 병합될 수 있었다.
- 기준 commit `0d1f680a25270076bc273d4ab226027c13e95a93`에서 추가 회귀 10개 중 9개가 잘못된 병합을 재현했다(실제 1건 / 기대 2건). 정상 병합을 확인하는 추가 1개는 통과했다.

## 변경 파일

- `src/runtime.mjs`: 원본 이벤트별 추가 병합 signature를 기존 프로필 그룹 키에 따라 별도 Map에 누적한다.
- `test/duplicate-price-notifications.test.mjs`: 회귀 테스트 10개와 공통 검증 helper를 추가한다. 기존 파일 내용은 바이트 단위로 그대로 유지하고 끝에만 추가했다.
- `README.md`: 영문·한글에 원본 기여자 전체를 기준으로 충돌·미확인 그룹을 제외함을 명시한다.
- `ai/notes/2026-12-02-gpt-review-duplicate-price-notifications.md`: 사용자 제공 리뷰를 review 템플릿에 맞춰 기록한다.
- 이 보고서, `ai/CONTEXT.md`, `ai/DECISIONS.md`: 보완 결과와 확정 기준을 기록한다. 기존 보고서·리뷰 요청서·인수인계는 수정하지 않는다.

## 수정 내용

- 각 원본 이벤트를 기존 방식으로 정규화한 직후, 대표를 선정하기 전에 `getVehiclePriceMergeSignature`를 계산한다.
- 그룹의 첫 signature를 저장하고 이후 원본과 다르면 `null`로 고정한다. 원본 정보가 미확인이어서 `null`인 경우도 같은 방식으로 추가 병합에서 제외한다. 이후 정상 이벤트나 새 대표가 와도 제외 상태를 해제하지 않는다.
- 차량 단위 병합은 최종 대표의 signature를 다시 계산하지 않고 원본 전체의 합의 결과를 사용한다.
- Map은 한 호출에만 존재하며 이벤트 반환값·상태 파일·상태 schema에 새 필드를 추가하지 않는다. 기존 매물번호별 프로필 병합, 대표 우선순위, 가격/Tesla 충돌 경고는 유지한다.
- 가격 비교·상태 저장·Telegram formatter·전송 이력 기록 코드는 수정하지 않았다. 기존 모든 링크와 stateTargets, 4096자 분할 동작은 유지한다.

## 테스트 결과

| 검증 | 결과 |
| --- | --- |
| 수정 전 중복 알림 테스트 전체 | 37개: 28 pass / 9 fail (기존 27개 통과, 추가 10개 중 9개 재현) |
| 수정 후 중복 알림·가격 이력·프로필 병합 관련 테스트 | 63 pass / fail·skip·cancel 0 |
| 전체 `npm test` | 293 pass / fail·skip·cancel·todo 0, 종료 코드 0 |
| `git diff --check` 및 staged diff 검사 | 통과 |

- 관련 명령: `node --test test/duplicate-price-notifications.test.mjs test/listing-price-history.test.mjs test/event-merge.test.mjs`.
- 추가 검증: 판매방식·월 납입금·차량번호 충돌, 각 항목의 확인/미확인 혼재, 세 프로필 중 충돌 후 정상 대표 교체, 원본 매물가격 충돌 경고, 상세 실패 표시 충돌, 정상 복수 프로필·복수 매물 병합.
- 공통 helper는 두 A 이벤트와 B의 도착 순서 6가지를 검증한다. A의 기존 프로필 병합과 선택 대표·모든 stateTargets를 유지하고 A·B 링크를 각각 한 번만 출력하며 입력도 변경하지 않는지 확인했다.
- 정상 사례는 차량번호 정규화와 대표 선정, 프로필 이름, 상태 대상 4개, 링크 2개 보존을 확인했다. 기존 전송 ID·시각과 다음 회차 중복 방지 통합 테스트도 유지·통과했다.
- 기존 283개 테스트는 모두 유지했으며 삭제·skip·assertion 약화 없음. 변경된 테스트 파일의 기존 내용이 동일한지 바이트 비교로 확인했다.
- 실행 환경: 기존 Mac 격리 사본, Node.js `v25.9.0`, npm `11.12.1`. fixture·가짜 네트워크로만 검증했다.

## Git

- branch: `review/2026-12-02-duplicate-price-notifications`.
- 시작 HEAD 및 원격: `0d1f680a25270076bc273d4ab226027c13e95a93`, clean. 기존 격리 사본에서 `git pull --ff-only` 결과 최신 상태였다.
- 작업 사본: `/private/tmp/sentinel-duplicate-price-20261202`. 운영 `.env.local` 미사용·사본 내 파일 없음 확인.
- 코드 commit: `441c04b0d05ad3d15ffedaa820a6f08cf4f8609c` — `fix: prevent ambiguous vehicle notification merges / 정보 충돌 시 차량 알림 병합 방지`.
- 코드 commit은 기존 작업 branch에 일반 push 성공. AI 문서는 별도 `docs(ai): record ambiguous merge review fix / 정보 충돌 병합 리뷰 보완 기록` commit으로 기록한다. 이 보고서를 포함하는 문서 commit hash·최종 원격 일치는 git log 및 최종 응답으로 식별한다.
- Pull Request: 기존 [Draft PR #3](https://github.com/xmfldksl/sentinel-o-car/pull/3) 유지. 새 PR 생성·main 병합 없음.
- GitHub Actions: workflow 추가·실행 요청 없음. 기존 임시 workflow 삭제 상태 유지.

## 남은 제한사항

- 동일 매물번호의 프로필 병합은 기존 계약을 유지하므로 그 안의 충돌은 기존 대표·경고 방식으로 처리한다. 이번 보완은 다른 매물번호와의 차량 단위 추가 병합만 차단한다.
- 실제 수집·Telegram 수신은 미검증이다. main 병합·운영 반영은 사용자 확인 후 별도 작업이다.
- 단일 메시지 자체의 4096자 초과 거부, 상세 조회 조건 및 전송 중 실패 시 상태 저장 관련 기존 제한은 유지한다.

## 정리

- 운영 저장소의 `main`·코드·config·환경 파일·상태 및 launchd 설정은 수정하지 않았다. 실행기 테스트의 운영 상태 hash·수정 시각 보호 검사도 통과했다.
- 실제 엔카 수집·Telegram 전송·운영 수동 실행·kickstart 없음. 비밀값·운영 상태 원문 기록 없음.
- 임시 workflow는 삭제 상태를 유지하고 추가 회귀는 영구 보존한다. 기존 격리 사본은 검토용으로 유지한다.
