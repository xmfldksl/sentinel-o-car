# CONTEXT

최종 갱신: 2026-12-01 / 작성자: codex
(덮어쓰는 유일한 파일. 50줄 이내 유지.)

## 현재 목표
- 매물번호별 가격변동 개선 운영 반영·최종 검증 완료

## 최근 결정
- 차량번호는 동일 차량 식별에 사용; 가격변동은 동일 매물번호의 마지막 확정 가격과 비교
- 대표 변경과 무관하게 각 매물글의 가격 이력 보존
- 렌트·리스 매물글 추적 유지
- GitHub Actions는 운영에 사용하지 않음

## 진행 결과
- PR #2 코드 02ec8d5 운영 반영: 2026-11-30 21:59:25 KST
- 사용자 확인: 2026-12-01 13:18 KST까지 정상 동작
- 로그 검증: 11월 30일 22:17~12월 1일 21:17 정기 실행 47회 정상 완료·종료 코드 0
- 사용자 확인 시점까지 31회·이후 16회; 매회 테스트 256 pass / fail·skip·cancel 0
- 앱 알림 총 9건, 첫 실행 0건; 실행 누락·수집 실패·부분 수집 경고 없음
- 이번 로컬 npm test도 256 pass / fail·skip·cancel 0, git diff --check 통과
- Node.js v25.9.0 / npm 11.12.1, schemaVersion 2와 기존 초기화 정보 유지
- Tesla 215 → 256건: 기존 ID·firstSeenAt 전부 보존, 추가 41·제거 0; 시에나 72건·빈 슬롯 불변
- 복수 ID 차량 38그룹의 대표·비대표 기록 보존; 반복 관측 중 대표 매핑 변경 없음
- 오알림 재발 징후 없음. 로그는 알림별 본문·종류를 남기지 않아 전수 정확성 확정은 제한됨
- 운영 설정 불변, 검증 전후 상태 내용·수정 시각 불변; 임시 검증 파일 정리·백업 유지

## 운영 제약
- Mac launchd 단독 운영, 매시 17분·47분, RunAtLoad=false
- 운영 상태 초기화·임의 변경 금지, launchd 설정 및 기존 운영 환경 유지
- 수동 수집·Telegram 테스트·kickstart·대기 루프 금지, 자연 발생 정기 실행만 확인
- 비밀값과 인증 URL 기록 금지

## 운영 경로
- 상태: $HOME/Library/Application Support/sentinel-o-car/state.json
- 백업: 같은 디렉터리의 backup-listing-price-deployment-20261130-215858/state.json
- 로그: ~/Library/Logs/sentinel-o-car/YYYY-MM-DD.log
- label: com.xmfldksl.sentinel-o-car

## 남은 제한사항
- 상태 비교는 12월 1일 21:17 저장본 기준; 13:18 이후 사용자 수신 확인으로 해석하지 않음
- 중간 상태·메시지 본문이 없어 개별 알림 전수 대조와 오알림 0건의 독립 확정은 불가
- 목록 변화 없이 상세 가격만 바뀌는 경우 즉시 감지 보장 없음
- 기존 Secrets·Variables 및 자기호스팅 러너 정리는 별도 결정 대기
- plist 템플릿의 기존 주석은 유지

## 최신 문서
- ai/notes/2026-12-01-codex-report-listing-price-verification.md
- ai/notes/2026-11-30-codex-report-listing-price-deployment.md
- ai/notes/2026-11-30-gpt-report-listing-price-history.md
