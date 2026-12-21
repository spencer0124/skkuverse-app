# 0019. SDS API는 alias 없이 한 번에 정리, 임시 lint 규칙 대신 type

- 문제: ADR 0015의 이름을 옛 component에 `@deprecated` alias로 들이면 API 표면이 두 배, 정리를 두 번 함
- 결정: 모든 호출을 type 변경과 같은 commit에서 옮기고 alias 없음, type이 막는 우회의 lint 규칙 삭제

| ID | 결정 |
| --- | --- |
| D1 | rename은 codemod로 한 번에, alias 없음 |
| D2 | lint가 막던 우회는 type이 막고 임시 규칙 삭제 |
| D3 | 쓰지 않는 것은 공개 API에서 제거 |
| D4 | 제품이 정한 동작 |

## 결정

### D1. rename은 codemod로 한 번에, alias 없음

- 결정: codemod가 각 type 변경과 같은 commit에서 모든 호출을 이동
  - 옛 prop 이름은 type error, 찾을 alias와 제거 기한 없음
- 결정: component별 새 이름
  - Button `type` → `tone`(`brand`, `critical`, `neutral`)
  - Button `style` → `variant`(`solid`, `weak`)
  - Button size: `tiny`..`big` → `xsmall`..`large`, 높이로 대응
  - 어두운 바탕 Button `type="light"` → `neutral` tone
    - `ColorSchemeProvider colorMode="dark-only"` 아래
  - Loader: `type` → `tone`(`neutral`, `brand`, `staticWhite`)
  - IconButton `variant`: `fill`·`clear`·`border` → `weak`·`ghost`·`outline`, Button 어휘
  - Border는 `variant`, `ListRow.Texts`는 `layout`
  - Badge·ListRow: `tiny`·`extraSmall` → `xsmall`
  - ListRow `disabledStyle` 삭제, disabled 행은 늘 흐려짐 (on/off mode는 boolean)
  - Toast `duration` 삭제, 시간은 D4가 정함
- 근거: SDS는 React Native 전용, skkuverse-web은 자기 UI package 사용, 모든 호출이 이 저장소 안
- 기각: ADR 0015의 `@deprecated` alias 단계
  - 바깥 소비자가 없어 alias가 지킬 대상 없음

### D2. lint가 막던 우회는 type이 막고 임시 규칙 삭제

- 결정: SDS 색 prop은 role 이름(`FgColorName`, `BgColorName`)
  - role이 없는 색을 그리는 곳은 caller가 보증한 `SdsColor`(`asSdsColor()`)
  - `sds/no-free-color-prop` 삭제
- 결정: `Txt` `style`은 type key(크기, line height, 자간, family, weight) 거부
  - recipe text slot은 내부 `txtSlot()`으로 `Txt`에 전달
  - type scale 최상단보다 큰 display 숫자는 이유를 단 disable 뒤 React Native `Text`
  - `sds/no-txt-style-override` 삭제
- 결정: `Txt` `color`는 foreground role 이름
  - data 색은 escape prop 대신 `style.color`, literal은 lint가 계속 거부
- 근거: type이 거부하는 우회에 lint 규칙 불필요
- 감수: 남은 `sds/*` 규칙은 type이 못 보는 literal, raw primitive, 배치만

### D3. 쓰지 않는 것은 공개 API에서 제거

- 결정: 공개 API에서 제거
  - TDS theme 층
    - `useAdaptive`, `AdaptiveColorProvider`, `colorSeeds`, `getAdaptiveColors`
    - Button `token` override
  - `@skkuverse/shared` export의 TDS 색 이름 `SdsColors`, `resolveSdsColors`
  - catalog 밖 importer가 없는 component, 목록 아닌 기준으로 판단, 그것만 쓰던 dependency 포함
- 결정: TDS 색 이름은 palette 파일에 남음
  - icon export script와 codemod가 파일을 직접 import
- 결정: state catalog가 export된 모든 component와 모든 recipe의 variant map 렌더
  - catalog가 렌더하지 않는 새 component, variant, tone은 검사 실패

### D4. 제품이 정한 동작

- 결정: 2026-10-11 제품 결정, 각 동작을 code 한 곳에 보유
  - confirm dialog는 caller가 켜지 않으면 button으로만 닫힘 (DIALOG-03)
  - alert는 dimmer tap으로도 닫힘
  - item divider는 `stroke.neutralSubtle`, section band는 자기 role 유지 (DIV-01)
  - disabled Button·Chip은 `bg.disabled` 위 `fg.disabled`
  - text field는 기본으로 label을 계속 표시 (FIELD-02)
  - skeleton은 radius를 정하는 `shape`를 받음 (LOAD-01)
  - toast는 `SdsDuration.toast`, action이 있으면 `toastWithAction`, 만지는 동안 정지 (TOAST-05)
  - shadow는 떠 있는 요소의 level (ELEV-05, ADR 0018 D2)
- 결정: 손으로 만든 부분을 SDS로 옮기며 추가
  - Callout `ai` tone: SEED `magic`을 `bg.aiWeak` 위 `fg.ai`로 평평하게
  - `ResultSection` primary action의 `brand` tone, sign-in gate용
  - filter chip pattern: `Chip.SuffixIcon`에 caret을 단 `Chip.Toggle`이 sheet를 엶
