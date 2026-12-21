# 0017. 화면 가장자리와 content 사이 inset은 `SdsSpacing.gutter`

- 문제: 화면 가장자리 inset을 `SdsSpacing.x5`로 쓰면 거리만 말하고 gutter라는 뜻은 없음
- 결정: semantic spacing `SdsSpacing.gutter` 하나, 값은 `x5` step

## 결정

### D1. `SdsSpacing.gutter`는 `x5`를 가리키는 유일한 semantic spacing

- 결정: `gutter`는 safe-area 가장자리와 화면 폭 content 사이의 가로 inset
  - 그 content와 정렬하는 행도 사용 (LIST-03)
  - 새 값 아닌 step 참조
  - gutter 이동은 가리키는 step 변경, step 값 변경 금지
  - 유일한 semantic spacing, 다른 SEED semantic spacing은 읽는 곳과 함께 추가
- 근거: 20이 app에서 가장 흔한 화면 가장자리 inset (tab 목록, 공지 상세, 설정, bus 화면, 하단 CTA)
- 감수: gutter를 옮기면 읽는 모든 화면이 함께 이동
- 기각: SEED 이름 `globalGutter`
  - SEED `global-gutter`는 16, 이름이 16을 기대하게 함
  - ADR 0012 D2가 크기에서 한 것과 같은 선택

### D2. gutter는 화면 가장자리의 가로 inset만

- 결정: 화면 가장자리의 가로 padding·margin만 `SdsSpacing.gutter`
  - 세로 20은 block 사이 간격, gutter 아님
  - button 자체 padding과 자기 margin이 있는 card 안 padding은 `x5`
- 감수: lint는 가장자리 inset과 다른 spacing을 구분 못 함
  - 화면 가장자리의 `x5`는 review 지적 사항

### D3. sheet와 dialog의 의도된 inset은 gutter 아님

- 결정: 일부러 다른 inset을 쓰는 sheet·dialog는 자기 step 유지
  - gutter는 화면 폭 content의 inset, sheet·dialog 안쪽 여백은 그 밖
