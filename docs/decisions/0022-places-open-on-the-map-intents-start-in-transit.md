# 0022. 장소와 노선은 공유 지도의 sheet, 시간과 의도는 page

- 문제: 정류장 page와 노선 화면의 자리 미정, 참고 앱 NAVER 지도와 카카오버스의 답이 정반대
- 결정: 교통 tab과 지도 tab이 지도 하나를 공유, 위치가 있는 기능은 그 위 sheet

| ID | 결정 |
| --- | --- |
| D1 | 교통 tab과 지도 tab이 지도 하나를 공유 |
| D2 | 장소와 노선은 sheet, 시간과 의도는 page |
| D3 | line sheet는 고정된 기본 화면 하나로 열림 |
| D4 | 정류장은 pole 하나, sheet는 항목을 `kind`로 그림 |
| D5 | 두 tab이 campus 선택 하나를 공유 |
| D6 | 시간표 셔틀은 자기 화면 유지 |
| D7 | 옛 route는 계속 동작 |
| D8 | 지도 tab 이름은 지도 |

## 결정

### D1. 교통 tab과 지도 tab이 지도 하나를 공유

- 결정: 교통 tab과 지도 tab은 같은 지도, 같은 camera
  - home과 공지는 일반 화면
- 결정: 공유 여부는 요소가 무엇에 관한 것인지로 결정
  - world(공유): base map, camera, campus 선택, 사용자 위치, 건물·캠퍼스 구역, map control(locate, layers, campus)
  - task(tab별): sheet와 그 stack, 열린 line, focus된 정류장, 선택된 pin, ADR 0008 제안 카드
  - lens(켠 쪽을 따름): chip과 layer
- 결정: 사용자가 layers control로 켠 lens는 공유
  - task가 켠 lens(열린 line의 노선·정류장, 정류장 focus)는 그 tab 소속, task와 함께 사라짐
  - 교통 tab의 셔틀 노선·정류장은 교통 tab에만, 지도 tab은 layers control로만 표시
  - sheet가 열린 동안 task lens 우선, 닫으면 사용자 설정 복귀
- 결정: chip은 결과가 보이는 지도 tab에서 실행
  - chip은 지도 tab에서만 켜짐, tab별 chip 상태 없음
  - 교통 tab chip 행은 지도 tab의 광고판, 탭하면 지도 tab으로 전환해 chip을 켬
  - 그 tab이 열어 둔 것 위에 push, ✕가 그리로 복귀
  - 광고판에 보일 chip은 server data, `/map/config` chip의 `tabs`, 없으면 지도 tab만
  - 앱을 떠나는 chip(web view, 외부 link, mini app)은 ↗, tab 전환·앱 안 page는 `›`
  - 표식은 action과 `opensIn`에서 앱이 유도, server는 icon을 보내지 않음
- 결정: 셔틀 노선 chip은 `layers` action, 노선 layer는 `chipGroupId: null`
  - `chipGroupId`가 있는 layer는 축제 콘텐츠(`isFestivalLayer`)
- 결정: 공유 지도를 읽히게 하는 규칙
  - 열린 task 우선: line·정류장이 열린 동안 공유 장소를 흐리게, 사용자가 켠 layer는 제외
  - sheet는 stack 안에서 자기 camera 유지, ✕로 돌아오면 animation 없이 복원
  - tab 전환은 camera를 움직이지 않음, sheet만 움직임
  - 다른 tab에 남은 sheet는 요청할 때 장소를 다시 framing, line sheet의 노선 control처럼
  - ADR 0008 명시 요청 창 안의 locate·chip camera는 복원보다 우선 (`decideRestore`)
  - pin은 사용자가 있는 tab에서 열림, 교통 tab의 건물 pin은 교통 tab stack에 push
- 결정: 검색은 world, 두 tab에 검색 하나
  - 정류장, 역, 건물, 장소를 찾음
  - 결과는 pin처럼 현재 tab의 sheet stack에서 열림
