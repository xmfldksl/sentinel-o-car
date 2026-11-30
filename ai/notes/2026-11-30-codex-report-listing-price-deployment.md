# 보고: 매물번호별 가격변동 개선 운영 반영

작성자: codex
날짜: 2026-11-30
대상: ai/notes/2026-11-30-gpt-handoff-listing-price-deployment.md

## 확인된 원인

- PR #2는 main에 병합됐지만 운영 맥은 이전 HEAD에 머물러 있었다.
- 시작 경로: `$HOME/Projects/sentinel-o-car` (`pwd`의 실제 표기는 `/Users/softnexia/projects/sentinel-o-car`).
- origin: `git@github.com:xmfldksl/sentinel-o-car.git`, branch: `main`.
- 시작 작업 트리는 clean. 원격 fetch 후 로컬 고유 commit 0개, 원격에서 받을 commit 17개였다.
- 실행 중인 수집 프로세스와 기본·사용자 TMPDIR의 잠금이 없었다. 다음 예약은 2026-11-30 22:17 KST로 코드 반영 시각과 겹치지 않았다.

## 변경 파일

- `ai/notes/2026-11-30-gpt-handoff-listing-price-deployment.md`: 사용자 인수인계 저장.
- `ai/notes/2026-11-30-codex-report-listing-price-deployment.md`: 이 보고서.
- `ai/CONTEXT.md`: 코드 반영·로컬 검증 완료와 운영 검증 대기를 구분해 갱신.

## 수정 내용

