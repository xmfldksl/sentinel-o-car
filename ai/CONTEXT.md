# CONTEXT

최종 갱신: 2026-11-30 / 작성자: gpt
(덮어쓰는 유일한 파일. 50줄 이내 유지.)

## 현재 목표
- 매물번호별 가격변동 추적 개선 완료 및 운영 반영

## 최근 결정
- 차량번호는 동일 차량 식별에 사용
- 가격변동은 동일 매물번호의 마지막 확정 가격과 비교
- 대표 변경과 무관하게 각 매물글의 가격 이력 보존
- 렌트·리스 매물글 추적 유지
- GitHub Actions는 운영에 사용하지 않음

## 진행 결과
- 동일 차량의 매물글 간 가격변동 오알림 수정
- 기존 대표 유지 및 비대표 가격변동 알림 구현
- 차량 단위 삭제·재등록 및 기존 v2 상태 호환성 유지
- 신규 회귀 테스트 5개 통과
- 전체 npm test 256개 통과, 실패 및 skip 없음
- GitHub-hosted ubuntu-latest, Node.js 22에서 검증
- git diff --check 통과
- README 영문·한글 갱신 완료
- 임시 회귀 테스트 workflow 삭제 완료
- 작업 브랜치: review/2026-11-30-listing-price-history
- 최종 코드 commit: 92cce3e1ea74df2f2c616ef42b950ea4b19bccfa
- 문서 및 workflow 정리 commit: 4537b534247d74497b39edb0b25f1d63e52ac66a
- main 병합 및 운영 맥 반영 대기

## 운영 제약
- Mac launchd 단독 운영, 매시 17분·47분, RunAtLoad=false
- 운영 상태 초기화 및 임의 변경 금지
- 별도 승인 없이 실제 수집·Telegram 전송·kickstart 금지
- launchd 설정 및 기존 운영 환경 유지
- 비밀값과 인증 URL 기록 금지

## 운영 경로
- 상태: $HOME/Library/Application Support/sentinel-o-car/state.json
- 로그: ~/Library/Logs/sentinel-o-car/YYYY-MM-DD.log
- label: com.xmfldksl.sentinel-o-car

## 다음 할 일
- AI 기록 commit 후 main 병합
- 운영 맥에서 git pull 및 npm test
- 다음 정기 실행에서 정상 동작 확인
- 기존 Secrets·Variables 및 자기호스팅 러너 정리는 별도 결정 대기
- plist 템플릿의 기존 주석은 유지

## 최신 문서
- ai/notes/2026-11-30-gpt-report-listing-price-history.md
- ai/notes/2026-10-29-claudecode-report-actions-reference-cleanup.md
- ai/notes/2026-10-28-claudecode-report-workflow-removal.md
