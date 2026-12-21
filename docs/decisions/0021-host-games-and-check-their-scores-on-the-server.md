# 0021. mini game은 자기 origin에서 host, 점수는 서버가 검사

- 문제: 앱 asset으로 묶은 game은 추가마다 여러 곳 수정, 수정마다 앱 OTA, mini app과 다른 protocol
- 결정: game은 skkuverse-mini의 정적 site, 앱은 URL로 host, 결과는 callable로 제출

| ID | 결정 |
| --- | --- |
| D1 | game은 skkuverse-mini의 정적 site |
| D2 | 신뢰는 종류마다 따로 |
| D3 | protocol은 `@skkuverse/miniapp` 하나 |
| D4 | run과 결과는 callable로 |
| D5 | registry가 노출 결정, 끄는 switch도 registry |
| D6 | run의 가치를 보여 주는 화면은 native |
| D8 | page는 native API에 닿지 않음 (App Store guideline 4.7) |

## 결정

### D1. game은 skkuverse-mini의 정적 site

- 결정: game마다 skkuverse-mini의 정적 site, origin `<id>.game.skkuverse.com`
  - script는 같은 origin의 hash 붙은 파일
  - game과 mini app은 CLI, spec과 rule ID, id namespace 하나를 공유
  - `/m/<id>` link와 analytics item id는 두 종류 중 하나만 가리킴
- 결정: 기기에서 지키는 경계는 host의 grant (D2)
  - page는 배포 권한이 있는 사람이 바꿀 수 있음
- 결정: game 수정은 skkuverse-mini 배포만, host의 first-party config가 그대로면 앱 OTA 없음
- 근거: mini app은 앱마다 폴더 하나, 검사, 배포, 서버 registry를 이미 갖춤
- 감수: hosted game의 첫 실행은 network 필요
  - HTML은 재검증, web view cache로 offline 실행 불가
  - host는 retry 상태 표시, `game.ready`를 보내지 않은 page는 run 시작 없음

### D2. 신뢰는 종류마다 따로

- 결정: 신뢰를 주는 것은 mini app과 game이 공유하지 않음
  - `GET /app/config` origin 목록: mini app은 `webview.bridgeOrigins`·`miniapps.origins`, game은 `games.origins`
  - `games.origins`는 origin → id map
  - 서버 코드: `MINIAPP_ID_BY_FIRST_PARTY_ORIGIN`, `GAME_ID_BY_FIRST_PARTY_ORIGIN`
  - registry: `GET /miniapps`, `GET /games`·`GET /games/:id`
  - host: mini-app shell, game 화면 (`/games/[id]`)
  - grant: mini-app method만, `game.*` notification만 (`GAME_GRANTS`)
- 결정: game origin은 mini-app 목록에 없음
  - mini-app shell, `openWebView`의 mini-app routing, 서버 shell-manifest poller가 game origin을 보지 않음
- 결정: game 화면은 message를 보낸 문서의 origin으로 grant 판단
  - 연 id에 `games.origins`가 대응한 origin과 대조
  - 그 origin 밖 navigation 거부
  - 모든 request에 `unsupported` 응답
- 결정: mini-app shell은 mini-app method만 grant하는 타입, `game.*`는 버림
- 결정: 새 game origin은 서버가 목록에 올리기 전까지 grant 없음 (umbrella ADR 0005 네 번째 불변식)
- 결정: registry 항목은 열지 여부와 위치만
  - id, 그 id에 대응한 origin의 `entryUrl`, `enabled`, `minHostProtocol`
  - 제목, 문구, overlay, 색, 점수 형식, board는 앱의 first-party config
  - 이 build에 config 없는 항목은 무시
- 감수: 새 game은 first-party config를 담을 앱 release 필요
- 기각: `.mini.` 아래 game, 공유 origin map에 kind flag
  - 모든 소비자가 game 제외를 배워야 함, 하나라도 놓치면 game이 모든 mini-app grant 획득

### D3. protocol은 `@skkuverse/miniapp` 하나

- 결정: game은 miniapp envelope의 `game.*` namespace 사용
  - page notification: `game.ready`, `game.start`, `game.phase`, `game.layout`, `game.haptic`, `game.over`
  - host event: `game.init`, `game.pause`, `game.resume`, `game.sound`, `game.reset`, `game.restart`, `game.revive`
  - envelope version 불변
