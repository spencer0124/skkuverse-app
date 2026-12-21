# 0001. 문서는 Diátaxis로 나누고 값 대신 원본을 가리킴

- 문제: `docs/`에 문서가 규칙 없이 쌓여 코드에서 복사한 값이 조용히 낡음
- 결정: 독자의 필요로 폴더를 나누고, 값은 원본을 가리키고, 코드가 말 못 하는 것만 기록

| ID | 결정 |
| --- | --- |
| D1 | `docs/`는 독자의 필요로 Diátaxis 폴더에 나눔 |
| D2 | 문서는 값을 복사하지 않고 원본을 가리킴 |
| D3 | 문서는 코드가 말 못 하는 것만 담음 |
| D4 | ADR 외 문서는 frontmatter, H1 하나, 한 줄 요약으로 시작 |
| D5 | markdownlint-cli2가 문서를 검사, Prettier 없음 |
| D6 | 파일 이름은 소문자 kebab-case |

## 결정

### D1. `docs/`는 독자의 필요로 Diátaxis 폴더에 나눔

- 결정: 주제가 아닌 독자의 필요로 폴더 선택
  - `tutorials`: 배움, `how-to`: 할 일, `reference`: 찾아봄, `explanation`: 이해
  - ADR은 `decisions`
  - 문서 하나는 필요 하나, 절차와 배경이 섞이면 나눔
  - package 하나 안의 지식은 그 workspace 안 문서
  - `docs/`는 package 경계를 넘는 지식만
- 근거: 2026-07 runbook, native 메모, API 계약, postmortem, 초안이 한 폴더에 혼재
- 감수: 새 문서마다 분류 판단 필요

### D2. 문서는 값을 복사하지 않고 원본을 가리킴

- 결정: 버전, 측정값, 개수를 문서에 쓰지 않음
  - 값이 있는 원본 파일을 가리킴
  - 예시에 값이 필요하면 `<version>` 같은 placeholder
- 근거: 2026-07 감사 1회에서 코드 값을 복사해 낡은 문서 9건

### D3. 문서는 코드가 말 못 하는 것만 담음

- 결정: 문서에는 결정과 이유, 저장소 밖 제약, 저장소를 넘는 절차만
  - 파일 목록, 다른 저장소가 소유한 type·계약의 재진술 금지
  - 호출자 목록, 이력 금지, 이력은 git
  - 사실 하나는 한 곳에만
  - 그 밖에 담을 것이 없는 문서는 삭제

### D4. ADR 외 문서는 frontmatter, H1 하나, 한 줄 요약으로 시작

- 결정: 문서는 frontmatter, `# H1` 하나, `>` 한 줄 요약 순서로 시작
  - frontmatter 필드: `title`, `type`, `status`, `owner`, `last-updated`, `audience`
  - `##` 단계 건너뜀 금지
  - ADR은 frontmatter 없는 결정 카드 형식

### D5. markdownlint-cli2가 문서를 검사, Prettier 없음

- 결정: `yarn lint:md`가 markdownlint-cli2 실행, `yarn lint`에 연결
  - rule 설정과 검사 경로 설정은 별도 파일
  - rule 설정은 다른 저장소와 그대로 공유
- 기각: Prettier 도입
  - 이 monorepo에 formatter 없음, lint `--fix`로 충분

### D6. 파일 이름은 소문자 kebab-case

- 결정: 문서 파일은 소문자 kebab-case `.md`
  - ADR은 `NNNN-kebab-title.md`, 0으로 채운 4자리
  - 대문자 이름은 GitHub가 특별 취급하는 파일만 (`README`, `LICENSE`)
