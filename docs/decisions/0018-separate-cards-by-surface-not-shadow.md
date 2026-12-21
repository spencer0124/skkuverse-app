# 0018. card는 surface나 stroke로 구분, shadow는 떠 있는 요소만

- 문제: card의 `card` shadow는 light에서 거의 안 보이고 dark 바탕에서는 사라짐
- 결정: card는 surface나 stroke로 바탕과 구분, shadow는 떠 있는 요소의 `SdsShadows` level만

## 결정

### D1. card는 surface나 stroke로 바탕과 구분

- 결정: card는 화면마다 surface나 stroke 중 하나로 바탕과 구분 (owner, 2026-10-11)
  - surface: `bg.layerBasement` 위 `bg.layerDefault`, 또는 바탕과 다른 fill
  - stroke: fill이 바탕과 같은 card는 `stroke.neutralWeak` 테두리
  - 두 scheme 모두 card는 shadow로 구분하지 않음
  - surface와 stroke는 dark 값이 있는 role, dark에서도 가장자리 유지
  - 떠 있지 않은 요소의 shadow는 review 지적 사항 (ELEV-04)
- 근거: 4% 검정 3pt blur는 light에서 얼룩, 검정에 가까운 dark 바탕에서는 안 보임

### D2. shadow는 떠 있는 요소만

- 결정: shadow는 화면 위에 떠서 content가 움직여도 자리를 지키는 요소만
  - floating button, map 위 popover와 floating panel
  - sheet, 하단 CTA, floating search capsule
- 결정: shadow는 `SdsShadows` level, 직접 값 금지 (`sds/no-raw-shadow`)
  - `level1`: 복잡한 content 위 작은 표식 (thumbnail 위 badge)
  - `level2`: floating control (floating action button, map control)
  - `level3`: content 위 floating panel이나 capsule (map 위 card, floating search capsule)
  - `glassFloat`: 실제 Liquid Glass 옆에서 약하게 한 `level2`
  - segmented control indicator는 control 안의 자기 lift
- 결정: `GlowBackdrop`의 색 glow는 강조, elevation 아님, 이 결정 밖
- 근거: SEED는 shadow를 화면 위에 놓인 것에만 사용, list 흐름 속 card에는 없음

### D4. `SdsShadows.card` 없음

- 결정: card shadow token 삭제, 다음 card가 집어 쓰지 않게 함
  - 임시 `elevated`와 쓰이지 않던 `bottomSheet` token도 삭제 (ELEV-05)
- 근거: shadow token 파일은 web 저장소로 vendoring되지 않음, 이 저장소 밖에서 읽는 곳 없음