- 결정: `game.init`이 host의 game protocol(`GAME_PROTOCOL`) 전달
  - 더 새 host용 page는 이 host에 없는 것을 없음으로 처리
  - registry `minHostProtocol`은 host가 비켜 갈 수 없는 page 변경용
- 결정: page는 `@skkuverse/miniapp/game`의 `bootGame`으로 시작
  - game 코드 전에 page guard 설치
  - 정해진 시간 동안 `window.skkuverse`를 기다린 뒤 `game.ready`
  - `game.init` 전에는 run 시작 없음
- 결정: host는 content load 전과 load 끝에 bootstrap 주입
  - Android는 첫 주입을 곧 교체할 문서에서 실행 가능
- 근거: miniapp envelope에 응답이 정확히 하나인 request와 host event가 이미 있음

### D4. run과 결과는 callable로

- 결정: 앱은 run과 board 항목을 쓰지 않음, callable 둘을 호출
  - 앱은 `users/{uid}/gameRuns`와 `leaderboards/{gameId}/scores`를 읽기만 함
- 결정: `startRun`: run을 arm할 때 `{ gameId, runId }`로 호출, 로그인한 계정 그대로
  - run id는 앱이 정함, arm은 동기
  - uid가 바뀐 sign-in 뒤 `claimRun`으로 run 이동
- 결정: `submitScore`: 항목 field와 page가 지정한 scoring version으로 호출
  - 반환된 rank 표시
  - 오류 code마다 제출 상태 하나
- 결정: page가 `game.over`에 scoring version `<gameId>@<n>` 지정, host는 읽지 않고 전달
- 감수: callable이 run과 board 사이에 위치, cold start가 rank를 늦춤
  - 쓰기는 결과 panel이 뜬 뒤
- 기각: 클라이언트가 board 항목 쓰기
  - 클라이언트가 쓴 결과는 클라이언트만큼만 신뢰

### D5. registry가 노출 결정, 끄는 switch도 registry

- 결정: 앱은 game id를 세 상태 중 하나로 결정
  - Hosted: 목록에 있음, enabled, `minHostProtocol`이 host protocol 이하, `entryUrl` page를 엶
  - Hidden: 목록에 있으나 disabled이거나 너무 새것
  - Unknown: 목록에 없음, 또는 registry 불통에 cache 없음
  - Hidden과 Unknown은 tile 없음, link는 home
- 결정: `entryUrl`은 https이고 그 id에 `games.origins`가 대응한 origin일 때만 엶
  - tile과 열기가 같은 판단, 탭해도 안 열리는 game의 tile 없음
- 결정: registry 응답 전 도착한 탭과 link는 응답을 기다림
  - mini-app 상세와 같은 read timeout과 cache 사본
- 결정: game을 끄는 switch는 registry 항목의 disable이나 삭제 하나
  - registry cache 수명 안에 반영
  - page는 unpublish 없이 숨김
  - 잘못된 앱 번들은 여느 OTA처럼 rollback
- 감수: registry가 목록에 올려야 앱이 game 표시
  - registry를 못 읽고 cache도 없는 build는 game tile 없음, game link는 home

### D6. run의 가치를 보여 주는 화면은 native

- 결정: 결과 panel, 광고 보상 revive, overlay, 문구, board, Hall of Fame, player profile은 앱에 둠
  - game source import 없음
- 결정: page는 `game.ready`와 `game.layout`으로 host가 위에 그릴 사각형 보고
  - suika 제목은 page가 보고한 사각형에 배치

### D8. page는 native API에 닿지 않음 (App Store guideline 4.7)

- 결정: game은 binary 밖 first-party HTML5 page
- 결정: page는 semantic notification만 보냄 (haptic 종류, phase, 결과)
  - 각 notification의 동작은 host가 결정
  - sign-in, 광고, storage, board는 host
  - haptic과 광고 조건 revive는 page가 이름으로 요청하는 host 기능
- 결정: game method 추가 전 page에 기기 기능을 주지 않는지 확인
- 근거: guideline 4.7은 binary 밖 HTML5 mini app·mini game 허용, Apple 허가 없는 native API 노출 금지
