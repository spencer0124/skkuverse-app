# 0024. 모든 map sheet는 한 척도의 네 단계에 멈춤

- 문제: map sheet 높이가 8벌, 같은 종류도 어느 root 위인지에 따라 높이가 다름
- 결정: 모든 map sheet가 `min`·`mid`·`max`·`page` 한 척도, sheet 종류는 단계만 고름

| ID | 결정 |
| --- | --- |
| D1 | 한 척도의 네 단계 |
| D2 | sheet 종류는 높이가 아닌 단계를 고름 |
| D3 | 단계는 이름, sheet를 움직이는 규칙 하나 |
| D4 | 낮은 단계는 glass, 높은 단계는 solid |

## 결정

### D1. 한 척도의 네 단계

- 결정: 모든 map sheet는 `MapDetent` 척도의 단계에 멈춤
  - `min`: handle과 고정 본문(`MIN_BODY_PT`), tab bar 여유 위
  - `mid`: container의 고정 비율(`MID_PERCENT`), 모든 live 노선 전체가 sheet 위에 보임
  - `max`: sheet chrome의 상단 control과 그 아래 NAVER 로고 바로 아래
  - `page`: container 전체, 독립 page
- 결정: `page` 아래 단계는 NAVER 로고 띠를 덮지 않음
  - 로고는 control 아래 왼쪽 위, NAVER 약관이 가림 금지
- 결정: `min`은 화면 비율이 아닌 pt 본문
  - 큰 폰도 지도를 더 보이는 대신 같은 행 수
- 결정: `max`는 상단 chrome 고정 높이의 산술, 첫 commit에 결정
  - world chrome(campus 선택기와 chip)과 task field는 높이가 달라 `max`도 다름
- 결정: 입력을 모르는 동안 단계는 container 비율로 대신함
  - `min`은 shell이 sheet mount 한 layout 뒤 알려 주는 tab bar 겹침에 의존
- 결정: SDS `small`·`medium`·`large`는 window modal 전용
  - SDS `large`는 상단 safe area 부착, map에서는 campus 선택기와 chip을 덮음
  - map은 단계를 덮는 높이로 풀어 SDS에 `stops` 위치로 전달
- 근거: `MIN_BODY_PT`는 기준 폰에서 campus sheet의 옛 하한 24% 재현, 사용자 대부분이 쉬는 높이
- 기각: SDS 이름 넷, 또는 셋에 override
  - `large`는 상단 부착, map에서 그런 단계는 `page`뿐
  - override가 높이 8벌을 낳음
- 기각: 모든 chrome에 상수 `max` 하나
  - task field가 world control보다 한 행 낮음, chip을 덮거나 task field 아래 틈
- 기각: `max`를 위해 상단 control 측정
  - 고정 높이 산술은 layout 전에 알 수 있음
- 기각: floating card의 틈을 map이 뺌
  - card가 뜨는 때는 SDS가 정함, 틈도 SDS 몫

### D2. sheet 종류는 높이가 아닌 단계를 고름

- 결정: sheet 종류는 `MAP_SHEET_PROFILES`의 profile 하나를 지정
  - profile은 허용 단계와 여는 단계만, 높이 없음
- 결정: profile별 단계와 여는 단계
  - `campusRoot`: `min`·`mid`·`max`, `min`에서 열림
  - `thisWeekRoot`: `min`·`mid`·`max`, `mid`
  - `transitRoot`: `min`·`mid`·`max`, `max`
  - `route`(line): `min`·`mid`·`page`, `mid`
  - `stop`(정류장, 역): `min`·`mid`·`max`, `mid`
  - `place`(건물): `min`·`mid`·`page`, `mid`
  - `peek`(event 장소): `min`·`mid`·`max`, `min`, 구역만 가리키는 pin은 `max`
  - `list`(chip 목록): `min`·`mid`·`max`, `mid`
- 결정: line과 건물은 `max` 없이 맨 위가 `page`
  - task field 바로 아래 단계는 노선도 page도 보여 주지 않음
  - 건물 sheet는 길게 읽음, `max`에서 목록이 잠긴 채 건물이 선 지도를 덮음
- 결정: 이 척도는 shared-map shell 전용
  - native-tabs shell의 campus sheet와 chip 목록은 같은 profile을 SDS 옛 위치로 변환(`toLegacyStops`)
- 감수: native-tabs shell이 두 번째 경로 유지

### D3. 단계는 이름, sheet를 움직이는 규칙 하나

- 결정: 코드는 gorhom 경계 밖에서 단계를 이름으로만 읽음
  - gorhom index와 이름 사이 변환은 한 module
  - worklet은 그 module이 만든 index별 표를 읽음
- 결정: view는 sheet를 snap하지 않음
  - commit마다 `decideSheetMove` 하나가 sheet 위치 결정
  - 방금 push한 body는 기록된 단계에서 열림
  - pop이 드러낸 body나 root는 자기 단계로 복귀
  - 다른 쪽이 쓴 단계는 따름, 그 밖에 sheet를 움직이는 것 없음
  - 같은 commit에서 snap point가 바뀌면 한 frame 뒤 이동
- 근거: pop과 열기 snap이 한 commit이면 gorhom이 하나만 유지, `page`의 line이 열기 높이로 돌아오거나 닫힘
- 기각: profile 옆에 view별 열기 snap
  - 한 commit의 snap 두 개는 결과를 gorhom에 맡김
- 기각: gorhom index 저장
  - 같은 sheet의 단계가 바뀌면 index의 뜻이 바뀜

### D4. 낮은 단계는 glass, 높은 단계는 solid

- 결정: 모든 map sheet는 `min`·`mid`에서 glass, `max`·`page`에서 solid
  - `mid`와 `max` 사이 drag 중 채움이 연속으로 변함
  - glass는 mount 유지, 불투명 채움이 그 위로 fade
  - Android와 iOS 26 미만은 모든 단계 불투명
  - content는 모든 단계에서 glass sheet 규칙을 따름
- 결정: tab root는 floating tab bar 아래, 거기서 연 것은 bar 위에 그림
  - 이 층 순서는 surface를 정하지 않음
