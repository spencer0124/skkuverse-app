# 0012. type scale은 가장 작은 크기부터 번호, 크기는 SDS 값

- 문제: TDS type 이름이 SEED와 반대 방향, 같은 이름이 체계마다 다른 크기
- 결정: SEED 방향의 scale 하나(`t1`이 최소), 크기는 app이 그리던 값

| ID | 결정 |
| --- | --- |
| D1 | scale 하나, 가장 작은 크기가 `t1` |
| D2 | 방향과 문법만 SEED, 크기는 SDS 값 |
| D3 | 크기와 weight는 따로 |
| D4 | 이름은 한 번에 바꾸고 alias 없음 |

## 결정

### D1. scale 하나, 가장 작은 크기가 `t1`

- 결정: `SdsTypeScale`이 모든 크기와 절대 line height 보유
  - `t1`이 최소, step마다 크기와 line height 모두 증가
  - step 번호 사이 빈칸 없음
  - `Txt`의 `typography` prop은 scale key만, 옛 sub-step 이름은 typecheck 실패
- 감수: 두 step 사이 새 크기는 위 이름 전부를 밀어냄
  - 그 이동은 한 변경으로 처리 (D4), 기존 step 우선
- 기각: TDS 방향(`t1`이 최대)과 sub-step(`st1`..`st13`) 유지
  - 한 크기에 이름 둘(`t3`과 `st6`이 모두 22px)
  - SEED와 같은 이름이 다른 크기

### D2. 방향과 문법만 SEED, 크기는 SDS 값

- 결정: scale은 app이 이미 그리던 크기만 보유
  - `t1`..`t4`는 SEED와 크기 같음
  - `t5` 이상은 SEED와 번호만 같고 크기 다름
  - 작은 step line height 1.5배, SEED는 약 1.35배
  - 크기는 `SdsTypeScale`에서 읽음, SEED step 이름으로 복사 금지
  - SEED text style은 pixel 크기로 옮김
- 결정: scale 구성 규칙
  - 쓰는 곳이 없는 크기는 제외
  - 크기마다 line height 하나
- 근거: SEED에 15px·17px 없음, 본문을 SEED 16px로 바꾸면 모든 화면 변경

### D3. 크기와 weight는 따로

- 결정: `Txt`는 step과 weight를 따로 받음
  - `<Txt typography="t7" fontWeight="bold">`
  - SEED React `Text`의 `fontSize`·`fontWeight` 분리와 같음
- 결정: `SdsTypo` 이름은 weight 포함, `t{n}{Regular|Medium|SemiBold|Bold}`
  - SEED에 600 없음, SDS 최소 style만 `t1SemiBold`
  - `SdsTypo`는 app이 읽는 쌍만 보유, 각 쌍은 scale에서 생성
  - 없는 weight는 step style 뒤 `...wantedSans('<weight>')` spread, lint 강제
- 근거: 옛 `SdsTypo` 이름(`t1`..`t7`, `sub5`..`sub13`)은 weight를 말하지 않음

### D4. 이름은 한 번에 바꾸고 alias 없음

- 결정: 모든 호출을 한 변경에서 옮기고 옛 이름 삭제
  - 옛 `t1`(최대)과 새 `t1`(최소)은 한 이름에 공존 불가
- 근거: typography 이름은 process 경계를 넘지 않음, server payload에 없음
- 기각: 호출부마다 단계적 이동
  - 같은 이름이 파일마다 다른 크기, 오류 없이 섞임
