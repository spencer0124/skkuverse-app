# 0015. component API는 SEED 어휘, 동작마다 part, 색은 role 이름

- 문제: TDS component API가 같은 축을 component마다 다른 이름으로 부르고 색은 자유 문자열
- 결정: `tone`·`variant`·`size` 어휘, 동작이 다르면 part 분리, 색은 role 이름만

| ID | 결정 |
| --- | --- |
| D1 | 모든 축에 어휘 하나 |
| D2 | 동작마다 part 하나 |
| D3 | 색은 role 이름, 문자열 아님 |
| D4 | Chip·Callout·ResultSection이 SEED에서 가져온 것 |

## 결정

### D1. 모든 축에 어휘 하나

- 결정: 축 이름과 뜻
  - `tone`: 색의 뜻, role 이름
    - `neutral`, `brand`, `informative`, `positive`, `warning`, `critical`
  - `variant`: surface 처리(`solid`, `weak`, `outlineWeak` 등)
  - `size`: 상대 step(`xsmall`, `small`, `medium`, `large`), 물리 크기가 계약일 때만 숫자
  - `weight`: 선이나 표식의 강조(`regular`·`bold`, `thin`·`thick`)
  - `layout`: content 배치(`withText`, `iconOnly` 등)
  - `type`: content 종류만, 시각 role 금지
- 결정: 상태는 SEED Lynx preset처럼 boolean(`selected`, `disabled`)
  - 누름이 animation하는 상태는 variant 아님 (ADR 0014 D1)
  - on/off mode는 boolean, 기본값 이름만 바꾸는 enum 금지
  - 한 mode에서만 뜻 있는 prop은 runtime 무시 대신 type이 배제
- 근거: SEED component spec의 축 빈도는 `size`, `tone`, `variant` 순, `type`은 content 종류만
- 기각: TDS 축 이름(`type`, `style`, `tiny`..`big`)
  - 한 축에 이름 여럿, `style`은 React Native `StyleProp`과 충돌

### D2. 동작마다 part 하나

- 결정: 부분의 동작이 다르면 mode prop 대신 한 모양 위의 별도 part
  - `Chip.Button`: action
  - `Chip.Toggle`: on·off
  - `Chip.RadioRoot`·`Chip.RadioItem`: 여럿 중 하나
  - Chip 공통: `Chip.Label`, `Chip.PrefixIcon`, `Chip.SuffixIcon`, `chipRecipe`
  - `Callout`: 정적, link 가능
  - `ActionableCallout`: touch target 하나, chevron
  - `DismissibleCallout`: 닫기 button
  - `ResultSection`: component 하나, 두 action 모양 고정
- 결정: caller가 재배치하는 part는 namespace(`Chip.*`), 아니면 flat prop
  - flat prop 예: `title`, `description`, `primaryActionProps`
- 결정: 상태 prop 이름은 SEED 것
  - `value`·`defaultValue`·`onValueChange`
  - `checked`·`defaultChecked`·`onCheckedChange`
  - `open`·`defaultOpen`·`onDismiss`
  - controlled·uncontrolled 모두 변경 보고 (`useControllableState`)
- 결정: part마다 자기 동작을 접근성 role로 알림
  - button `button`, toggle `togglebutton`, radio item `radio`, group `radiogroup`
  - toggle과 radio item은 `checked` 보고
  - Android는 checkable role의 `selected`를 not checked로 읽음
- 결정: `asChild` 없음
  - React Native에 넘길 DOM slot 없음, SEED Lynx build도 제외
- 근거: SEED API guide가 mode prop 대신 동작별 part로 분리

### D3. 색은 role 이름, 문자열 아님

- 결정: 새 component에 자유 색 prop 없음
  - 색은 `tone`과 `variant`에서
  - 색 이름이 필요하면 role 이름 type
    - surface `PressableBgToken`, text `FgColorName`, 선 `StrokeColorName`
  - role에 없는 색이 필요하면 role 추가
- 기각: SEED escape hatch `(string & {})`
  - 아무 hex나 component에 도달

### D4. Chip·Callout·ResultSection이 SEED에서 가져온 것

- 결정: Chip
  - `variant` `solid`·`outlineWeak`, 세 size의 SEED 높이와 inset, t4 medium label
  - `tone`(`neutral`, `brand`)은 선택 상태 색, SEED checkmark·radiomark·switchmark 방식
    - app의 선택 chip은 brand 색
  - disabled는 SEED opacity 대신 `bg.disabled`·`fg.disabled`, SEED button과 같음
  - 선택된 chip은 축소만, fill이 이미 상태 표시 (ADR 0014 D1)
  - `Chip.Button`은 `tone` 없음, 선택 fill이 필요하면 `Chip.Toggle`이나 새 part
  - `outlineStrong`, `layout="iconOnly"`, prefix avatar 제외, app이 그리지 않음
- 결정: Callout
  - SEED 모양(padding, gap, radius, 최소 높이), t4 한 문단, title bold
  - 공통 다섯 tone은 각자의 weak surface
  - SEED `magic` 대신 `ai` tone, gradient 없이 `bg.aiWeak` 위 `fg.ai`
    - SDS에 gradient token 없음
  - `brand` tone 추가, `bg.brandWeak` 위
- 결정: ResultSection
  - `size` `large`·`medium`, `asset`, `title`, `description`
  - `primaryActionProps`, `secondaryActionProps`
  - primary는 neutral weak, secondary는 ghost
  - text style은 pixel 크기로 옮김 (ADR 0012 D2)
  - primary는 sign-in gate용 `tone: 'brand'` 가능
- 결정: label과 접근성 label은 모두 caller 몫
