# 0011. 색은 adaptive palette 위의 semantic role로 읽음

- 문제: TDS 색 이름표가 값만 말하고 용도는 말하지 않아 role 하나만 옮길 수 없음
- 결정: SEED처럼 palette 위에 role 층, brand는 `pine`, scheme 출처는 `SDSProvider` 하나

| ID | 결정 |
| --- | --- |
| D1 | role은 adaptive palette의 step을 가리킴 |
| D2 | 대비는 두 mode에서 WCAG 2.x로 측정 |
| D3 | brand는 `pine`, CTA는 `bg.brandSolid` |
| D4 | `bg.neutralSolid`는 SEED보다 한 step 배경 쪽 |
| D5 | scheme 출처는 `SDSProvider` 하나, 기본은 light 고정 |
| D6 | Button 누름은 surface를 `-pressed` role로 바꿈 |

## 결정

### D1. role은 adaptive palette의 step을 가리킴

- 결정: `SdsPalette`가 step마다 mode별 hex 하나 보유
  - palette 파일은 import 없음
  - umbrella `design.colors` contract가 palette 파일을 byte 단위로 vendoring
- 결정: semantic role은 hex 없이 palette step만 참조
  - 이름은 SEED 문법: property(`fg`·`bg`·`stroke`), role, variant, state
  - TS 이름은 camelCase 경로, 예: `color.bg.brandSolid`
  - 모든 token에 light·dark 값, 빠지면 compile error
  - SDS가 쓰는 role만 유지
  - SEED의 `magic`·`banner`·`manner-temp`·`focus-ring`·deprecated token 제외
- 결정: role step은 SEED와 같음
  - `fg.{role}` 700, `-contrast` 900, `weak` 100, `stroke.*Weak` 300
  - 예외는 brand(D3)와 `bg.neutralSolid`(D4)
- 근거: 값만 말하는 이름은 같은 값을 쓰는 모든 곳을 함께 옮겨야 role이 움직임
- 기각: TDS 평면 이름표(`SdsColors.grey700`)
  - 용도가 이름에 없음
  - `background`·`greyOpacity*`처럼 dark에서 뜻이 틀어지는 이름 존재

### D2. 대비는 두 mode에서 WCAG 2.x로 측정

- 결정: 대비 기준은 WCAG 2.x AA
  - 본문 text 4.5:1
  - 큰·굵은 text, icon, 그 밖 비text 표식 3:1
- 결정: role이 존재하는 이유인 fg·bg 쌍을 두 mode 모두 측정
  - layer 위 neutral text
  - 자기 fill 위 `on*Solid`
  - 자기 weak fill 위 `-contrast`
- 결정: SEED step 700의 status 색은 3:1 색
  - `fg.critical`·`fg.informative`·`fg.positive`·`fg.warning`
  - icon과 큰·굵은 text 전용
  - 본문 크기 status text는 `-contrast`
  - status solid 위 흰 label도 3:1
- 결정: 측정 제외 role
  - `fg.disabled`: WCAG가 disabled control 기준 없음
  - `fg.placeholder`: 뜻은 늘 보이는 label이 전달 (FIELD-02)
  - pressed fill: WCAG는 정지 상태만 측정
  - 예외: CTA pressed fill은 label이 남아 3:1
- 근거: 2026-10-11 선택, platform checker가 WCAG 2.x 보고, 본문 크기 status 색에서 더 엄격
- 감수: SEED 기준(APCA)이 통과시키는 step 700 status 색이 흰 바탕 4.5:1 미만
- 기각: APCA
  - platform checker가 보고하지 않음

### D3. brand는 `pine`, CTA는 `bg.brandSolid`

- 결정: brand hue는 `pine`, positive의 `green`과 분리
  - SEED가 brand palette를 따로 두는 방식
  - role은 SEED brand token을 따름, 값은 SDS 고유
- 결정: brand role의 step
  - `bg.brandSolid`(CTA): light pine 900, dark pine 500
  - `bg.brandSolidPressed`: light 1000, dark 600
  - `fg.onBrandSolid`: 두 mode 흰색 고정
  - `fg.brand`: light 800, dark 700
    - mode의 모든 layer에서 4.5:1을 넘는 배경 쪽 첫 step
  - `fg.brandContrast`: 900, `bg.brandWeak` 위 text
  - `bg.brandWeak`·`bg.brandWeakPressed`: light 100·200, dark 200·300
    - dark 100에서는 pine과 green의 채도가 낮아 positive와 구분 불가
  - `stroke.brandSolid` 900, `stroke.brandWeak` 300
- 결정: 두 mode에서 늘 어두운 surface는 role 대신 palette 값
- 근거: dark pine 900은 밝은 mint, 흰 label 4.5:1을 넘는 가장 밝은 dark step은 pine 500
- 기각: 옛 `brand`(pine 700)를 text 색으로 유지
  - 흰 바탕 4.5:1 미만

### D4. `bg.neutralSolid`는 SEED보다 한 step 배경 쪽

- 결정: `bg.neutralSolid`는 light grey 800, SEED는 900
  - pressed step은 두 mode 모두 배경 쪽, SEED와 같음
  - solid가 이미 scale 끝, 더 멀리 갈 step 없음
- 근거: neutral Button이 늘 채운 step, 화면 변화 없음

### D5. scheme 출처는 `SDSProvider` 하나, 기본은 light 고정

- 결정: `SDSProvider`의 `ColorSchemeProvider`가 app 정책과 OS 응답으로 scheme 결정
  - 정책은 SEED `colorMode`: `'system'`, `'light-only'`, `'dark-only'`
  - 모든 읽기는 `useResolvedScheme()`
  - React Native `useColorScheme` import는 lint가 금지, `ColorSchemeProvider`만 예외
  - 하위 `ColorSchemeProvider`가 subtree scheme 고정, 늘 어두운 화면이 사용
- 결정: 기본 정책은 `light-only`, app은 정책을 넘기지 않음
  - `userInterfaceStyle: "light"` 유지, OS도 light 보고
- 결정: 두 mode를 load 시점에 해석, SEED Lynx build와 같음
  - `createThemedStyles(f)`: module load 때 light·dark StyleSheet 생성, hook이 하나 선택
  - `useSemanticColors()`: prop으로 넘길 색
  - module scope에서 읽은 색은 scheme을 따르지 않음
- 감수: light 고정이 두 곳, `colorMode` 기본값과 native `userInterfaceStyle`
  - dark mode는 둘 다 바꿔야 함, 후자는 native rebuild
- 기각: `SDSProvider` 설정과 component의 OS 직접 조회를 함께 사용
  - scheme 출처가 둘이면 화면마다 다른 답 가능

### D6. Button 누름은 surface를 `-pressed` role로 바꿈

- 결정: Button은 tone마다 색을 role에서 읽음
  - 누르면 surface가 `-pressed` role로 바뀜, label 색 유지
  - seed hex에서 파생한 색 없음
  - 누름 방식 전체는 ADR 0014 D1
- 근거: seed hex의 alpha overlay를 같은 hex 위에 그린 옛 누름은 변화가 보이지 않았음
