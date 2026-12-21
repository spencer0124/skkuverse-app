# 0028. 건물 sheet는 anchor chip으로 이동하는 section 목록

- 문제: sheet의 주 목적은 강의실 찾기, 층 행은 방 수만 보여 펼쳐야 내용을 앎, HSSC 층 지도는 글자 link뿐
- 결정: 고정 header와 anchor chip 아래 section을 정해진 순서로, 각 데이터는 server ADR 0025

| ID | 결정 |
| --- | --- |
| D1 | section과 순서 |
| D2 | header |
| D3 | anchor chip과 검색 |
| D4 | 캘린더 |
| D5 | 실내 지도 |
| D6 | 층별 안내 |
| D7 | 편의시설 |

## 결정

### D1. section과 순서

- 결정: section 순서와 표시 조건
  - header: 항상
  - anchor chip과 검색: 항상
  - 캘린더: 이번 주 그 건물의 일정이 있을 때
  - 실내 지도: HSSC 층 지도에 있는 건물
  - 층별 안내: 층이 있을 때
  - 편의시설: 편의시설 행이 있을 때
  - 접근성: 항상
  - 건물 정보: 항상, 설명 전문
- 결정: section 사이는 16 px 빈 틈, 가운데 hairline(`stroke.neutralWeak`), line sheet와 같음
- 결정: section 제목은 모두 `t7`(17 px) bold
- 결정: sheet는 `mid`에서 열리고 맨 위는 `page`, ADR 0024 D2
- 근거: content surface는 모든 단계에서 glass, 회색 띠는 glass 위 불투명 띠

### D2. header

- 결정: `displayNo`를 담은 속 빈 ring
  - ring 폭 3 px, 숫자 검정
  - HSSC 층 지도에 있는 건물은 그 HSSC 노선 색, 없으면 SDS 회색 stroke role
  - HSSC 층 지도 소속: campus가 HSSC이고 이름이 지도에 있음
  - 두 campus에 같은 이름의 학생회관이 있어 이름만으로 부족
- 결정: 제목은 `<campus> <이름>`(예: `인사캠 수선관`), 22 px bold 검정 한 style
  - campus label에 다른 크기·색 없음
  - 제목 아래 meta 줄 없음
- 결정: header는 line sheet의 header, 목록 위에 고정, 목록 scroll에 반응하지 않음
  - page로 오르면 제목 22→16 px, ring 30→26 px, header 아래 여백 0
  - line sheet header와 같은 `pageProgress`가 구동
  - 상세를 불러오는 동안 닫기 button만 있는 같은 행, ring과 제목이 와도 움직임 없음
  - native-tabs card는 page가 없어 전체 크기 유지

### D3. anchor chip과 검색

- 결정: chip은 `캘린더`, `실내 지도`, `층별 안내`, `편의시설`, `접근성`, `건물 정보`, 맨 앞에 검색 button
  - section이 보일 때만 그 chip 표시
- 결정: chip을 탭하면 그 section으로 scroll
  - chip 행은 header 아래, 목록 밖에 고정, 그 아래 line sheet의 고정 hairline(`stroke.neutralWeak`)
  - 보이는 section의 chip이 켜짐
  - `page` 아래에서는 목록이 잠김, 탭은 sheet의 list hold로 목록을 이동
  - `page`에서는 목록 자체를 scroll
- 결정: chip 모양은 셔틀 시간표의 요일 선택기
  - 켜짐: `neutralInverted`로 채운 pill, 반전 글자
  - 꺼짐: 평범한 neutral 글자
  - 모든 chip에 1 pt 외곽선, 켜짐 `neutralContrast`, 꺼짐 `neutralMuted`
  - 켜진 chip이 옮겨도 행 크기 불변
  - 검색 button은 늘 꺼진 chip
  - SDS `Chip`에 반전 채움과 plain 상태 없음, `Pressable`·`Txt`로 그리고 lint 예외
- 결정: 검색 button은 chip 행을 field로 바꿈
  - placeholder `어떤 강의실을 찾으시나요?`, `취소` button
  - 뒤 목록은 흐려지고 keyboard가 열림
  - sheet가 `page` 아래면 `page`로 올림, field와 결과가 keyboard 위에 남음
  - 이미 `page`면 유지, 검색을 닫아도 내리지 않음
- 결정: 검색 범위는 층별 안내와 편의시설만
  - `GET /building/search?q=<query>&skkuId=<skkuId>`, 결과는 층별 묶음, server ADR 0025 D3
  - 앱에 matching 규칙 없음
  - 전역 검색과 같은 `SEARCH_DEBOUNCE_MS` debounce 요청
  - 방 결과 탭: 층을 펼치고 방으로 scroll
  - 편의시설 결과 탭: 그 방이 목록에 있으면 같은 동작, 없으면 그 층 행으로 scroll
  - 층별 안내에 행이 없는 층의 결과는 그리되 탭 반응 없음
- 결정: chip 탭과 건물 안 검색은 `item_action`(`section`·`search`), 검색어는 analytics로 보내지 않음
- 감수: 결과마다 network 대기, debounce된 keystroke마다 요청 하나
- 기각: 방 종류 filter chip(`공부`, `프린트`, `학과사무실`)
  - 방 data에 종류 없음
