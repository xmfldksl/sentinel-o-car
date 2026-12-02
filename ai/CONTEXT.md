# CONTEXT

최종 갱신: 2026-12-02 / 작성자: codex
(덮어쓰는 유일한 파일. 50줄 이내 유지.)

## 현재 목표
- 동일 차량 가격변동 중복 알림 개선 main 병합·운영 반영 완료
- 새 코드의 자연 발생 정기 실행과 실제 통합 알림 검증 대기

## 최근 결정
- 매물번호별 가격 비교·상태 저장과 기존 프로필 병합·대표 선정 유지
- 같은 회차·차량·변동 유형·전후 가격·판매방식·월 납입금·판정/Tesla 문맥 일치 시 알림 통합
- 모든 원본 이벤트 조건을 확인; 충돌·미확인 그룹은 대표 교체와 무관하게 차량 추가 병합 제외
- 모든 링크·stateTargets 보존, 알림당 동일 전송 ID·시각 기록, 4096자 초과 그룹은 분리
- 사용자 GPT 최종 리뷰·재리뷰 완료 및 main 병합·운영 반영 승인 전달

## 진행 결과
- PR #3 Ready 전환 후 일반 merge commit 병합, squash·rebase merge 미사용
- 최종 검토 commit: 942d30cd7c0c3b8050de247d65517fbb8947b862
- 병합·운영 코드 commit: a7a0118e2ab4d48fc1b06ad9b91c366378a5c07b
- 운영 반영: 2026-12-02 23:05:38 KST, 이전 HEAD 80ee805 → git pull --ff-only
- 병합 파일 트리와 검토본 일치, 추가 코드 수정 없음
- 격리 사본·운영 사본 각각 npm test 293 pass / fail·skip·cancel 0, diff 검사 통과
- 상태 schemaVersion 2, Tesla 258·시에나 72·빈 슬롯 0건 및 초기화 정보 보존
- 23:05:59 확인: 상태 hash·mtime·백업 바이트, config·env·실행기·plist 불변
- launchd 등록 유지: not running, runs 494, last exit code 0
- 마지막 정기 실행 22:47은 반영 전 코드: 256 pass, 알림 0건, 종료 코드 0

## 운영 제약 및 경로
- Mac launchd 매시 17분·47분, RunAtLoad=false 유지
- 운영 상태 초기화·임의 변경 및 config·.env.local·launchd 변경 금지
- 수동 수집·kickstart·Telegram 테스트·정기 실행 확인용 대기 루프 금지
- 상태: $HOME/Library/Application Support/sentinel-o-car/state.json
- 백업: 같은 폴더의 backup-duplicate-price-deployment-20261202-230517/state.json
- 백업 폴더 0700·파일 0600, 기존 운영 백업도 유지
- 로그: $HOME/Library/Logs/sentinel-o-car/YYYY-MM-DD.log

## 남은 검증 및 제한사항
- 확인 시점 다음 예약은 23:17 KST; 새 코드의 테스트 293개·수집 정상 종료 미확인
- 실제 통합 이벤트·복수 링크·모든 대상 전송 이력·Telegram 수신 미확인
- 이벤트가 없으면 알림 통합 운영 검증은 대기 유지
- 단일 메시지 4096자 초과 거부, 상세 조회·전송 실패 시 저장 관련 기존 제한 유지

## 최신 문서
- ai/notes/2026-12-02-codex-report-duplicate-price-deployment.md
- ai/notes/2026-12-02-gpt-handoff-duplicate-price-deployment.md
- ai/notes/2026-12-02-codex-report-duplicate-price-notifications-review-fix.md
- ai/notes/2026-12-02-gpt-review-duplicate-price-notifications.md
