# 자리 있음 · fetch + scheduled 대시보드 빌드

**편집기에 넣는 파일은 Jari-dashboard-scheduled.js 하나다.** 이전 fetch 전용 파일은 별도 보존했다. 이번 작업에서 원격 서비스, 실제 키, Cron, GitHub 저장소를 변경하지 않았다.

## 고정 원본과 차이

- [공개 소스](https://github.com/hongsunwoo9307-alt/jari-boardgame/commit/935ba02707d91c6571aade8a675379883a3ee56c) 전체 SHA는 935ba02707d91c6571aade8a675379883a3ee56c이다. 트리는 004b06af56fe94a586e6bf9eca9701b9084cb7db이다.
- build-dashboard-scheduled.mjs는 원본 Git 객체에서 worker.mjs, generated.mjs, sync.mjs 및 PNG 13개를 읽는다. 다른 커밋에서 스크립트를 실행해도 이 원본이 있어야 하며 트리가 다르면 중단된다. 수정된 작업 폴더 파일이나 로컬 설정은 읽어 번들에 넣지 않는다.
- 단일 ESM의 기본 내보내기는 fetch와 scheduled 두 메서드다. GET 및 HEAD의 정확한 /share/*.png 13개 경로를 내장 이미지로 제공한다. 그 밖의 요청은 원본 fetch에 위임한다. scheduled는 원본 함수를 직접 참조한다. 원본의 D1 쿼리, 제약 계산과 API 활성화 조건을 바꾸지 않았다. 파일은 GitHub 원본과 별도의 생성물이다.
- 이미지 요청도 Worker 실행량에 포함된다. 정적 자산 서비스의 모든 CDN 기능을 복제하지는 않는다. ASSETS 바인딩은 필요 없다.

## 기존 Worker에 적용할 때

1. 승인된 관리자가 대시보드의 기존 Worker와 버전 ID를 확인한다. Bindings에서 기존 D1 변수명 DB를 유지한다. DB를 재생성하거나 테이블을 초기화하지 않는다.
2. **이번 단계에서는 GENRANK_API_KEY, SYNC_ENABLED, Cron 모두 미설정으로 유지한다.** Edit code에서 기존 코드를 백업한 뒤 JS 전체를 붙여넣는다. 파일을 UTF-8 텍스트로 열며 브라우저 콘솔에 붙이지 않는다. 첫 줄과 마지막 줄은 아래와 같다.

```text
// Jari dashboard | 935ba02707d91c6571aade8a675379883a3ee56c | fetch + scheduled
// END JARI 935ba02707d91c6571aade8a675379883a3ee56c
```

3. 대시보드에서 오류나 잘림이 있으면 배포를 중단한다. 별도 배포 승인 후 로그인하지 않은 창에서 홈·게임·카테고리·질문·공유 그림과 불참자 재배치를 검사한다. 자료가 없으면 홈에서 사양만 사용하고 질문 2개는 합성 예시로 표시한다.
4. 이후 실제 연동이 별도 승인된 경우에만 서버 Secret GENRANK_API_KEY, 정확한 문자열 yes인 SYNC_ENABLED, DB 바인딩 및 예약 이벤트가 모두 필요하다. 코드에 scheduled가 있어도 예약은 저절로 생성되지 않는다. 설정 변경을 적용할 때 플랫폼이 새 배포 버전을 생성할 수 있으나 JS 코드를 다시 만들 필요는 없다. 키를 채팅, 코드, 저장소 또는 시연 화면에 넣지 않는다.

## 제한과 테스트

같은 D1을 공유하는 이 갱신 경로에 한해 KST 날짜당 최대 한 번 예약한다. 랭킹과 매트릭스를 각각 최대 한 번 조회한다. 동일 주 자료가 있으면 다음 날에도 생략한다. 직전 주가 최신이면 다음 날 다시 확인할 수 있다. 요청은 최소 120초 간격으로 예약하며, 429·503은 응답 시점 기준 Retry-After와 다음 KST 자정 중 더 늦은 시각까지 차단한다. 동일 실행의 자동 재시도는 없다. 다른 서비스의 동일 키 사용량은 이 제한으로 관리되지 않는다.

Miniflare 로컬 workerd + 임시 D1에서 예약 이벤트 2회에 모의 요청 총 2건을 확인했다. 비활성 조건 5건은 호출 0회, 일요일 KST 동시 20건은 모의 요청 총 2회, 429·503은 90,000초 차단을 확인했다. 실제 외부 API 호출은 0회다. 12개 초기 HTML과 13개 PNG의 원본 일치, PNG GET/HEAD와 Content-Type, 자료 없음, 불참·복귀·390px 복사·인쇄·타이머와 320/390/820/1440px 화면을 검사했다. 실제 계정의 Cron, 원격 D1, 실측 API 응답, 편집기 붙여넣기 및 무료 CPU 한도는 미검증이다.

## 재현

Node 24, Git, esbuild 0.28.2 기준이다. build-dashboard-scheduled.mjs와 test-scheduled.mjs를 별도 폴더에 두고 아래 명령을 실행한다. 로컬에 전체 clone이 있다면 첫 명령을 생략하고 source 대신 해당 경로를 사용한다. 소스 ZIP만으로는 고정된 Git 객체를 확인할 수 없다.

```sh
git clone --no-checkout https://github.com/hongsunwoo9307-alt/jari-boardgame.git source
npm install --no-save --no-package-lock esbuild@0.28.2 miniflare@5.20261217.1
node build-dashboard-scheduled.mjs ./source
node test-scheduled.mjs ./source
```

실행 파일의 SHA-256은 1cee6954de76511226beea1997982861af7f6aae4a1ef190e01e68193967a9d0이다. 877,130바이트이며 gzip 레벨 9는 432,857바이트다. Wrangler 4.177.0 no-bundle dry-run은 856.57 KiB, gzip 423.02 KiB다. Windows에서는 Get-FileHash .\Jari-dashboard-scheduled.js -Algorithm SHA256으로 검증한다. 줄바꿈을 변환하면 값이 달라진다.

공개 저장소에는 검토 후 작은 빌드 스크립트와 가이드·검사 스크립트만 추가하면 된다. 빌드 입력 커밋과 스크립트 추가 커밋을 별도로 기록한다. 기존 공개 커밋에는 이 새 빌드 스크립트가 없다.