- 기각: 기기에서 검색 filtering
  - server ADR 0006 순위 규칙이 두 벌, 전역 결과와 건물 안 결과가 어긋날 수 있음

### D4. 캘린더

- 결정: 행마다 날짜 tile, 제목, meta 줄
  - tile은 `오늘`, `내일` 또는 요일 위에 날짜
  - tile은 Calendar 앱 icon 같은 둥근 사각형, hairline 안에 요일 단어 `critical`, 날짜 `neutral`
  - meta는 `<시각> · <장소>`(예: `오후 4시 · 61901호`), 구분자 `·`는 층 label과 같음
  - 끝났거나 취소된 행은 흐리게
  - "이번 주" 제목 없음
- 결정: sheet는 그 건물의 이번 주 항목을 모두 표시, 상한 없음
  - 전체 목록은 건물마다 가까운 몇 개만, 여기서 자르면 나머지에 닿을 수 없음
- 결정: 행 아래 가운데 `캘린더 보기 ›` text link가 그 건물의 page를 엶
  - page는 그 주 그 건물의 occurrence를 날짜순 일별로 묶음, sheet와 같은 행
  - page는 공유 week query를 읽고 요청을 더하지 않음

### D5. 실내 지도

- 결정: 연결된 건물 한 행, 각각 ring badge와 이름(예: `(2) 법학관   (62) 수선관(별관)`)
  - 연결 제목 없음
- 결정: 그 아래 HSSC 층 지도의 16:9 crop, 건물 중심(`BUILDING_CENTERS`), ⤢ icon
  - 이미지 전체가 층 지도를 엶, 별도 text link 없음
- 기각: 썸네일 아래 "건물 지도" button
  - 이미지가 link

### D6. 층별 안내

- 결정: 행은 가장 낮은 층부터, server 순서
- 결정: 행은 늘 한 줄
  - 층 tile(`1F`)과 label이 앞, 편의시설 icon·연결 pill·`›`는 오른쪽 세로 가운데
  - 오른쪽 묶음은 줄바꿈 없음
  - label은 남은 폭, 최대 2줄 뒤 말줄임
- 결정: label은 그 층 학과를 `·`로 이음, 없으면 층 이름, server ADR 0025 D1
  - subtitle 없음, 영어에서는 층 이름
- 결정: 편의시설 종류마다 16 px icon, `neutralSubtle`, 촘촘히, server ADR 0025 D2 종류 순서
  - 앞 3개까지, 나머지는 같은 role의 `+N`
  - `other`는 icon 없음, 행에 그리지 않음
  - icon은 탭 대상 아님, 행 탭이 층을 펼침
  - 묶음의 accessibility label은 그린 3개가 아닌 모든 종류(`프린터`)
  - icon은 `phosphor-react-native`, 딱 맞는 것이 없으면(자판기) 가장 가까운 것
- 결정: 연결 하나인 층은 회색 pill `→ <대상 이름> <층>`(예: `→ 수선관(별관) 1F`)
  - 탭하면 대상 건물의 그 층
  - 연결 둘 이상은 pill 하나 `→ 2곳`(영어 `→ 2 places`), 탭하면 층을 펼침
- 결정: 펼친 층은 방 위에 그 층의 사실 표로 시작
  - 외곽선과 작은 radius(`SdsRadius.r2`), 행 사이·label 열과 값 열 사이 hairline
  - 모든 선 `stroke.neutralWeak`
  - cell 채움 없음, sheet가 낮은 단계에서 glass (design-usage COLOR-12)
  - label 열은 고정 폭, label `fg.neutralMuted`, 값 `fg.neutral`
- 결정: 표의 행은 `.rules`의 data, 층의 새 사실은 view 없이 행 하나
  - 층에 있는 편의시설 종류마다 행 하나, server ADR 0025 D2 순서
  - label은 icon 없는 종류 label, `other`는 server label마다 행 하나
  - 값은 `<이름> <방 코드>`, 종류를 반복할 뿐인 이름은 생략, 한 종류의 장소는 `·`로 이음
  - server가 두 번 보낸 장소는 한 번
  - 이름 댈 것 없는 종류는 `있음`, 접근성 행과 같은 말
  - 연결 둘 이상인 층은 마지막 행 `연결통로`, `<대상 이름> <층>`마다 그 건물 그 층을 여는 탭 대상
  - 연결 하나인 층은 이 행 없음, 행의 pill이 이미 엶
  - 편의시설 행은 탭 대상 아님
  - 편의시설이 없고 연결이 둘 미만인 층은 표 없음
- 결정: 이어서 모든 방, 코드 먼저, 코드 순, 자르지 않음
- 기각: 층 행마다 방 수나 편의시설 subtitle
  - 적은 정보에 행 높이 2배
- 기각: 층 행 위 편의시설 badge 줄
  - 둘째 chip 행으로 읽힘
- 기각: label 있는 편의시설 chip(`프린터`)
  - 연결 chip 옆에서 층 label을 자름(`미술학…`)
- 기각: 펼친 층 안에만 편의시설 chip
  - 층을 펼쳐야 프린터가 있는 줄 앎
- 기각: 위층부터
  - server 순서는 낮은 층 먼저, 건물은 지상에서 들어감

### D7. 편의시설

- 결정: 접근성 section style의 label·값 행(예: `프린터   1층 · 5층`)
