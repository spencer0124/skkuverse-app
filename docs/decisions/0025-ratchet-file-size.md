# 0025. 파일 크기는 역할별 예산의 ratchet, 최대 파일 상한 아님

- 문제: 구조 규칙은 이름·폴더·import만 검사, `useMapHost`가 842줄·약 20개 관심사로 자라도 통과
- 결정: `arch/file-size`가 역할별 예산 초과를 단계마다 보고, 기록한 초과분만 허용

## 결정

### D1. 역할별 예산, 빈 줄이 아닌 줄로 셈

- 결정: `arch/file-size`는 token이나 주석이 있는 줄을 셈
  - 빈 줄만 무료, 주석도 코드처럼 예산 차지
  - server의 `max-lines`와 같은 셈법
- 결정: 예산은 파일 역할을 따름, 값은 `SIZE_LIMITS`
  - `use*` hook(ViewModel): `SIZE_LIMITS.hook`
  - view, route, service, client, repository, store, platform wrapper: `SIZE_LIMITS.file`
  - pure file(`.schema`, `.rules`, `.types`, `.constants`)과 `.generated`: 예산 없음
- 결정: hook 판정은 이름이 아닌 내용
  - 파일 이름이 `use*`, default export가 `use*` 함수, 또는 export 함수가 모두 `use*`
- 결정: `max-statements-per-line` 1, 문장을 한 줄에 붙여 예산을 피할 수 없음
- 근거: 선택 시점 250·400, 2026-10-25 tree에서 각 역할의 95번째 백분위 위
- 기각: pure file 예산
  - pure file은 크기가 아닌 주제로 나눔, ADR 0020 D2

### D2. 예산 초과는 `SIZE_STEP`마다 보고 하나, 기록하고 고정

- 결정: 예산을 넘은 `SIZE_STEP`줄마다 보고 하나, 모든 보고는 1행
  - 단계 시작 줄에 보고하면 위쪽 편집마다 보고와 disable 위치가 움직임
- 결정: rule을 켤 때 초과 파일을 단계 수로 ESLint bulk suppression에 기록, ADR 0016
  - 다음 단계 전까지 작은 수정은 통과
  - 한 단계 늘면 실패, 메시지가 옮겨 낼 것을 제시
  - 한 단계 줄면 `yarn lint:prune`으로 기록을 낮춤, 다시 늘 수 없음
  - 새 파일은 예산 안에서 시작, 켜진 rule에 새 기록 없음
- 결정: 한도는 제자리 완화만 가능
  - `SIZE_LIMITS`·`SIZE_STEP` 상향은 기록을 낮춤, 같은 커밋에서 prune
  - 하향은 기록을 늘림, guard가 거부
- 근거: 선택 시점 `SIZE_STEP` 50
- 감수: 한 단계 안의 증가는 보고 없음
  - 단계 직전 파일은 1줄, 단계 직후 파일은 거의 한 단계까지 증가 가능
- 기각: 최대 파일에 맞춘 `max-lines` 상한
  - 리뷰가 통과시킬 것 외에 막는 것 없음, ADR 0020 D5
- 기각: 기록 없는 고정 상한
  - 초과 파일이 한꺼번에 실패, 결국 rule을 끔
- 기각: 파일마다 정확한 줄 상한
  - 큰 파일의 한 줄 수정마다 실패, 편집마다 기록을 다시 씀
- 기각: hook 반환값 폭 상한
  - 크기 rule과 같은 파일을 지목, 새로 알려 주는 것 없음

### D3. 예외는 1행의 이유 있는 line-level disable, 크기가 곧 주제인 파일만

- 결정: 예외 형식은 파일 1행의 `// eslint-disable-line arch/file-size -- <이유>` 하나
  - 모든 보고가 1행, 아래 편집과 무관하게 유지
  - 예산 안으로 돌아오면 `reportUnusedDisableDirectives`가 실패
  - `arch/*`의 block·file 단위 disable은 `sds/require-disable-reason`이 거부
- 결정: 표처럼 크기가 곧 주제인 파일만, 분리가 늦은 파일은 금지
- 감수: 주석 하나가 파일 전체를 면제
