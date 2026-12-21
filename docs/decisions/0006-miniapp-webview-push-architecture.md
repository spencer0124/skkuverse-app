# 0006. 미니앱은 전용 shell, origin별 권한, 추가만 하는 계약, 서버 발송 push

- 문제: 미니앱은 앱과 함께 갱신되지 않는 외부 web 콘텐츠, 옛 build에서도 동작해야 함
- 결정: 미니앱 shell과 범용 web view 분리, message마다 origin으로 권한 결정, 계약은 추가만

| ID | 결정 |
| --- | --- |
| D1 | 미니앱 host와 범용 web view는 별도 화면 |
| D2 | 미니앱 registry는 서버가 제공 |
| D3 | first-party 미니앱은 SDK를 npm으로 bundle |
| D4 | 미니앱 bridge는 미니앱 전용 통로 |
| D5 | 버전은 handshake로 협상 |
| D6 | push 구독은 `miniapp:<id>` topic, 앱은 의도만 기록 |
| D7 | 미니앱 push는 서버에서만 시작 |
| D8 | push 탭은 기존 미니앱 link 경로로 처리 |
| D9 | 범용 `/webview`는 origin gate 뒤에서만 권한 부여 |
| D10 | 미니앱 계약은 추가만 |

## 결정

### D1. 미니앱 host와 범용 web view는 별도 화면

- 결정: 등록된 미니앱은 `/mini-app`, 그 밖 URL은 `/webview`
  - `/mini-app` route에는 미니앱 id와 경로만, URL 없음
  - 미니앱 origin의 URL은 `openWebView`가 그 미니앱 shell로 보냄
  - 두 화면을 함께 여는 helper 없음
- 근거: 옛 in-app browser는 공지 본문도 북마크·홈 추가가 있는 미니앱 chrome으로 엶

### D2. 미니앱 registry는 서버가 제공

- 결정: `GET /miniapps`, `GET /miniapps/:id`가 registry 제공
  - 미니앱 등록에 앱 출시 불필요
  - client는 payload `version`을 읽음, 없으면 1

### D3. first-party 미니앱은 SDK를 npm으로 bundle

- 결정: first-party 미니앱은 `@skkuverse/miniapp`을 npm에서 bundle
  - protocol 원본은 미니앱 저장소의 `@skkuverse/miniapp/protocol`
  - shell과 미니앱 상세 schema가 그 subpath를 import, 사본 없음
  - 옛 host 대응은 protocol이 담당
  - 모든 요청에 응답, 모르는 method는 `unsupported`
  - page는 `window.skkuverse.capabilities`에 있는 기능만 제공
- 근거: first-party 미니앱은 옛 bundle을 언제든 다시 build

### D4. 미니앱 bridge는 미니앱 전용 통로

- 결정: shell은 `@skkuverse/miniapp/protocol`만 사용, `@skkuverse/bridge` 미사용
  - 권한은 message마다 보낸 문서의 origin으로 결정
  - origin이 `webview.bridgeOrigins`에 있고 `miniapps.origins`가 shell의 미니앱 id로 매핑할 때만 권한
  - 다른 미니앱 page, 미니앱이 다른 origin에서 불러온 page는 권한 없음
  - 권한은 미니앱 method(`NOTIFY_METHODS`)만, `game.*` 없음
  - 권한 밖 알림은 버림, 권한 없는 origin의 요청은 `denied`
- 결정: page를 자기 미니앱에 묶음
  - iOS에서 다른 origin으로의 top frame 이동은 시스템 browser
  - Android는 frame 정보가 없어 고정 없음, header가 현재 origin을 따름
  - header는 자기 origin에서만 registry 이름·logo, 그 밖은 host 이름
  - bootstrap script는 시작 URL origin의 top window에서만 `window.skkuverse` 정의
  - 응답 전달 전 page origin 재확인
- 근거: first-party code는 신뢰, 제3자 미니앱은 불신, 경계는 origin과 capability
- 기각: first-party `@skkuverse/bridge` 재사용
  - 신뢰 경계가 달라 특권 message가 불신 code에 노출

