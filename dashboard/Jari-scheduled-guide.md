# 자리 있음 v0.5 Midnight Lounge Table 후보 · 단일 Worker

기준 커밋 29f6177bd938b28e6f4f5a74a7f10cec8fc02384. 변경한 소스와 고정 자산을 로컬에서 묶었다. 번들의 base 표시는 기준 커밋이다. 이 후보에는 별도의 공개 커밋이나 배포 버전이 없다.

## 재현

Node 24, esbuild 0.28.2, Miniflare 5.20261217.1이 설치된 환경에서 dashboard 폴더로 이동한다.

```sh
node build-dashboard-scheduled.mjs ..
node test-scheduled.mjs
sha256sum -c Jari-scheduled-SHA256.txt
```

빌더는 worker.mjs, reunion.mjs, decisions.mjs, neon.mjs, reality.mjs, compare-week.mjs, generated.mjs, sync.mjs 및 공유 PNG 13개의 SHA-256을 확인한다. 파일 변경 시 해시 불일치로 중단한다. UTF-8 LF를 유지한다. 테스트는 cf 메타데이터 조회를 끄고 외부 요청을 모의 처리한다. 저장소 루트의 node edge_test.mjs는 Python 3과 Node 24를 사용한다.

단일 ESM Jari-dashboard-scheduled.js에 fetch와 scheduled 및 공유 이미지가 있다. 기존 DB 바인딩, 데이터베이스 스키마와 예약 핸들러를 유지한다. 원격 데이터 초기화나 새로운 예약이 필요하지 않다. 기존 Secret과 실행 조건을 변경하지 않는다. 별도 승인 전에는 게시하지 않는다. 배포 승인 후 실제 비로그인 경로, 원본 링크, 모바일 화면과 실제 CPU를 재확인한다. 주간 데이터와 대안은 날짜 및 조건에 따라 달라진다.
