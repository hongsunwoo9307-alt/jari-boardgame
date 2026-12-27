# 자리 있음 실측 표시 수정본

기준 커밋은 6d553cdf84860a3865dfcece06ade56c48f20616이다. 해당 커밋에 이 ZIP의 6개 파일을 같은 경로로 덮어쓴다. 기존 Worker의 유효한 실측 캐시가 있을 때만 하단에 GenRank API 실측 캐시를 표시한다. 무자료·만료·DB 조회 오류와 질문 예시에서는 기존 표시가 유지된다. 예약 실행, 캐시, D1, 외부 요청, 배정 계산은 바꾸지 않았다.

## 로컬 재현

전체 Git 이력과 Node 24, esbuild 0.28.2, miniflare 5.20261217.1이 필요하다. dashboard 폴더에서 실행한다. 빌드는 기준 커밋의 생성 데이터와 sync.mjs, PNG 13개에 SHA-256으로 검증한 수정 worker.mjs를 결합한다. UTF-8 LF로 유지한다.

```sh
node build-dashboard-scheduled.mjs ..
node test-scheduled.mjs ..
sha256sum -c Jari-scheduled-SHA256.txt
```

테스트는 모의 데이터와 임시 로컬 D1만 사용한다. 루트 worker.mjs와 대시보드용 단일 파일을 구분한다. 승인 후 대시보드 편집기에는 dashboard/Jari-dashboard-scheduled.js만 사용한다. 기존 바인딩과 예약 설정을 유지하고 키를 파일에 넣지 않는다. 적용 후 비로그인으로 홈 하단, 합성 질문과 공유 이미지를 확인한다.