### D5. 버전은 handshake로 협상

- 결정: 미니앱은 `window.skkuverse`의 host protocol 버전과 capability 목록을 읽고 기능 감지
  - 앱 밖과 옛 host에서 보내기는 no-op
  - 계약상 message 처리 가정 금지
  - 새 SDK용 미니앱도 옛 host에서 축소 실행

### D6. push 구독은 `miniapp:<id>` topic, 앱은 의도만 기록

- 결정: 미니앱 구독은 topic `miniapp:<id>`
  - 사용자 toggle은 `preferences/main`의 `miniAppSelections`에 의도만 기록
  - 기기가 받을 topic 유도는 공지처럼 이 저장소 밖

### D7. 미니앱 push는 서버에서만 시작

- 결정: 미니앱 push는 skkuverse 서버가 시작
  - 앱은 받고 탭만 처리, 발송 없음
- 기각: web view JS의 push 직접 발송
  - web view는 불신 환경, 발송 권한은 임의 spam 허용

### D8. push 탭은 기존 미니앱 link 경로로 처리

- 결정: `navigateFromNotification`의 `miniapp` case가 홈으로 이동 후 `pendingMiniAppLink` 설정
  - 기존 `PendingMiniAppLinkConsumer`가 미니앱을 엶
- 감수: 앱이 읽는 push `data` map은 저장소를 넘는 계약 하나 추가

### D9. 범용 `/webview`는 origin gate 뒤에서만 권한 부여

- 결정: `/webview`의 권한은 message마다 보낸 문서의 origin으로 결정 (`resolveWebviewCapabilities`)
  - 화면을 연 쪽이 준 권한 없음, web view는 열린 뒤 이동
  - allowlist는 서버 소유, `GET /app/config`의 `webview.bridgeOrigins`
  - `webview.bridgeOrigins`는 first-party origin만
  - 미니앱 origin은 `/webview`에서 권한 없음
  - config 없음, fetch 실패, parse 실패, origin 불일치는 모두 권한 없음
- 결정: 권한별 허용 범위
  - `web:open-url`: OS에 넘길 수 있는 URL만 (http(s), `tel`, `mailto`, `sms`, `maps`, 선언된 앱 scheme)
  - `web:navigate`: 권한 목록에서 제외, 경로 allowlist 없이 부활 금지
  - `web:action`: 닫힌 부분집합 (`resolveWebAction`)
- 결정: page의 `web:action`은 대상을 지명하지 않는 id만
  - `map`: `[<kind>:]<placeId>`, `?place=` 문법
  - `miniapp`: `<id>[/path]`, shell이 그 미니앱 origin에 고정
  - `route`, `webview`, `external`은 거부, 임의 화면이나 URL을 지명
  - origin gate, payload 모양, type allowlist, type별 값 문법이 각각 독립 거부
  - `/webview`는 `window.skkuverse.bridge.actions` 주입, 광고만 하고 권한 없음
  - shell의 `map.openPlace`·`miniapp.open`도 같은 판정
- 근거: D1 분리로 임의 외부 page가 처음 `/webview`에 도달
  - 기존 handler는 `Linking.openURL`과 `router.push`에 직결
- 기각: 여는 쪽이 prop으로 allowlist 전달
  - 서버 값보다 낡을 수 있는 둘째 출처
- 기각: 권한 판정 실패 시 허용
  - 검증 안 된 page에 `Linking.openURL`을 넘김

### D10. 미니앱 계약은 추가만

- 결정: 계약 표면 3개는 추가만, field 삭제·의미 변경 금지
  - registry schema와 payload `version`
  - SDK message 집합 (D4, D5)
  - push payload와 topic 이름 (D6, D7)
  - client는 모르는 field 무시
  - 호환 깨는 변경은 새 `version`
- 결정: 앱 버전에 묶인 부분은 sender보다 먼저 출시
  - bridge handler, handshake, push 탭 case
  - 탭 case 없는 앱: OS banner 표시, 탭 무동작, crash 없음
- 근거: 미니앱을 만든 쪽은 옛 build 사용자의 앱을 갱신할 수 없음
