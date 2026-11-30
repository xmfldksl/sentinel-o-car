# CONTEXT

최종 갱신: 2026-11-30 / 작성자: codex
(덮어쓰는 유일한 파일. 50줄 이내 유지.)

## 현재 목표
- 매물번호별 가격변동 개선 코드 운영 맥 반영·로컬 검증 완료, 실제 정기 실행 검증 대기

## 최근 결정
- 차량번호는 동일 차량 식별에 사용
- 가격변동은 동일 매물번호의 마지막 확정 가격과 비교
- 대표 변경과 무관하게 각 매물글의 가격 이력 보존
- 렌트·리스 매물글 추적 유지
- GitHub Actions는 운영에 사용하지 않음

## 진행 결과
- PR #2 병합 확인, 운영 main을 0f48c76 → 02ec8d5로 fast-forward (2026-11-30 21:59:25 KST)
- 운영 맥 Node.js v25.9.0 / npm 11.12.1, npm test 256 pass / 0 fail / 0 skipped
- 신규 회귀 5개와 기존 v2 호환성·비대표 가격변동·차량 단위 삭제·재등록 검증 포함
- git diff --check 통과
- 외부 상태 schemaVersion 2 유지: Tesla 215건·시에나 72건 및 초기화 정보 보존, 미사용 슬롯 0건
- 상태 백업 완료(폴더 0700·파일 0600), 테스트 후 상태 내용·수정 시각 불변
- config.json·.env.local·실행기·설치 plist 불변; 이번 작업은 AI 문서 3개만 작성·갱신
- 22:02 KST 기준 새 코드 정기 실행 전. 직전 21:47 실행은 이전 코드로 정상 완료

## 운영 제약
- Mac launchd 단독 운영, 매시 17분·47분, RunAtLoad=false
- 운영 상태 초기화 및 임의 변경 금지
- 수동 수집·Telegram 테스트·kickstart·대기 루프 금지, 자연 발생 정기 실행만 확인
- launchd 설정 및 기존 운영 환경 유지
- 비밀값과 인증 URL 기록 금지

## 운영 경로
- 상태: $HOME/Library/Application Support/sentinel-o-car/state.json
- 백업: 같은 디렉터리의 backup-listing-price-deployment-20261130-215858/state.json
- 로그: ~/Library/Logs/sentinel-o-car/YYYY-MM-DD.log
- label: com.xmfldksl.sentinel-o-car

## 다음 할 일
- 다음 자연 발생 정기 실행(22:17 KST 예정)의 테스트·수집·앱 완료·종료 코드 확인
- 매물번호별 이력 저장·기존 상태 보존·대표 변경 오알림 여부 확인
- Telegram 실제 수신은 사용자 확인 대기
- 기존 Secrets·Variables 및 자기호스팅 러너 정리는 별도 결정 대기
- plist 템플릿의 기존 주석은 유지

## 최신 문서
- ai/notes/2026-11-30-codex-report-listing-price-deployment.md
- ai/notes/2026-11-30-gpt-handoff-listing-price-deployment.md
- ai/notes/2026-11-30-gpt-report-listing-price-history.md
- ai/notes/2026-10-29-claudecode-report-actions-reference-cleanup.md