- 결정: 지도 상단은 두 행
  - 1행: 두 캠퍼스가 보이는 campus 선택기, 옆에 검색·layers icon button을 묶은 pill 하나
  - icon마다 자기 button, accessibility label, 44 pt target, pill은 ADR 0023 D2 glass 규칙
  - 2행: chip
  - chip이 켜지면 1행 유지, chip 행에는 켜진 chip만
  - line·정류장·역 sheet가 열리면 선택기 자리에 열린 것을 보여 주는 검색 모양 field
  - field는 다른 line·장소로 바꾸는 검색을 엶, layers button 유지, chip 행 숨김
  - ✕는 sheet header에만
  - sheet가 `page`면 page 자체 top bar가 맡고 지도 1행 숨김
- 결정: cold start camera는 선택된 campus
  - 위치 기반 시작, 시작 시 campus 전환, ADR 0008 제안 카드는 `LOCATION_SUGGESTIONS` 하나로 꺼짐 (owner)
  - 켜면 campus 반경(`radiusM`) 안이나 운행 정류장·역 1 km 안에서만 사용자 위치로 시작
  - background에서 돌아오면 보던 화면 유지
  - 앱 시작은 위치 권한을 묻지 않음, locate button만 요청
  - 위치 호출은 Android 시스템 "위치 켜기" 대화상자를 띄우지 않음
- 근거: 사용자 위치만으로 시작하면 집에 있는 사용자는 우리 콘텐츠 없는 동네를 봄
- 기각: 목록 우선, 지도는 header button (카카오버스)
  - 교통과 지도를 갈라놓음, 전체 높이 sheet가 이미 목록 화면
- 기각: 지도 tab이 모든 sheet를 호스트, 교통 카드가 tab 전환
  - back gesture가 tab을 넘나듦
  - line을 열면 지도 tab이 보여 주던 것을 덮어씀, camera 이동이 ADR 0008과 충돌
- 기각: 지도 instance 둘과 camera 동기화
  - 같은 경험에 지도 메모리 2배
- 기각: 상단 1행의 전체 폭 검색 field
  - 위치 기반 동작이 꺼진 동안 다른 캠퍼스로 가는 길은 선택기뿐

### D2. 장소와 노선은 sheet, 시간과 의도는 page

- 결정: 지도가 답할 위치가 있는 기능은 공유 지도 위 sheet
  - 실시간 노선, 버스 정류장, 지하철역, 건물, 축제 event 장소
- 결정: 시간이나 의도에 답하는 기능은 전체 page
  - 시간표 셔틀(캠퍼스, 통근)
  - "다음 차는 언제"에 지도는 더할 것 없음
- 결정: 모든 장소 sheet는 tab sheet의 body를 바꾸고 그 stack에 합류
  - native-tabs shell은 floating card 유지

### D3. line sheet는 고정된 기본 화면 하나로 열림

- 결정: 실시간 노선을 탭하면 sheet가 정류장 목록으로 바뀜, 늘 같은 기본 화면
  - camera는 animation 없이 노선 전체에 맞춤, 목록은 첫 정류장부터
  - 노선 맞춤과 정류장 중앙은 보이는 지도 기준, 여는 단계 sheet·상단 control·tab bar 제외
  - 그 padding은 sheet를 열 때 한 번, 지도 SDK content padding, drag는 따르지 않음
- 결정: 두 방향은 연속 목록 하나, 첫 방향 다음 둘째 방향, 노선선은 끝까지 이어짐
  - 방향 tab은 `/bus/config` `directions[]`, 고정 scroll-spy
  - scroll에 따라 방향 tab 전환, 탭하면 그 방향으로 scroll
- 결정: line sheet는 사용자 위치에 의존하지 않음, 열 때 위치 권한을 묻지 않음
- 결정: 지도는 노선선과 정류장만, 버스 위치는 목록에만
- 결정: sheet 높이
  - line sheet는 ADR 0024의 `mid`에서 열림, 노선 전체가 위쪽 지도에 맞음
  - 교통 root는 펼친 채 열림, chip 행 바로 아래, campus 선택기와 광고판 chip이 보임
  - 지도 tab에서 chip을 탭하면 sheet가 내려가 chip 결과가 보임
  - tab마다 sheet 높이를 세션 동안 기억, cold start는 기본값
  - 교통·지도 tab 전환은 지도와 camera를 두고 sheet만 상대 tab 높이로 animation
  - 전환 animation 최대 약 300 ms, Reduce Motion이면 즉시
  - sheet 종류마다 ADR 0024 척도의 profile, 새 장소 종류는 profile을 고름
