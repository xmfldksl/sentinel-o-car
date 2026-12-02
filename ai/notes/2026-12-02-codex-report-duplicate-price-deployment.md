# 보고: 동일 차량 가격변동 중복 알림 개선 운영 반영

작성자: codex
날짜: 2026-12-02
대상: ai/notes/2026-12-02-gpt-handoff-duplicate-price-deployment.md

## 확인된 원인

- 동일 차량의 복수 매물글에서 같은 가격변동이 발생할 때 중복 알림이 전송되던 문제와, 프로필 대표 선정으로 원본 충돌 정보가 사라지던 Medium 리뷰 사항을 작업 branch에서 수정했다.
- 사용자가 GPT 최종 리뷰·재리뷰 완료 및 main 병합·운영 반영 승인을 전달했다. 승인 대상은 `942d30cd7c0c3b8050de247d65517fbb8947b862`이며 이번 작업에서는 추가 코드 수정 없이 해당 검토본을 병합·반영했다.

## 변경 파일

- `ai/notes/2026-12-02-gpt-handoff-duplicate-price-deployment.md`: 사용자 운영 반영 지시 저장.
- `ai/notes/2026-12-02-codex-report-duplicate-price-deployment.md`: 이 보고서.
- `ai/CONTEXT.md`: 운영 반영 완료와 실제 정기 실행·통합 알림 검증 대기를 구분해 갱신.
- 기존 보고서와 `ai/DECISIONS.md`는 수정하지 않았다. 배포 대상 코드·테스트는 승인된 PR의 내용 그대로다.

## 수정 내용

### 병합 전 검증 및 PR 병합

