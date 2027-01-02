# 자리 있음

가족 모임에서 보유한 보드게임별 정원·연령·예상 시간과 테이블 수를 비교해 전원이 참여할 자리를 정합니다. 인원 제약을 충족하는 후보끼리만 주간 순위 변화와 모델별 언급률을 비교합니다. [GenRank.com의 한국 보드게임 및 퍼즐 자료](https://www.genrank.com/ko-kr/c/products-baby-boardgames)는 실제 재미나 수요를 나타내지 않습니다.

## v0.6 · [인원이 한 명 달라져도 되는 최소 가방](V06.md)

[8명, 60분, 다섯 게임으로 시작](https://jari-boardgame.hongsunwoo9307.workers.dev/?duration=60&carcassonne=1&dixit-2021-refresh=1). 인원별 자리표를 펼쳐 보세요. 측정 주에 따라 선택은 달라집니다. 출처: GenRank.com

## v0.5 기능

[한 사람이 더 오면? 검토 방법과 데이터 근거](QA.md)를 먼저 확인하세요.

상자 추가는 확보 확인 후에만 적용됩니다. 사양, 이번 주 순위, 주간 변화 기준을 바꿔 첫 회 여유 좌석을 확인하세요. 이 수치는 정원에서 배정 인원을 뺀 값입니다. 모델별 재계산은 같은 기간과 분모의 관측치로 후보별 종목 언급률을 평균한 비교입니다. 공동 1위는 집계에서 제외하며 단독 선택이 둘 미만이면 판단을 보류합니다.

Worker 화면에서 참가자 칩을 누르면 불참 여부를 확인합니다. 두 명까지 불참 처리하거나 복귀할 수 있습니다. 전원 배정이 성립하지 않으면 일부 참가자를 임의로 배정하지 않습니다. 대안은 실제 보유 수량 또는 시간 한 가지를 바꾼 뒤 전원 배정이 성립한 경우에만 제시합니다.

주간 비교에서는 같은 조건에 두 주의 순위를 각각 적용한 결과와 제품 사양만 쓴 결과를 구분합니다. 모델별 언급률은 공통 모델의 유효한 4주 집계로 계산합니다. 과거 모델별 기록을 대신 추정하지 않습니다. 조건 저장은 브라우저에 한정됩니다.

단일 파일 배포 절차와 검증은 [대시보드 가이드](dashboard/Jari-scheduled-guide.md)를 따릅니다. 기존 서비스의 데이터베이스와 비밀 설정은 그대로 유지합니다. 아래의 별도 배포 구성은 신규 설치를 위한 참고입니다.

## 실행과 검증
Node 24와 Python 3.11 이상을 기준으로 합니다. 저장소에는 미리 렌더링한 HTML을 포함한 generated.mjs가 있어 Workers Builds의 별도 빌드 명령은 필요 없습니다.

```sh
node local.mjs
```

http://127.0.0.1:8768/ 에서 실행됩니다. D1과 키가 없어도 제품 사양만으로 작동합니다. 질문 두 페이지는 합성 시연용입니다. 로컬 검증은 실제 키가 없는 환경에서 아래와 같이 실행합니다.

```sh
python3 build.py
(cd python && python3 -m unittest -v)
node edge_test.mjs
```

Python Playwright와 Chromium을 준비한 경우 위 로컬 서버 실행 중 별도 터미널에서 python3 browser_edge.py로 모바일 조작을 확인할 수 있습니다.

## 배포 구성
- Worker 진입점은 worker.mjs입니다. sync.mjs가 D1 조회와 선택적 동기화를 담당하고 generated.mjs는 12개 경로의 초기 HTML과 배치 후보를 포함합니다. public/share에는 OG 이미지가 들어 있습니다. HTML 경로는 홈, 게임 8개, 카테고리 1개, 합성 질문 2개입니다. 나머지 파일은 로컬 검증·재생성용입니다.
- Workers Builds에서 이 폴더의 **내용**을 저장소 최상위에 두고 Worker 이름을 jari-boardgame으로 맞춥니다. 빌드 명령은 비워 두고 배포 명령은 npx wrangler deploy입니다. 정적 파일만 업로드하면 SSR이 동작하지 않습니다.
- 이 공개 구성에는 계정별 D1 식별자, 시크릿, 예약 실행 설정이 없습니다. 배포 후 Workers & Pages → Worker → Bindings → Add binding → D1 database에서 기존 데이터베이스를 선택하고 변수 이름 DB로 연결합니다. 기존 D1의 SQL 콘솔에 schema.sql의 두 문장을 순서대로 실행해야 합니다. 이미 같은 이름의 테이블이 있다면 PRAGMA table_info(jari)로 열 구성을 먼저 비교합니다. 이 SQL은 기존 열을 수정하지 않습니다.
- 저장소의 Wrangler 설정으로 다시 배포할 때 대시보드 바인딩이 제거될 수 있습니다. 자동 재배포를 주의하고 새 배포마다 DB 연결을 확인하세요. 앱은 연결이 없어도 사양 화면을 표시하므로 200 응답 자체가 DB 연결 확인은 아닙니다.
- API 사용을 따로 승인할 때까지 GENRANK_API_KEY, SYNC_ENABLED와 Cron을 모두 비워 둡니다. 런타임 Secret 값은 Git, 프런트엔드, 빌드 설정에 넣지 않습니다. 실제 갱신에는 별도 Cron과 런타임 설정이 모두 필요합니다. HTTP 요청은 캐시만 읽습니다.
- 승인 후 사용할 GenRank API v2의 GET 경로는 /categories/products-baby-boardgames/rankings 와 /categories/products-baby-boardgames/matrix 입니다. language=ko, 최대 5개 pin을 사용합니다. 실측 자료가 없으면 사양 전용으로 돌아갑니다. 실제 키와 원격 실행은 검증하지 않았습니다.

[Worker Git 연결](https://developers.cloudflare.com/workers/ci-cd/builds/) · [빌드 설정](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [D1 연결](https://developers.cloudflare.com/d1/get-started/) · [GenRank 문서](https://www.genrank.com/data/api)
