# 0016. lint 부채는 ESLint bulk suppression과 기록 guard로 ratchet

- 문제: 새 design lint 규칙마다 기존 위반이 쌓여 있어 `error`·`warn` 모두 모든 편집을 막음
- 결정: 기존 위반은 ESLint bulk suppression으로 기록, guard가 기록 증가를 막고 예외는 세 형식만

| ID | 결정 |
| --- | --- |
| D1 | bulk suppression이 기존 위반을 기록 |
| D2 | guard가 기록 증가를 막음 |
| D3 | 관심사마다 rule ID 하나, local plugin |
| D4 | 모든 규칙은 `error` |
| D5 | 예외는 정해진 세 형식만 |
| D6 | 규칙 켜기는 그 규칙만 기록, `--fix` 없음 |

## 결정

### D1. bulk suppression이 기존 위반을 기록

- 결정: 저장소 root의 `eslint-suppressions.json`이 파일·규칙별 개수 기록
  - 개수를 넘은 파일은 그 규칙의 모든 위반과 함께 실패
  - 기록 없는 파일은 0부터
  - 더 이상 도달하지 않는 개수는 `yarn lint:prune` 전까지 exit 2
  - 고친 위반은 같은 변경에서 기록을 줄임
  - 기록은 migration 진행 지표, `yarn sds:report`가 규칙별 합계 출력
- 근거: `yarn lint`는 `--max-warnings 0`, migration은 화면 확인을 거쳐 batch 단위로 병합
- 기각: legacy 파일 머리의 `/* eslint-disable */`
  - 같은 파일의 새 위반이 통과
- 기각: ratchet plugin이나 Betterer 같은 snapshot 도구
  - ESLint 내장 기능에 의존성 추가

### D2. guard가 기록 증가를 막음

- 결정: guard가 작업 tree의 기록을 base revision과 비교해 다음을 실패 처리
  - 파일·규칙 개수 증가
  - base 항목의 git rename이 아닌 새 파일·규칙 항목 (`git diff -M`)
  - 존재하지 않는 파일을 가리키는 항목
- 결정: base 기록에 없는 rule ID는 허용, 규칙을 켜는 경로
  - 기록 파일이 없으면 빈 기록
- 결정: 비교 base
  - `yarn lint`: `HEAD`, 작업 tree가 마지막 commit보다 커지지 않음
  - CI push: `github.event.before`, push한 모든 commit 포함
  - CI pull request: target과의 merge base
  - CI는 처음 기록된 rule ID와 예외 registry 변경을 job summary에 기록
- 근거: `--suppress-all`·`--suppress-rule` 재실행은 오늘의 위반을 새 허용치로 적고 ESLint는 통과 처리
- 감수: 같은 파일에서 위반 하나를 고치고 같은 규칙 위반 하나를 더하면 개수가 같아 통과
  - 좁은 rule ID로 구멍을 줄임
- 감수: rename은 git이 rename으로 볼 때만 인식, 로컬은 stage된 `git mv` 필요
- 감수: 0에 도달한 규칙은 이후 새 규칙처럼 다시 기록 가능
  - job summary에 새 rule ID로 표시
- 기각: 위반별 fingerprint
  - 비용 대비 이득 작음

### D3. 관심사마다 rule ID 하나, local plugin

- 결정: SDS 관심사마다 local plugin `sds`의 규칙 하나
  - plugin은 CommonJS module, root `eslint.config.js`가 require, package·build 없음
  - 기존 `no-restricted-syntax` selector는 기록하지 않음, 0 유지
  - 넓은 import 금지는 기존 `no-restricted-imports` 배열에 추가
  - 두 번째 `no-restricted-imports` block은 첫 block의 option을 조용히 버림
- 근거: suppression은 rule ID마다 개수, 한 `no-restricted-syntax`에 묶인 selector는 개수 공유
- 기각: selector를 `no-restricted-syntax` 하나에 묶음
  - prune이 selector를 구분 못 함, D2의 바꿔치기 구멍이 커짐

### D4. 모든 규칙은 `error`

- 결정: 규칙은 기록과 함께 켜거나 끔, `warn` 없음
- 근거: `warn`은 기록되지 않고 `--max-warnings 0`에서 즉시 실패

### D5. 예외는 정해진 세 형식만

- 결정: `sds/*`·`arch/*` 규칙을 끄는 형식은 셋뿐
  - 규칙 block의 `files` 범위: 규칙이 다스리지 않는 영역 전체 (token 정의, 번들된 game page)
  - registry 항목 `{ files, rules, reason }`, `sds/*`만: 규칙 목적 밖의 파일 전체
  - `// eslint-disable-next-line <plugin>/<rule> -- <reason>`: 한 줄과 이유
- 결정: `sds/require-disable-reason`이 셋째 형식 강제
  - `sds/*`·`arch/*`의 block·파일 단위 disable은 이유가 있어도 실패
  - 규칙을 지정하지 않은 disable 실패
  - `sds/*`·`arch/*`를 설정하는 inline config 주석 실패
  - 모든 규칙의 disable은 최소 길이 이상의 이유 필요
    - 2026-10-25 이유 없는 `react-hooks/exhaustive-deps` disable이 빠진 dependency의 이유를 숨김
  - `reportUnusedDisableDirectives: "error"`, 낡은 disable 실패
- 결정: `yarn lint`가 main pass 뒤 disable guard pass 실행
  - meta 규칙만, inline config 끔, 어떤 주석도 meta 규칙을 끌 수 없음
  - ESLint Node API 사용, ESLint 9에서는 `eslint-suppressions.json` 미적용
  - root config의 files, parser, ignores 유지, 규칙만 교체
- 결정: `yarn sds:exceptions`가 disable 주석과 이유, registry 항목, 기록된 부채를 구분해 출력
- 근거: main pass에서는 meta 규칙을 끄는 주석이 그 주석의 보고를 숨김
- 감수: 편집기는 기록된 위반을 error로 표시
  - ESLint 9 Node API는 suppression을 적용하지 않음

### D6. 규칙 켜기는 그 규칙만 기록, `--fix` 없음

- 결정: 규칙을 켜는 commit이 규칙을 `error`로 추가하고 그 규칙만 기록
  - `eslint . --no-cache --suppress-rule sds/<id>`, config와 기록을 함께
  - `--no-cache`: cache 결과는 파일을 넘나드는 규칙에서 낡을 수 있음
- 기각: `--suppress-all`
  - 그 순간 다른 규칙의 error까지 기록
- 기각: ESLint suppression guide처럼 `--fix`와 함께 기록
  - autofix 가능한 SDS 규칙이 모든 시각 변경을 screenshot 확인 없이 한 번에 적용
