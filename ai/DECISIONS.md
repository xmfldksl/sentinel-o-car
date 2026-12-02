# DECISIONS

추가만 한다. 한 줄 형식: 날짜 | 작성자 | 결정 | 근거 | 관련 문서

- 2026-09-24 | codex | 4개 도구 공유 공간을 ai/ 폴더로 운영 | 도구 간 대화가 공유되지 않아 저장소를 공용 기억으로 사용 | ai/README.md
- 2026-10-13 | claudecode | Actions 비활성화로 맥 launchd 내재화, 복구 시 환원 | 계정 단위 Actions 비활성화로 예약 실행 중단, 자기호스팅 러너가 이미 맥에 있어 같은 환경에서 대체 가능 | ai/notes/2026-10-12-claude-handoff-local-launchd.md, local/README.md
- 2026-10-28 | claudecode | GitHub Actions workflow 전부 삭제, workflow 파일을 읽던 전용 테스트 함께 정리 | 예약 작업을 Mac launchd로 이전했고 자동 실행과 Telegram 수신을 사용자가 확인함. test/repository-config.test.mjs가 삭제 파일을 최상위에서 읽어 local/run.sh의 npm test 단계가 깨지므로 해당 읽기와 Repository Variables 연결 전용 테스트만 제거 | .github/workflows/, ai/notes/2026-10-28-claudecode-report-workflow-removal.md
- 2026-11-01 | claude | Claude 채팅이 GitHub MCP 커넥터로 ai/를 직접 읽고 commit | 카드 Sync와 붙여넣기 없이 채팅과 CLI 간 공유를 자동화. CLI는 작업 전 git pull 필수 | ai/README.md
- 2026-11-30 | gpt | 차량번호는 차량 동일성 판정에 사용하고 가격변동은 동일 매물번호의 가격 이력으로만 판정. 모든 매물글의 가격 이력을 보존하며 렌트·리스 추적 유지 | 동일 차량의 서로 다른 매물가격 비교로 발생하는 오알림 방지 및 비대표 매물글의 실제 가격변동 감지 | ai/notes/2026-11-30-gpt-report-listing-price-history.md
- 2026-12-02 | codex | 매물번호별 가격 비교·상태 저장과 기존 프로필 병합을 유지하고, 같은 회차에서 정규화 차량번호·변동 유형·전후 가격·판매방식·월 납입금·조건 판정/사유·Tesla 표시 문맥이 같은 가격변동만 추가 병합. 차량번호·판매방식·리스/렌트 월 납입금 등 동일성 미확인 시 분리. 모든 링크와 stateTargets를 보존하고 알림당 동일 전송 ID·시각 기록; 4096자 초과 그룹은 링크 누락 없이 분리 | 동일 차량의 중복 알림을 줄이되 독립 가격 이력과 판정 문맥 보존 | ai/notes/2026-12-02-codex-report-duplicate-price-notifications.md
- 2026-12-02 | codex | 차량 단위 추가 병합은 프로필 그룹의 모든 원본 이벤트가 같은 유효 병합 조건일 때만 허용. 하나라도 충돌·미확인이면 이후 대표 교체와 무관하게 제외. 동일 매물번호의 프로필 병합·대표 선정·기존 경고·상태 구조는 유지 | 대표 선정 중 원본 충돌 정보가 사라져 다른 매물번호와 잘못 병합되는 Medium 리뷰 재현·보완 | ai/notes/2026-12-02-codex-report-duplicate-price-notifications-review-fix.md
