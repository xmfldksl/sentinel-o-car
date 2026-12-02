# CONTEXT

최종 갱신: 2026-12-02 / 작성자: codex
(덮어쓰는 유일한 파일. 50줄 이내 유지.)

## 현재 목표
- 동일 차량 가격변동 중복 알림 통합의 Medium 리뷰 보완 완료, 재검토 및 사용자 확인 대기
- 작업 branch: review/2026-12-02-duplicate-price-notifications
- Draft PR #3: https://github.com/xmfldksl/sentinel-o-car/pull/3

## 최근 결정
- 차량번호는 차량 식별, 가격 비교·상태 저장은 매물번호별로 유지
- 같은 회차·차량번호·변동 유형·전후 가격·판매방식·월 납입금·판정/Tesla 표시 문맥 일치 시 알림 통합
- 동일성 미확인 시 분리, 모든 링크·stateTargets 보존, 알림당 동일 전송 ID·시각 기록
- 4096자 초과 그룹은 링크 누락 없이 분리; 다른 회차 이벤트는 통합하지 않음
- 신규·삭제·재등록·send_current, 기존 프로필 병합 및 차량 대표 선정 유지
- 프로필 그룹의 모든 원본 조건을 확인; 충돌·미확인 시 대표 교체와 무관하게 차량 추가 병합 제외

## 진행 결과
- 운영 main 기준: 80ee805428fd2310aa7f2c62ef0cb203077bb818, 작업 중 clean 유지
- 기존 격리 사본의 0d1f680에서 pull 후 보완; 운영 .env.local 미사용
- 보완 코드 commit: 441c04b, 기존 작업 branch push 완료, PR #3 유지
- 추가 회귀 10개 중 수정 전 9 fail 재현; 수정 후 관련 63개 모두 통과
- 기존 283개 유지 + 추가 10개, 전체 npm test 293 pass / fail·skip·cancel 0
- Node.js v25.9.0 / npm 11.12.1, diff 검사 통과, 버전 1.1.0 유지
- README 영문·한글 갱신, 기존 회귀 유지, 임시 workflow 삭제
- 운영 main 병합·배포, 실제 수집·Telegram 전송은 미수행

## 운영 제약
- 운영 저장소·상태·config·.env.local·실행기·launchd 수정 금지
- Mac launchd 매시 17분·47분, RunAtLoad=false 유지
- 수동 실행·kickstart·scrape·Telegram 테스트 금지; 반영은 사용자 확인 후 별도 작업
- 상태: $HOME/Library/Application Support/sentinel-o-car/state.json
- 로그: $HOME/Library/Logs/sentinel-o-car/YYYY-MM-DD.log
- 작업 사본: /private/tmp/sentinel-duplicate-price-20261202

## 남은 제한사항
- 실제 정기 실행·Telegram 수신 검증은 운영 반영 이후 별도 확인 필요
- 단일 매물 본문 자체의 4096자 초과는 기존 sender 거부 유지
- 목록 변화 없는 상세 가격 변경 감지 및 전송 도중 실패 시 저장 관련 기존 제한 유지
- 직전 운영 검증: 12월 1일 보고서 참조; 이번 작업의 운영 검증으로 간주하지 않음

## 최신 문서
- ai/notes/2026-12-02-codex-report-duplicate-price-notifications-review-fix.md
- ai/notes/2026-12-02-gpt-review-duplicate-price-notifications.md
- ai/notes/2026-12-02-codex-report-duplicate-price-notifications.md
- ai/notes/2026-12-02-codex-review-request-duplicate-price-notifications.md
- ai/notes/2026-12-01-codex-report-listing-price-verification.md
