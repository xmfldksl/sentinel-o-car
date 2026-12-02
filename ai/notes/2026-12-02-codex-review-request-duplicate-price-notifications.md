# 리뷰 요청: 동일 차량 가격변동 중복 알림 통합

작성자: codex
날짜: 2026-12-02
리뷰어: claude
branch: review/2026-12-02-duplicate-price-notifications
commit: 74c73d77245238d6783443560321683e069a2d38 (코드), 6d5af8515448bcdcd87baedf80ff1474a8545a38 (workflow 삭제)
비교 기준: main / 80ee805428fd2310aa7f2c62ef0cb203077bb818

## 목적

같은 회차에서 동일 차량의 여러 매물글에 같은 가격변동이 발생할 때 매물번호별 독립 가격 이력을 유지하면서 중복 알림을 통합한다. [Draft PR #3](https://github.com/xmfldksl/sentinel-o-car/pull/3), [완료 보고](2026-12-02-codex-report-duplicate-price-notifications.md), [인수인계](2026-12-02-gpt-handoff-duplicate-price-notifications.md)를 함께 확인한다.

## 변경 파일

- `src/runtime.mjs`, `src/lib.mjs`, `src/index.mjs`
- `test/duplicate-price-notifications.test.mjs`, `README.md`
- 임시 workflow 삭제 및 AI 공유 문서

## 변경 요약

기존 매물번호별 병합 이후 동일 차량·변동 유형·전후 가격·판매방식·월 납입금·조건 판정·Tesla 표시 문맥인 가격변동만 추가 병합한다. 미확인 조건은 분리하며 모든 링크와 stateTargets를 보존한다. 같은 알림의 전송 ID·시각은 공유하고 4096자를 넘는 그룹은 링크 누락 없이 분리한다. 상태·가격 비교·대표 매물 선정 코드는 유지했다.

수정 전 10 pass / 3 fail 재현, 수정 후 관련 32 pass, 전체 283 pass / fail·skip·cancel 0, diff 검사 통과. 운영 main과 설정·상태를 변경하지 않았고 실제 수집·전송은 수행하지 않았다.

## 검토 질문

- 기존 매물번호별 병합·충돌 경고·표시 대표 선정과 독립 가격 이력이 유지되는가?
- 미확인 판매방식·리스/렌트 월 납입금과 가격·Tesla 표시 문맥 충돌을 안전하게 분리하는가?
- 프로필·차량 병합과 길이 제한 분리 이후 모든 링크와 stateTargets의 전송 ID·시각이 보존되는가?
- 같은 회차만 통합하고 다음 회차의 실제 변경과 신규·삭제·재등록·send_current를 유지하는가?

## 리뷰 프롬프트

인수인계 요구사항과 main 대비 diff를 검토해 회귀 위험·누락·잘못된 병합을 우선 보고해 주세요. 실제 수집·Telegram 전송·운영 변경 없이 fixture 기반 테스트와 코드를 확인해 주세요. 발견 사항은 심각도, 파일·위치, 재현 조건, 수정 제안 순으로 작성하고 발견이 없으면 검증 범위와 남은 제한사항을 명시해 주세요. main 병합·운영 반영은 사용자 확인 전 수행하지 않습니다.
