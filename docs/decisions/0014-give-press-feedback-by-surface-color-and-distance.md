# 0014. 누름은 surface 색과 고정 거리 축소, opacity 없음

- 문제: 누름 표현이 component마다 달라 opacity 값 여러 개와 손으로 만든 효과가 섞임
- 결정: SEED처럼 surface를 `-pressed` role로 바꾸고 고정 거리만큼 축소, component style은 recipe

| ID | 결정 |
| --- | --- |
| D1 | 누름은 `-pressed` role과 고정 거리 축소 |
| D2 | React Native `Pressable`이 시작, Reanimated가 실행 |
| D3 | component style은 recipe |
| D4 | Button 색과 누름은 `BUTTON_ROLES` 한 표 |

## 결정

### D1. 누름은 `-pressed` role과 고정 거리 축소

- 결정: 누르면 surface가 role의 `-pressed` 쌍으로 바뀜
  - 예: `bg.brandSolid` → `bg.brandSolidPressed`
  - text와 icon 색 유지, 흐려지는 것 없음
  - 입력은 role 이름만, `PressableBgToken`은 `-pressed` 쌍이 있는 role만 허용
  - 정적 색은 색 feedback 없음
  - opacity나 손으로 맞춘 scale 누름은 `sds/no-press-opacity`가 거부
- 결정: scale = (basis − 2) / basis, basis = max(높이, 너비 / 4, 24)
  - 모든 요소가 basis에서 2pt만큼 축소
  - 세 숫자는 token 아닌 code 상수, SEED와 같음
- 결정: 색과 scale이 progress 하나 공유
  - `SdsDuration.fast`(SEED d3), `SdsCurves.pressed`(SEED `pressed-scale`)
  - disabled·loading: feedback 없음, 누르던 중이면 해제
  - reduce motion: scale 1 유지, 색은 변함
  - reduce motion은 `AccessibilityInfo`로 실시간 읽음, timing은 `ReduceMotion.Never`
    - Reanimated 기본 `ReduceMotion.System`은 색까지 즉시 전환
  - 축소하는 요소 안의 요소는 다시 축소하지 않고 색도 유지 (`PressableScopeContext`)
  - 색이 곧 상태인 요소(switch, 선택된 tab)는 `feedback="scale"`
  - 화면 폭 surface는 고정, 안쪽 content만 축소
- 결정: inset card 행(`RowPressable`)만 예외
  - content와 함께 비율로 축소, 색과 scale timing 분리 (`CARD_PRESS_*`)
- 근거: 고정 비율 0.98은 넓은 button을 chip보다 9배 멀리 움직임
- 기각: opacity로 요소 전체를 흐리게 함
  - 흐린 label은 disabled로 읽힘, SEED는 opacity를 disabled에만 사용
- 기각: scale 상수를 token으로
  - token은 요소마다 재선언 가능, SEED도 token에서 제외

### D2. React Native `Pressable`이 시작, Reanimated가 실행

- 결정: React Native `Pressable` callback이 누름 시작
  - animation은 UI thread의 `withTiming`
  - 화면낭독기 활성화, long press, `hitSlop`, 부모 scroll의 취소 기본 제공
  - Android React Native `Modal` 안에서 동작
  - Button props는 `PressableProps` 그대로
- 감수: JS thread가 바쁘면 누름 시작 지연
- 기각: gesture-handler gesture와 worklet callback
  - 위 기능을 직접 재구현
  - Android `Modal` 안에는 별도 gesture-handler root view 필요
  - gesture-handler의 `Pressable`도 `runOnJS(true)`로 같은 선택

### D3. component style은 recipe

- 결정: component style은 SEED slot recipe를 따른 정의 하나
  - `base`의 slot, variant 값별 추가, 조합별 추가(`compoundVariants`), variant마다 기본값
  - `pressed`·`selected`·`disabled`는 `true`·`false` variant
- 결정: `createRecipe`가 module load 때 두 scheme을 평가
  - render는 scheme과 선택별 cache를 읽음
- 결정: recipe는 `RecipeTheme`(color, spacing, radius)의 순수 함수
  - recipe module은 type만 import, `sds/recipe-type-imports`가 강제
  - `node --test`가 stand-in token으로 실행
  - 틀린 variant·값·slot은 호출과 정의 모두에서 compile error
  - recipe마다 `variantMap` 노출, catalog grid 입력
- 결정: padding·gap·radius는 token, 크기·높이·선 두께는 숫자 허용
- 감수: recipe module은 다른 파일의 runtime helper 호출 불가
  - `node --test`가 확장자 없는 import를 해석하지 못함
- 감수: 누름마다 component가 in·out 두 번 re-render
  - surface와 scale은 re-render를 기다리지 않음

### D4. Button 색과 누름은 `BUTTON_ROLES` 한 표

- 결정: Button은 `buttonRecipe`와 `usePressFeedback` 위에서 동작
  - `BUTTON_ROLES`가 tone·variant마다 surface와 label role 지정
  - recipe와 누름이 같은 표를 읽음
  - 화면 폭 Button은 surface 고정, content만 축소
