# 보고: 매물번호별 가격변동 추적 개선

작성자: gpt
날짜: 2026-11-30

## 확인된 원인
- 동일 차량의 서로 다른 매물글 간 가격을 비교하여 가격변동 오알림 발생
- 차량당 대표 매물글 하나만 저장하는 기존 구조가 원인
- 고정된 매물가격으로 5회 수집 시 가격변동 오알림 4건 재현

## 변경 파일
- src/index.mjs
- src/lib.mjs
- test/index-profiles.test.mjs
- test/listing-deletion.test.mjs
- test/listing-price-history.test.mjs
- test/vehicle-identity.test.mjs
- README.md

## 수정 내용
- 차량번호는 차량 동일성 식별에 사용
- 가격변동은 동일 매물번호의 마지막 확정 가격과 비교
- 동일 차량의 모든 매물번호별 가격 이력 보존
- isRepresentative 필드로 대표 매물글 구분
- 기존 대표가 계속 검색되면 대표 유지
- 대표 변경과 검색 순서 변경만으로 알림을 생성하지 않음
- 비대표 매물글의 실제 가격변동도 해당 링크로 알림
- 기존 차량의 새 매물번호는 최초 가격만 저장
- 상세 조회 실패 시 마지막 확정 가격 보존
- 차량번호 미확인 임시 대표보다 기존 확인 대표 우선
- 차량 단위 삭제 및 재등록 처리 유지
- 새 매물번호 재등록 시 자체 가격 이력이 없으면 가격확인불가
- 렌트·리스 매물글 추적 및 월 납입금 분리 유지
- 기존 v2 상태 초기화 및 스키마 변경 없음
- README 영문·한글 갱신
- 버전 1.1.0 유지

## 테스트 결과
- 수정 전 신규 회귀 테스트: 1 pass, 4 fail
- 수정 후 신규 회귀 테스트: 5 pass, 0 fail
- 전체 테스트: 256 pass, 0 fail, 0 skip
- git diff --check: 통과
- 실행 환경: GitHub-hosted ubuntu-latest, Node.js 22
- fixture 기반 검증
- 기존 테스트 삭제 및 skip 없음

## Git
- branch: review/2026-11-30-listing-price-history
- 기준 main: 0f48c76ca480ab1f350e1e83766ce7365b7f8442
- 최종 코드 commit: 92cce3e1ea74df2f2c616ef42b950ea4b19bccfa
- README 및 임시 workflow 정리 완료 commit: 4537b534247d74497b39edb0b25f1d63e52ac66a
- Pull Request: 미생성
- GitHub Actions: 전체 테스트 및 diff 검사 통과

## 남은 제한사항
- main 병합 미완료
- 운영 맥 반영 미완료
- 실제 엔카 수집 및 Telegram 전송 미검증
- 목록 관측가격 변화 등 기존 상세 조회 조건 유지
- 목록 변화 없이 상세 가격만 변경되는 경우 즉시 감지 보장 없음
- 운영 상태 파일 초기화 금지
- launchd 설정 변경 불필요

## 정리
- 임시 회귀 테스트 workflow 삭제 완료
- 신규 회귀 테스트는 영구 유지
- 운영 상태 파일 및 config.json 변경 없음
- 실제 수집, Telegram 전송, launchd 변경 없음