- 결정: 정류장을 탭하면 sheet가 정류장으로 바뀌고 같은 지도에서 zoom
  - 노선선과 방향 label 유지
  - 정류장 이름 하나가 길 양쪽 pole 둘일 때 노선이 탈 쪽을 알려 줌
- 결정: back 화살표 없음, sheet마다 ✕ 하나
  - 이전 sheet가 있으면 그리로, 없으면 닫음, Android back 동일
  - line에서 연 정류장 header는 `‹ 이름 ›`, 이름 아래 방면 label
  - ‹ ›는 line의 연속 순서로 이동, line 밖(검색, pin, link)에서 연 정류장은 ‹ › 없음
- 결정: 모양은 NAVER 지도 노선 화면을 요소별로 따름
  - header: 이름, `infoUrl`이 있으면 ⓘ, ✕, 즐겨찾기 별 없음
  - 정류장 목록은 세로선 하나, 그 위 버스는 icon과 번호판
  - 통과·하차 전용 정류장은 `isPassThrough`·`isAlightOnly`로 표시, 이름에서 유도 금지
  - `min`에서 지도는 노선의 모든 정류장 pin과 방면 label, pin이 어느 쪽 연석인지 알려 줌
  - pin이나 행에서 연 정류장은 pin 확대, 노선·화살표·이웃 pin 유지
  - 맨 위 단계는 전체 page, 상단 safe area에 붙고 compact top bar(`이름 ✕`)와 방향 tab 고정
- 결정: server가 주지 않는 필드(배차 간격, 첫차·막차)는 server가 줄 때 추가, 앱 추론 금지
- 근거: 70%에서 iPhone 17 Pro는 상단 control 아래 지도가 약 37 pt

### D4. 정류장은 pole 하나, sheet는 항목을 `kind`로 그림

- 결정: 정류장 page는 방면 label을 가진 pole 하나, 길 양쪽 연석을 합치지 않음
- 결정: 정류장 sheet는 `routes` 항목마다 행 하나를 `kind`로 그림
  - `kind`는 열린 enum, `live`·`timetable`
  - 모르는 `kind`는 생략
  - HSSC 버스 주차장처럼 두 종류가 섞인 정류장 존재
- 결정: 정류장은 장소, line 정류장 목록·지도 pin·검색·deep link 어디서든 같은 sheet
  - 정류장 sheet는 그 정류장을 지나는 노선을 자기 lens로 그림
  - 지도 tab에서 검색으로 연 정류장도 길 어느 쪽인지 보임
  - line sheet는 `/bus/config` `station.stopId`로 `GET /bus/stops`에 연결
- 결정: 지하철역도 같은 방식의 sheet
  - 1시간 미만 도착은 분, 1시간 이상은 시각(05:32 도착, 첫차 05:32)
  - 역 `coords`는 nullable, 없어도 지하철 화면은 실패하지 않음

### D5. 두 tab이 campus 선택 하나를 공유

- 결정: 교통 tab에도 campus 선택기, 두 tab이 지도 tab의 선택 하나를 읽음
- 결정: 교통 tab에서 선택이 section을 거름
  - campus 태그 section은 그 campus를 골랐을 때만 표시
  - 태그 없는 section(캠퍼스 간 셔틀)은 항상 표시
  - server가 section마다 campus 태그, 앱은 section id를 읽지 않음
- 결정: line·정류장·장소를 여는 camera 이동은 선택을 바꾸지 않음
  - deep link나 검색으로 연 다른 campus의 장소도 같음
- 결정: 사용 중 선택은 사용자만 바꿈
  - 자동 전환은 cold start 한 번, D1의 `LOCATION_SUGGESTIONS`로 꺼짐