- 2026-11-30 21:59:25 KST에 `git pull --ff-only origin main`으로 운영 체크아웃을 갱신했다.
- 반영 전 HEAD: `0f48c76ca480ab1f350e1e83766ce7365b7f8442`.
- 반영 후 코드 HEAD: `02ec8d5e7b1d4dfad46d0fb47bb979de27bbda7a`. 이 시점의 origin/main과 일치했다.
- GitHub PR 메타데이터에서도 [PR #2](https://github.com/xmfldksl/sentinel-o-car/pull/2)의 merged 상태와 위 merge commit을 확인했다. 로컬 HEAD에 해당 commit이 포함된다.
- 새로운 코드 수정은 없다. `config.json`, `.env.local`, 로컬 실행기·설치기·plist 템플릿, 설치된 plist, 저장소의 `data/state.json`은 사전 점검과 내용이 동일하다.
- `ai/DECISIONS.md`는 원격에 이미 있던 2026-11-30 결정을 pull로 받았으며 이번 작업에서 추가·수정하지 않았다. 기존 작업 보고서도 수정하지 않았다.

### 기존 운영 상태와 백업

- 실제 STATE_PATH: `$HOME/Library/Application Support/sentinel-o-car/state.json`. 설치된 launchd 환경, `.env.local`의 경로 설정, 최근 실행 로그를 대조했다.
- schemaVersion 2 유지. 프로필별 저장 기록은 아래와 같다. 삭제 이력을 포함한 저장 레코드 수이며 현재 검색 노출 수가 아니다.

| 프로필 ID | 활성 | 저장 매물 수 | 기존 초기화 정보 |
| --- | --- | ---: | --- |
| tesla-model3-long-range | 예 | 215 | 있음 |
| toyota-sienna | 아니요 | 72 | 있음 |
| slot-3 | 아니요 | 0 | 없음 |
| slot-4 | 아니요 | 0 | 없음 |
| slot-5 | 아니요 | 0 | 없음 |

- 백업: `$HOME/Library/Application Support/sentinel-o-car/backup-listing-price-deployment-20261130-215858/state.json`.
- 백업 폴더 권한 `0700`, 파일 권한 `0600`. 원본과 백업의 바이트 일치를 확인했다.
- 테스트 후 및 22:02 KST 재확인에서 운영 상태의 SHA-256·수정 시각이 사전 점검과 같았다. 상태를 초기화·재생성·수정하지 않았다.
- 상태 원문, 차량번호, 매물 링크, 비밀값은 출력하거나 Git에 저장하지 않았다.

## 테스트 결과

- 관련 테스트: 매물번호별 회귀 테스트 5개, 기존 v2 호환성, 비대표 상세 실패 복구, 렌트·리스 가격 구분, 차량 단위 삭제·재등록을 포함한 전체 테스트로 검증.
- 전체 테스트: `npm test` 256 pass / 0 fail / 0 skipped / 0 cancelled, 종료 코드 0.
- 실행 환경: 운영 맥 로컬, Node.js `v25.9.0`, npm `11.12.1`. 최근 launchd 로그의 Node 경로도 `/opt/homebrew/bin/node`, 버전 `v25.9.0`이다.
- `git diff --check` 통과. 테스트는 fixture·가짜 네트워크·임시 실행기 환경을 사용하며 운영 수집이나 Telegram 전송을 실행하지 않았다.

### 운영 검증

- **새 코드의 실제 정기 실행 검증은 대기 중이다.** 22:02 KST 확인 시 코드 반영 이후 새 정기 실행은 없었다.
- label `com.xmfldksl.sentinel-o-car`가 기존 GUI 세션에 등록돼 있고 `state = not running`, `runs = 396`, `last exit code = 0`이다.
- 로드된 calendar interval의 Minute 17·47, 설치 plist의 `RunAtLoad=false`를 확인했다. plist 내용은 사전 점검과 동일하다.
- 일별 로그: `$HOME/Library/Logs/sentinel-o-car/2026-11-30.log`. launchd 출력 경로도 같은 디렉터리의 `launchd.log`로 유지된다.
- 가장 최근 정기 실행은 **코드 반영 전**인 21:47:05~21:48:06 KST 실행이다. 당시 테스트 245 pass / 0 fail / 0 skipped, 수집 단계, 앱 완료 기록 `Done. 0 notification(s).`, 실행기 종료 코드 0을 함께 확인했다. 이는 새 코드의 운영 성공 근거로 사용하지 않는다.
- 기존 저장 레코드는 가격 정보를 보존하고 있으며 새 `isRepresentative` 필드는 아직 없다. 매물번호별 신규 이력 저장과 대표 변경 오알림 방지는 회귀 테스트에서 검증했지만 실제 운영 상태 반영은 다음 자연 발생 정기 실행 후 확인해야 한다.
- Telegram 실제 수신은 이번 작업에서 사용자 확인을 받지 않았다. 전송 테스트를 하지 않았으며 로그의 완료와 사용자 수신 확인을 구분한다.

## Git

- branch: `main`.
- commit: 인수인계·이 보고서·CONTEXT만 별도 commit한다. 메시지는 `docs(ai): record listing price deployment / 매물번호별 가격변동 개선 운영 반영 기록`이다. 이 문서를 포함한 commit hash는 `git log`와 최종 응답으로 식별한다.
- push: 문서 검증 후 `origin/main`에 일반 push하는 작업이다. 이 보고서는 commit 전에 작성되며 실제 push 결과와 원격 일치 여부는 최종 응답에 기록한다.
- Pull Request: 기존 PR #2 병합 확인. 새 PR은 만들지 않는다.
- GitHub Actions: workflow가 없는 상태를 유지. 생성·실행하지 않았다.

## 남은 제한사항

- 다음 예약은 2026-11-30 22:17 KST다. 정기 실행을 강제로 시작하거나 대기 루프를 실행하지 않았다.
- 새 코드의 운영 수집 완료, 상태 저장, 대표 변경 오알림 여부는 정기 실행 후 읽기 전용 확인이 남아 있다. 현재 작업으로 실제 운영 검증 완료를 선언하지 않는다.
- Telegram 수신 여부는 사용자 확인이 필요하다.
- 목록 변화 없이 상세 가격만 변경되는 경우 즉시 감지를 보장하지 않는 기존 제한은 유지된다.

## 정리

- 임시 파일 또는 workflow 유지/삭제: 원문 상태가 없는 비교용 메타데이터를 저장소 밖 `/private/tmp/sentinel-listing-price-deployment-v1wsrz2b/`에 유지했다. 운영 상태 백업은 위 Application Support 경로에 보존한다. workflow 변경 없음.
- 운영 예약·환경·상태는 유지했다. 수집·Telegram 전송·kickstart·설치·해제·수동 실행은 수행하지 않았다.
