# 인수인계: 매물번호별 가격변동 개선 운영 반영

작성자: gpt
날짜: 2026-11-30
대상: codex 또는 claudecode

## 프로젝트
- 경로: $HOME/Projects/sentinel-o-car
- 저장소: git@github.com:xmfldksl/sentinel-o-car.git
- 기준 branch: main
- 원격 main 확인 commit:
  02ec8d5e7b1d4dfad46d0fb47bb979de27bbda7a
- PR #2 병합 완료

## 작업 목적
- 회사 환경에서 완료한 코드 수정사항을 운영 맥에 반영
- 기존 운영 상태 및 예약 실행 설정 유지
- 로컬 테스트 및 운영 정상 동작 확인
- AI 공유 공간에 최종 결과 기록

## 먼저 확인할 파일
- ai/CONTEXT.md
- ai/README.md
- ai/notes/2026-11-30-gpt-report-listing-price-history.md
- AGENTS.md
- README.md
- config.json
- local/README.md
- local/run.sh

## 현재 완료 상태
- 동일 차량의 매물글 간 가격변동 오알림 수정 완료
- 매물번호별 독립 가격 이력 저장
- 기존 대표 유지 및 비대표 매물글 가격변동 감지
- 렌트·리스 매물글 추적 유지
- 기존 v2 상태 호환성 검증 완료
- 차량 단위 삭제 및 재등록 유지
- 신규 회귀 테스트 5개 통과
- 전체 npm test 256개 통과
- git diff --check 통과
- README 갱신 완료
- 임시 GitHub Actions workflow 삭제 완료
- AI 공유 공간 기록 완료
- main 병합 완료
- 운영 맥 반영만 남은 상태

## 작업 절차

### 1. 로컬 환경 확인
- 저장소 경로 및 origin 확인
- 현재 branch, HEAD, git status 확인
- 미완료 변경 또는 로컬 고유 커밋 확인
- Node.js 및 npm 버전 확인
- launchd 등록 상태 확인
- 현재 실행 중인 수집 프로세스 및 lock 확인
- 다음 예약 시각과 작업 시간 충돌 여부 확인
- 미완료 변경이나 실행 중인 작업이 있으면 임의 처리하지 말고 중단 및 보고

### 2. 기존 운영 상태 확인
- 실제 적용되는 STATE_PATH 확인
- 기본 경로:
  $HOME/Library/Application Support/sentinel-o-car/state.json
- 기존 상태 파일 존재 여부 및 schemaVersion 2 확인
- 프로필별 저장 매물 수와 초기화 여부 확인
- 기존 상태 파일을 저장소 외부에 안전하게 백업
- 백업 파일 접근 권한 제한
- 상태 파일 원문 및 개인정보 출력 금지
- 상태 파일 초기화 또는 재생성 금지

### 3. 최신 코드 반영
- main 브랜치 및 작업 트리 정상 확인 후 진행
- git pull --ff-only origin main
- PR #2 병합 커밋 포함 여부 확인
- 원격 main과 로컬 main 일치 여부 확인
- 최신 ai/CONTEXT.md 및 관련 보고서 확인
- 본 인수인계 문서를 ai/notes/에 저장

### 4. 로컬 검증
- npm test 실행
- 전체 256개 통과, 실패 및 skip 0개 확인
- git diff --check 실행
- 기존 운영 상태 파일이 테스트로 변경되지 않았는지 확인
- config.json 및 환경 설정 변경 여부 확인
- 테스트 실패 시 추가 운영 작업 중단 및 원인 보고

### 5. 운영 검증
- launchd 기존 등록 상태 유지 확인
- label: com.xmfldksl.sentinel-o-car
- 매시 17분·47분 예약 유지
- RunAtLoad=false 유지
- 일별 로그 경로:
  $HOME/Library/Logs/sentinel-o-car/
- 코드 반영 이후 자연 발생한 정기 실행이 있으면 결과 확인
- 테스트 단계 및 수집 완료 여부 확인
- 종료 코드 및 실제 앱 완료 기록 확인
- 기존 상태 보존 및 매물번호별 가격 이력 확인
- 대표 변경에 따른 오알림 발생 여부 확인 가능한 범위에서 점검
- 정기 실행 전이라면 운영 검증 대기로 기록
- 정기 실행을 강제로 시작하거나 대기 루프 실행 금지
- Telegram 실제 수신 여부는 사용자 확인과 구분해 기록

## 금지 작업
- 기존 미완료 변경의 reset, checkout, 삭제
- 강제 pull 또는 force push
- 운영 상태 초기화 및 임의 수정
- .env.local 수정
- config.json 변경
- launchd 재설치 및 설정 변경
- launchctl kickstart
- local/install.sh 실행
- local/uninstall.sh 실행
- local/run.sh 수동 실행
- npm run scrape 실행
- 실제 Telegram 테스트 전송
- GitHub Actions 재생성
- 기존 테스트 삭제 또는 assertion 약화
- 무관한 코드 수정 및 리팩터링
- 비밀값, 인증 URL, 상태 파일 원문 출력 및 commit

## 완료 시
- ai/templates/report.md 형식 사용
- ai/notes/2026-11-30-작성자-report-listing-price-deployment.md 작성
- 실제 작성자 코드 사용
- ai/CONTEXT.md 갱신, 50줄 이내 유지
- 이번 작업으로 새로운 결정이 없다면 DECISIONS.md 유지
- 실제 운영 검증 완료 여부를 명확히 구분
- 기존 작업 보고서 변경 금지
- 인수인계 및 보고 문서만 별도 commit
- 검증 후 origin/main에 push

## commit 메시지
docs(ai): record listing price deployment / 매물번호별 가격변동 개선 운영 반영 기록

## 최종 보고
- 로컬 경로 및 branch
- 반영 전후 HEAD
- Node.js 버전
- 전체 테스트 통과·실패·skip 수
- git diff --check 결과
- 기존 상태 파일 보존 및 백업 여부
- launchd 등록 및 예약 상태
- 정기 실행 확인 결과
- Telegram 수신 확인 여부
- AI 공유 공간 변경 파일
- 최종 commit hash 및 push 여부
- 미완료 항목 및 남은 제한사항

실제로 수행하지 않은 작업은 완료로 보고하지 않는다.
