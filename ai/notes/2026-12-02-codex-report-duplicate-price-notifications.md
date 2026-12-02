# 보고: 동일 차량 가격변동 중복 알림 통합

작성자: codex
날짜: 2026-12-02
대상: ai/notes/2026-12-02-gpt-handoff-duplicate-price-notifications.md

## 확인된 원인

- 기존 `mergeProfileEvents`는 매물번호·이벤트 유형·전후 가격·판정 문맥으로 프로필 간 이벤트를 병합한다. 같은 차량의 다른 매물번호는 별개여서 동일 가격변동도 두 번 전송됐다.
- 수정 전 회귀 13개를 실행해 10 pass / 3 fail을 재현했다. 동일 가격 인하·인상 병합과 복수 링크 단일 전송에서 모두 실제 2건 / 기대 1건이었다.
- 가격변동 감지 자체의 문제는 아니다. 매물번호별 가격 비교·상태 저장·차량 대표 선정은 수정하지 않았다.

## 변경 파일

- `src/runtime.mjs`: 기존 매물번호별 프로필 병합 이후 차량 단위 가격변동 병합 추가.
- `src/lib.mjs`: `priceChangeListings`를 받아 기존 `formatListingUrl`로 복수 링크 정규화·중복 제거.
- `src/index.mjs`: 복수 매물 정보를 formatter에 전달하고 전송 시각을 메시지당 한 번 생성.
- `test/duplicate-price-notifications.test.mjs`: 기존 13개 유지, 추가 회귀 14개. 기존 assertion 삭제·skip·완화 없음.
- `README.md`: 영문·한글 병합 기준, 독립 가격 이력, 길이 제한 처리. 버전 1.1.0 유지.
- `.github/workflows/temporary-duplicate-price-test.yml`: 전체 테스트 통과 후 별도 commit으로 삭제.
- `ai/notes/2026-12-02-gpt-handoff-duplicate-price-notifications.md`: 사용자 인수인계 저장.
- 이 보고서, `ai/notes/2026-12-02-codex-review-request-duplicate-price-notifications.md`, `ai/CONTEXT.md`, `ai/DECISIONS.md`: 결과·검토 요청·현재 상태·확정 기준 기록.

## 수정 내용

- 기존 매물번호별 병합·가격 충돌 경고·대표 우선순위를 유지하고 마지막 반환에 `mergeVehiclePriceEvents([...groups.values()], warn)`을 적용했다.
- 추가 병합 키는 정규화 차량번호, 변동 유형, 이전·변경 가격, 판매방식, 월 납입금, 기존 조건 signature(상태·사유·Tesla 표시 여부·옵션), 상세 실패 표시다. 가격 미확인·표시 가격 충돌·판매방식 미확인·판정 미확인·리스/렌트 월 납입금 미확인 시 차량 단위 병합을 생략한다. 일반 판매의 없는 월 납입금은 해당 없음으로 취급한다.
- 회차 범위는 `main`의 한 번의 `mergeProfileEvents` 호출이다. 순차 실행한 프로필의 관측 시각은 달라도 같은 회차이며, 병합 키를 상태나 전역 캐시에 저장하지 않는다.
- 기존 우선순위로 표시 대표를 선택하고 `profileNames`, 모든 `stateTargets`, 모든 대상 매물 객체를 보존한다. 차량 대표 매물 및 매물번호별 가격 이력의 저장 구조는 유지한다.
- 복수 링크는 `동일 가격변동 매물글 N건` 아래 정규화하여 중복 없이 표시한다. 단일 링크·그 밖의 이벤트 형식은 기존과 같다.
- `nowIso()`를 대상별 반복문 밖으로 옮겨 한 알림의 모든 상태 대상에 동일 Telegram `message_id`·전송 시각을 기록한다.
- 실제 formatter 결과로 기존 sender의 `text.length <= 4096` 제한을 확인한다. 초과 그룹은 링크·stateTargets를 누락하거나 본문을 자르지 않고 여러 알림으로 분리한다. 각 분리 알림의 대상은 해당 메시지의 ID·시각을 공유한다.

## 테스트 결과

| 검증 | 결과 |
| --- | --- |
| 수정 전 중복 알림 회귀 | 13개: 10 pass / 3 fail, 예상 실패 재현 |
| 최초 수정 후 기존 중복 알림·가격 이력 테스트 | 18 pass / fail·skip·cancel 0 |
| 추가 회귀 포함 중복 알림·가격 이력 테스트 | 32 pass / fail·skip·cancel 0 (27 + 5) |
| 전체 `npm test` | 283 pass / fail·skip·cancel·todo 0, 종료 코드 0 |
| `git diff --check`, main 기준 diff 검사 | 통과 |

