# CONTEXT

최종 갱신: 2026-12-03 / 작성자: codex
(덮어쓰는 유일한 파일. 50줄 이내 유지.)

## 현재 목표
- 동일 차량 가격변동 중복 알림 개선의 운영 반영 및 실제 통합 알림 최종 검증 완료

## 최근 결정
- 매물번호별 가격 비교·상태 저장과 기존 프로필 병합·대표 선정 유지
- 같은 회차·차량·변동 유형·전후 가격·판매방식·월 납입금·판정/Tesla 문맥 일치 시 알림 통합
- 모든 원본 이벤트 조건을 확인하고, 충돌·미확인 그룹은 대표 교체와 무관하게 차량 추가 병합 제외
- 모든 링크·stateTargets 보존, 알림당 동일 전송 ID·시각 기록, 4096자 초과 그룹은 분리

## 진행 결과
- PR #3 검토본 `942d30c`를 일반 merge commit `a7a0118`로 병합, 12월 2일 23:05:38 KST 운영 반영
- 사용자 수신 확인: 40,800,000원 → 39,900,000원, 동일 가격변동 매물글 2건을 메시지 1건으로 수신
- 사용자 수신 화면에 매물 링크 2개와 조건 미충족·가격 초과 판정 표시
- 정기 실행 로그: 12월 2일 23:17~12월 3일 07:17 KST 총 17회 모두 테스트 293개 통과·종료 코드 0
- 첫 회차 알림 1건, 후속 16회 알림 0건. 마지막 종료 07:17:10 KST
- 상태 대조: 두 매물 각각 전후 가격 일치, 동일 message_id 및 12월 2일 23:17:14.978 KST 전송 시각 기록
- schemaVersion 2, 기존 매물번호 330개(Tesla 258·시에나 72), firstSeenAt·프로필 초기화 정보 보존
- 배포 전과 비교해 운영 설정·실행기·plist·저장소 기본 상태 파일 7개의 hash·mtime 일치
- 07:17 회차 후 launchd 등록 유지: not running, runs 511, last exit code 0

## 운영 제약 및 경로
- Mac launchd 매시 17분·47분, RunAtLoad=false 유지
- 운영 상태 초기화·임의 변경 및 config·.env.local·launchd 변경 금지
- 수동 수집·kickstart·Telegram 테스트·정기 실행 확인용 대기 루프 금지
- 상태: $HOME/Library/Application Support/sentinel-o-car/state.json
- 배포 백업: 같은 폴더의 backup-duplicate-price-deployment-20261202-230517/state.json (폴더 0700·파일 0600)
- 운영 백업 2개 유지. 임시 검증 파일과 격리 사본 정리 완료
- 로그: $HOME/Library/Logs/sentinel-o-car/YYYY-MM-DD.log

## 검증 범위 및 제한사항
- 수신 본문 확인 범위는 해당 통합 알림 1건이며 정확한 사용자 열람 시각은 미제공
- 단일 메시지 4096자 초과 거부, 상세 조회·전송 실패 시 저장 관련 기존 제한 유지

## 최신 문서
- [최종 운영 검증 보고](notes/2026-12-03-codex-report-duplicate-notification-verification.md)
- [이번 작업 채팅 아카이브](chats/2026-12-03-codex-duplicate-notification-verification.md)
- [운영 반영 보고](notes/2026-12-02-codex-report-duplicate-price-deployment.md)
- [운영 반영 지시](notes/2026-12-02-gpt-handoff-duplicate-price-deployment.md)