- 결정: ADR 0008 제안은 지도 tab에서만, 세션 침묵 상태는 공유 선택 옆
  - line·정류장을 여는 camera 이동은 명시적 행동, 카드 없음
- 결정: 학식 화면은 자기 local campus 유지
- 감수: 선택이 안 보이는 곳에서 바뀌면 카드가 사라짐
  - 선택기가 교통 tab 맨 위, 목록이 따르는 campus가 늘 화면에 있음

### D6. 시간표 셔틀은 자기 화면 유지

- 결정: 캠퍼스·통근 셔틀은 실시간 위치가 없어 page 유지
- 결정: 시간표의 역 행은 그 역 sheet를 page에서 연 장소로 지도 위에 엶 (D7)
  - 노선도 아래 지하철 환승 행, 운행의 환승 행
  - sheet를 닫으면 시간표로 복귀
  - native-tabs shell은 page 아래 지도가 없어 역 자체 화면을 push

### D7. 옛 route는 계속 동작

- 결정: 실시간 카드의 `route` `/bus/realtime?groupId=…`는 그 route 자체에서 redirect
  - action handler가 아님, 모든 진입이 교통 tab의 line sheet를 엶
  - server와 설치된 빌드 변경 없음
- 결정: 무언가를 연 채 도착할 home 카드와 deep link는 기존 장소 link를 확장
  - `/map?place=[kind:]<id>&chip=<chipId>`, kind에 `bus_stop:`·`subway_station:` 추가
  - line은 `/transit?line=<groupId>`
  - 설치된 빌드는 모르는 장소 kind를 버리고 tab만 엶
- 결정: push는 자기 route(`/campus`)를 유지, `chipId`·`placeId`를 추가 data key로
  - 설치된 빌드의 알림 handler는 목록에 없는 route를 버리고 보낸 mini app으로 fallback
  - 설치된 빌드는 추가 key를 무시
- 결정: page에서 연 장소는 link가 지정한 tab, 없으면 장소의 home tab
  - 정류장·역의 home tab은 교통, 건물은 지도
  - 자신을 origin으로 밝힌 page(campus route, 시간표)는 그 아래 tab에 장소를 엶
  - 그 page로 돌아갈 때 tab 전환 없음
  - home·공지에서 연 page는 아래 지도 tab이 없음, 장소의 home tab으로 한 번 전환
  - sheet는 그 tab에 열려 있던 것 위에 쌓임
- 결정: 사용자가 그 sheet를 닫으면(✕, Android back, 카드 swipe) 떠난 그대로의 page를 다시 push
  - 그 page의 back은 올린 sheet를 먼저 접지 않고 바로 복귀
  - 그 위에 연 sheet는 page까지 닫힘, 그 sheet를 대체한 pin은 page 유지
  - 앱이 닫은 경우(재탭, task를 대체한 link, data에서 빠진 장소)는 복귀 없음
  - tab을 떠나면(다른 tab, home, 공지, tab 위 page) page를 잊음, 복귀가 tab을 넘지 않음
  - ✕는 ✕로 유지
- 결정: chip event는 `tab`, `ran_in`, `source`, tab 전환 event는 `cause`
- 근거: 2026 축제 push가 `/campus`만 보내 사용자가 축제 chip이 꺼진 지도에 도착
- 기각: HSSC를 남기고 일부 노선만 sheet로 이전
  - 교통 tab이 두 모델로 갈림, 최다 이용 노선이 빠져 측정이 종로로 치우침

### D8. 지도 tab 이름은 지도

- 결정: tab 이름은 "지도", 영어 "Map"
  - 처음 여는 화면이 tab을 구분, 교통 tab은 셔틀 카드와 교통 chip
  - 지도 tab은 camera 시작점 주변 건물과 장소 chip
- 근거: 축제 피드백에서 "캠퍼스"는 무엇이 있는지 말하지 못함, 식당·건물을 찾는 사용자는 "지도"를 먼저 찾음
- 감수: 교통 tab에도 지도가 보임
- 기각: NAVER처럼 task로 tab 이름
  - NAVER는 모든 tab이 지도, 우리 지도 tab은 지도가 아닌 home·공지 옆