- 실행 명령: `node --test test/duplicate-price-notifications.test.mjs`, `node --test test/duplicate-price-notifications.test.mjs test/listing-price-history.test.mjs`, `npm test`.
- 실행 환경: Mac 격리 사본, Node.js `v25.9.0`, npm `11.12.1`. fixture·가짜 네트워크·가짜 sender로 검증했다.
- 추가 검증: 차량번호 정규화, 판매방식 미확인, 리스/렌트 동일·상이·미확인 월 납입금, 판정 사유, Tesla 표시 문맥, 가격·상세 표시 충돌, 모든 상태 대상, URL 정규화·중복 제거·단일 링크 형식.
- 통합 검증: 2개 프로필·2개 매물의 동일 ID/전송 시각과 독립 가격·firstSeenAt·대표 정보 보존, 다음 회차 무알림, 이후 실제 가격 인상 알림. 서로 다른 회차와 비대표 매물 변경 기존 테스트도 통과했다.
- 길이 검증: 정확히 4096자, 1자 초과 분리, 100개 매물의 모든 링크·각 메시지별 전송 이력 보존 및 다음 회차 무알림.
- 전체 테스트에서 신규·삭제·재등록·send_current, 가격 오알림 방지, 상태 호환성, 프로필 충돌 경고·대표 선정, 실행기 보호 회귀도 통과했다.

## Git

- branch: `review/2026-12-02-duplicate-price-notifications`.
- 기준 main: `80ee805428fd2310aa7f2c62ef0cb203077bb818`. 운영 작업 트리는 시작·검증 후 모두 이 HEAD의 clean `main`이었다.
- 시작 작업 branch: `045b8217f7fd805c51d6bc112b2bbc1e4068cbee`. 원격 일치 확인 후 격리 사본에서 `git pull --ff-only` 수행.
- 격리 사본: `/private/tmp/sentinel-duplicate-price-20261202`. 운영 `.env.local`은 복사·로드하지 않았으며 사본에 없음을 확인했다.
- 코드 commit: `74c73d77245238d6783443560321683e069a2d38` — `fix: merge identical vehicle price notifications / 동일 차량의 가격변동 중복 알림 통합`.
- workflow 삭제 commit: `6d5af8515448bcdcd87baedf80ff1474a8545a38` — `chore: remove temporary regression workflow / 임시 회귀 테스트 워크플로 삭제`.
- 위 두 commit은 기존 작업 branch에 일반 push 성공. 최초 push의 GitHub 이메일 비공개 보호 거절은 운영 저장소의 기존 noreply 설정을 격리 사본에 적용하고 미공개 commit의 작성자 메타데이터만 수정해 해결했다. 전후 파일 트리 일치 확인, force push 없음.
- AI 문서 commit: `docs(ai): record duplicate notification fix / 중복 알림 수정 기록`. 이 보고서를 포함한 문서 commit hash와 최종 원격 일치 확인은 `git log` 및 최종 응답으로 식별한다.
- Pull Request: [Draft PR #3](https://github.com/xmfldksl/sentinel-o-car/pull/3). main 병합·운영 반영은 하지 않았다.
- GitHub Actions: 이번 검증은 로컬 수행. 임시 workflow 삭제, Actions 실행 요청 없음.

## 남은 제한사항

- 실제 엔카 수집·Telegram 수신은 검증하지 않았다. main 병합과 운영 반영은 사용자 확인 후 별도 작업이다.
- 단일 매물 본문 자체가 4096자를 넘는 경우는 기존 sender 거부를 유지한다. 이번 변경은 복수 링크 병합으로 한도를 넘는 경우를 처리한다.
- 목록 관측가격 변화 등 기존 상세 조회 조건과 전송 중 실패 시 마지막 상태 저장에 도달하지 못할 수 있는 기존 동작은 유지한다.

## 정리

- 임시 workflow 삭제 완료. 기존 13개와 추가 14개 중복 알림 회귀는 영구 유지. 격리 사본은 검토를 위해 유지한다.
- 운영 main·코드·config·상태·`.env.local`·실행기·launchd는 수정하지 않았다. 설치 plist의 작업 경로는 운영 저장소, 예약은 매시 17·47분, `RunAtLoad=false`임을 읽기 전용으로 확인했다.
- 운영 상태 초기화·임의 변경 없음. 실행기 테스트의 운영 외부 상태 hash·수정 시각 보존 검사도 통과했다.
- 운영 수동 실행·kickstart·scrape·실제 Telegram 전송·외부 패키지 추가 없음. 비밀값·운영 상태 원문은 기록하지 않았다.