- 기존 격리 사본 `/private/tmp/sentinel-duplicate-price-20261202`에서 `git pull --ff-only`를 수행했다. 작업 트리는 clean이고 로컬·원격 작업 branch 모두 최종 검토 commit `942d30c`였다. 예상하지 못한 후속 변경은 없었다.
- 원격 main은 `80ee805428fd2310aa7f2c62ef0cb203077bb818`. main 대비 `config.json`, `data/state.json`, `local/`, package 파일은 동일하며 임시 workflow는 없었다.
- 격리 사본의 전체 테스트 293개 및 diff 검사를 통과하고 GitHub의 mergeable 상태를 확인했다.
- [PR #3](https://github.com/xmfldksl/sentinel-o-car/pull/3)을 Ready for review로 전환하고, expected head를 `942d30c`로 지정해 일반 `merge` 방식으로 병합했다. squash·rebase merge는 사용하지 않았다.
- 병합 commit: `a7a0118e2ab4d48fc1b06ad9b91c366378a5c07b`. 부모는 기존 main `80ee805`와 검토본 `942d30c` 두 개다. 원격 main을 fetch한 뒤 검토본과 전체 파일 트리가 같은지 `git diff --exit-code`로 확인했다.

### 운영 반영과 상태 보존

- 운영 저장소는 clean `main`, 반영 전 HEAD는 `80ee805428fd2310aa7f2c62ef0cb203077bb818`이었다.
- 2026-12-02 **23:05:17 KST** 사전 확인: 수집 프로세스 0개, 기본·사용자 TMPDIR 잠금 0개, launchd `state=not running`, 다음 23:17 예약까지 약 702초였다.
- 설치 plist와 환경 파일의 경로 설정 및 최근 실행 로그를 대조해 외부 STATE_PATH를 확인했다. 비밀값은 출력하지 않았다.
- 백업: `$HOME/Library/Application Support/sentinel-o-car/backup-duplicate-price-deployment-20261202-230517/state.json`. 폴더 `0700`·파일 `0600`, 원본과 바이트 일치를 확인했다.
- **23:05:38 KST** `git pull --ff-only origin main` 반영 후 운영 HEAD와 origin/main은 `a7a0118e2ab4d48fc1b06ad9b91c366378a5c07b`로 일치했다. 운영 파일 트리도 최종 검토본과 동일했다.
- 운영 사본에서 `npm test` 293개 통과 및 diff 검사 후, **23:05:59 KST** 운영 상태의 hash·수정 시각·백업 바이트 일치를 재확인했다. 전체 상태가 동일하므로 기존 초기화 정보, 매물번호별 가격·대표 정보·전송 이력도 그대로 보존됐다.
- `config.json`, `.env.local`, 실행기·설치기·plist 템플릿, 설치된 plist, 저장소 `data/state.json`의 hash·수정 시각도 사전 값과 같았다. 상태 초기화·재생성·수동 수정은 하지 않았다.

| 프로필 | 보존된 저장 매물 수 | 기존 초기화 정보 |
| --- | ---: | --- |
| tesla-model3-long-range | 258 | 있음 |
| toyota-sienna | 72 | 있음 |
| slot-3~slot-5 | 각 0 | 없음, 그대로 유지 |

상태는 schemaVersion 2다. 위 수량은 삭제 이력을 포함한 저장 레코드 수이며 현재 검색 노출 건수로 해석하지 않는다. 운영 상태 원문·매물번호·차량번호·Telegram 식별자는 기록하지 않았다.

### 정기 실행 및 통합 알림 검증

- label `com.xmfldksl.sentinel-o-car`의 기존 등록을 유지했다. 23:05:59 확인에서 `state=not running`, `runs=494`, `last exit code=0`. 설치 plist의 작업 경로는 운영 저장소, 예약은 매시 17·47분, `RunAtLoad=false`이며 내용은 변경되지 않았다.
- 확인한 마지막 정기 실행은 **반영 전인 22:47:05~22:47:10 KST**다. 테스트 256 pass / fail·skip·cancel 0, 알림 0건, 종료 코드 0이었다. 이는 새 코드의 정기 실행 검증 근거가 아니다.
- 새 코드의 다음 예약은 **23:17 KST**이며 확인 시점에는 아직 실행 전이었다. 정기 실행 확인을 위한 대기 루프·강제 실행은 하지 않았다.
- **새 코드의 정기 실행에서 테스트 293개 통과·수집 정상 종료 확인은 대기 중이다.** 실제 동일 차량·동일 가격변동 이벤트의 통합, 복수 링크 출력, 모든 대상의 동일 전송 이력 및 사용자 Telegram 수신도 아직 확인하지 않았다.
- 통합 동작과 모든 stateTargets의 보존은 회귀 테스트로 확인했으며, 실제 운영 이벤트 검증 완료로 확대하지 않는다.

## 테스트 결과

- 병합 전 격리 사본: `npm test` **293 pass / 0 fail / 0 skipped / 0 cancelled / 0 todo**, 종료 코드 0.
- 운영 반영 후: `npm test` **293 pass / 0 fail / 0 skipped / 0 cancelled / 0 todo**.
- `git diff --check` 통과. main 대비 보호 파일 불변과 검토 commit 대비 병합·운영 트리 일치를 확인했다.
- 실행 환경: 로컬 Mac, Node.js v25.9.0 / npm 11.12.1. fixture·가짜 네트워크·임시 실행기 테스트만 수행했으며 실제 수집·Telegram 테스트 전송은 하지 않았다.

## Git

- PR #3: 일반 merge commit 병합 완료.
- 병합 commit 및 운영 반영 후 코드 HEAD: `a7a0118e2ab4d48fc1b06ad9b91c366378a5c07b`.
- 운영 반영 전 HEAD: `80ee805428fd2310aa7f2c62ef0cb203077bb818`.
- AI 문서 branch: `main`. commit 메시지: `docs(ai): record duplicate notification deployment / 중복 알림 개선 운영 반영 기록`.
- 이 보고서를 포함하는 문서 commit은 별도 일반 push한다. 실제 문서 commit hash, push 성공 및 최종 로컬·원격 일치는 git log와 최종 응답으로 식별한다.
- GitHub Actions: workflow 재생성·실행 없음. 작업 branch는 삭제하지 않았다.

## 남은 제한사항

- 새 코드의 자연 발생 정기 실행과 실제 통합 대상 이벤트 검증은 대기다. 이벤트가 발생하지 않으면 통합 알림 운영 검증은 계속 대기로 기록해야 한다.
- Telegram 실제 수신 여부는 아직 사용자 확인을 받지 않았다. 앱 완료 로그만으로 수신·본문·개별 알림 정확성을 확정하지 않는다.
- 단일 메시지 자체의 4096자 초과 거부, 상세 조회 조건 및 전송 도중 실패 시 저장 관련 기존 제한은 유지한다.

## 정리

- 운영 백업과 기존 격리 사본은 유지한다. `/private/tmp/sentinel-duplicate-deployment-20261202/`의 검증 helper와 hash·경로 메타데이터는 후속 검증용으로 유지하며 운영 상태 원문은 넣지 않았다.
- 인수인계·보고서·CONTEXT만 AI 문서 commit에 포함한다. 기존 보고서·결정 기록, 운영 설정·예약·상태는 보존했다.
- 수동 수집·kickstart·Telegram 테스트·설치/재설치·대기 루프·force push·추가 코드 수정은 수행하지 않았다.
