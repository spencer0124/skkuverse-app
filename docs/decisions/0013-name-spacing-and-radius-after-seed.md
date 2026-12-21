# 0013. spacing과 radius는 SEED scale의 이름과 값

- 문제: TDS spacing·radius 이름은 step 사이에 여유가 없고 `SdsRadius.full`이 pill 아닌 20
- 결정: SEED `dimension`·`radius` scale을 이름과 값 그대로, `full`은 pill

| ID | 결정 |
| --- | --- |
| D1 | scale은 SEED의 이름과 값 |
| D2 | `SdsRadius.full`은 pill |
| D3 | TDS 이름은 app이 읽지 않는 alias로 유지 |
| D5 | spacing·radius literal은 lint가 거부 |

## 결정

### D1. scale은 SEED의 이름과 값

- 결정: SEED의 모든 step 보유
  - `SdsSpacing`은 SEED `dimension.yaml`, `SdsRadius`는 `radius.yaml`
  - `x{n}`은 n × 4px, `x{n}_5`는 그 위 half step
  - `r{n}`도 같은 규칙
  - 새 step은 SEED 이름, 값이 이름에 있어 새 단어 불필요
  - SEED scale 밖 값은 token 전에 design 결정
- 근거: 옛 TDS 값은 모두 SEED scale 위, 이름만 바꿔 pixel 변화 없음
- 기각: TDS 이름(`xxs`..`xxl`) 유지
  - `xs`와 `sm` 사이에 이름 없음, 6·10·14가 literal로 남음

### D2. `SdsRadius.full`은 pill

- 결정: `SdsRadius.full`은 9999
  - React Native는 box보다 큰 radius를 짧은 변의 절반으로 줄임
  - pill이나 원은 `borderRadius: 999` 대신 `SdsRadius.full`
  - 20은 `r5`
- 근거: SEED `$radius.full` 9999, CSS도 같은 방식으로 clamp

### D3. TDS 이름은 app이 읽지 않는 alias로 유지

- 결정: TDS 이름은 자기 step을 가리키는 `@deprecated` alias
  - 두 token 파일은 alias를 두어도 import 없음
  - app은 alias를 읽지 않음, `no-restricted-syntax`가 거부하고 쓸 step을 안내
  - 옛 `full`(20)은 alias 없음, SEED pill이 이름을 가져감
- 근거: umbrella `design.spacing`·`design.radius` contract가 두 파일을 byte 단위로 복사
- 감수: 이 저장소는 skkuverse-web·skkuverse-mini가 읽는 이름을 볼 수 없음
  - alias 삭제는 umbrella를 거치는 cross-repo 변경
- 기각: TDS 이름 삭제
  - 다음 freshness PR에서 web 쪽 이름이 사라짐

### D5. spacing·radius literal은 lint가 거부

- 결정: spacing·radius 값은 token
  - `sds/no-spacing-literal`·`sds/no-radius-literal`이 literal 거부
  - 기존 위반은 ADR 0016의 기록으로만 허용
  - pill이나 원을 그리는 radius literal은 `SdsRadius.full`로 안내
- 근거: 새 literal을 막는 ratchet 없이 옮기면 literal이 다시 생김
