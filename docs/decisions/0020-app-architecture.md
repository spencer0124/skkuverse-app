# 0020. 앱 코드는 화면, ViewModel, 데이터 층으로 나누고 검사로 지킨다

- 문제: 같은 일을 하는 코드가 화면, hook, 공용 package에 흩어졌고, 에이전트는 옆 파일을 따라 써서 더 달라졌다.
- 결정: 층마다 하는 일을 하나로 정하고, 층을 어긴 코드는 lint와 테스트에서 실패하게 한다.

```text
화면 (그리기) → use* ViewModel (데이터와 동작 묶기) → .service (React 밖의 일, 있을 때만)
                                                    → .client (서버) · .repository (앱이 가진 데이터) · .store (상태)
                                                    → .rules 등 순수 파일 (판단과 변환)
```

## 결정

### D1. 각 층은 무엇을 하나

| 파일 | 하는 일 | 예 |
| --- | --- | --- |
| route, screen, component | 그리기만 한다 | `HomeScreen` |
| `use*` hook (ViewModel) | 데이터와 동작을 화면이 쓸 모양으로 묶는다 | `useHome` |
| `.service` | React 밖에서 시작하거나 순서가 있는 일을 한다 | 링크로 mini app 열기 |
| `.client` | 서버나 외부 시스템을 부르고 응답을 앱 데이터로 바꾼다 | 공지 목록 받기 |
| `.repository` | 앱이 가진 데이터를 읽고 쓴다 | Firestore의 프로필 |
| `.store` | 화면이 바뀌어도 남는 앱의 상태를 담는다 | 지도에서 연 sheet |
| `.rules`, `.schema` 등 순수 파일 | 판단과 변환만 하고, 네트워크와 저장소를 쓰지 않는다 | 층 이름 만들기 |

- 결정: 표의 위에 있는 층이 아래 층을 부르고, 거꾸로 부르지 않는다. 데이터 층의 이름은 서버의 코드와 같다.
- 이유: 이름의 뜻이 여럿이면 에이전트는 먼저 읽은 뜻을 따라 쓴다. 처음에는 `service`의 뜻이 세 가지였다.

### D2. 널리 쓰는 다른 구조는 왜 고르지 않았나

| 고르지 않은 구조 | 이유 |
| --- | --- |
| class로 쓰는 ViewModel (MobX) | React hook이 이미 ViewModel의 일을 한다 |
| Clean Architecture의 interface와 구현 쌍 | 역할마다 구현이 하나뿐이라 파일만 는다 |
| Redux | 서버 데이터는 React Query, 앱 상태는 Zustand가 이미 맡는다 |
| Feature-Sliced Design | 한 기능이 여러 폴더로 흩어지고, `app` 층이 Expo Router의 폴더와 겹친다 |
| Android처럼 서버와 기기 데이터를 합치는 repository | 버스와 지도에는 기기 데이터가 없어 넘기기만 하게 된다 |
| `.client`와 `.repository`를 `.api`와 `.storage`로 부르기 | 서버의 코드와 이름이 달라진다 |

### D3. 서버를 부르는 `.client`는 endpoint마다 만드나

- 결정: 아니다. 기능이 부르는 상대 시스템마다 하나를 만들고, 그 시스템의 호출을 모두 그 안에 둔다.
- 이유: 파일을 나누면 같은 서버의 오류 처리와 timeout 설정이 여러 곳에 흩어진다.
- 예: 교통 기능은 버스 노선, 실시간 위치, 시간표를 모두 `transit.client`에서 부른다.
- 제외: endpoint마다 파일 하나 두기. endpoint가 기능의 단위가 되어, client만 있는 폴더가 생긴다.

### D4. ViewModel은 언제 만들고 무엇을 돌려주나

- 결정: 서버 데이터나 저장된 상태, 비동기 동작을 쓰는 화면마다 하나 만든다. 늘 객체를 돌려준다.
- 이유: 객체로 돌려주면 값을 하나 더해도 쓰는 화면을 고치지 않는다.
- 예: home은 `{ sections }`를 돌려준다. 불러오는 중과 오류를 다르게 그리는 화면은 `status`를 함께 받는다.
- 제외: 끼워 넣은 section의 데이터를 바깥 화면이 받기. home의 명예의 전당은 자기 ViewModel이 직접 데이터를 받는다.

### D5. 기기 기능(native SDK)은 어디서 부르나

- 결정: SDK마다 `platform` 폴더의 wrapper 하나만 부르고, 다른 코드는 그 wrapper를 쓴다.
- 이유: 부르는 곳이 하나라야 오류를 던지지 않고 개발 빌드에서 보내지 않는 것을 모두 지킨다.
- 예: 화면은 Analytics SDK를 직접 부르지 않고 `track()`을 부른다.
- 제외: 지도나 sheet도 wrapper로 감싸기. SDK와 달리 화면마다 따로 있어서, 그것을 가진 ViewModel이 직접 움직인다.
- 한계: 광고 banner는 화면에 그리는 view라서 wrapper로 감싸지 못하고, 광고 기능의 component가 직접 쓴다.

### D6. 파일마다 어떻게 테스트하나

| 파일 | 테스트 | 이유 |
| --- | --- | --- |
| 순수 파일 | 입력과 기대하는 값을 표로 적는다 | 기기나 네트워크 없이 모든 경우를 돌릴 수 있다 |
| `.schema` | 서버가 공개한 응답 예시와 일부러 망가뜨린 응답을 읽힌다 | 서버가 실제로 보내는 모양을 읽는지 확인한다 |
| `.client`, `.repository`, `.service` | HTTP client와 기기 저장소만 가짜로 바꾼다 | 나머지는 실제 파일이 돈다 |

- 결정: `apps/mobile`의 새 테스트는 vitest로 쓴다.
- 제외: `node:test`로 쓰기. 다른 파일을 상대 경로로 import하는 파일을 읽지 못한다.

### D7. 층과 폴더 규칙은 누가 지키게 하나

| 규칙 | 검사하는 것 |
| --- | --- |
| 무엇을 import하는지, 순수 파일이 시계나 네트워크를 쓰는지 | `arch` lint 규칙 |
| 파일 이름, 폴더 모양, 기능끼리 서로 물고 도는 import | 구조 테스트 |
| 이름이 알맞은지, 순수 파일을 어떤 주제로 나눌지 | review |

- 이유: 글로만 적은 규칙은 읽은 사람만 지키고, 에이전트는 옆 파일을 따라 쓴다.
- 제외: eslint-plugin-boundaries와 dependency-cruiser. 우리 규칙과 테스트가 이미 하는 일에 의존성을 더한다.
- 한계: game이 프로필의 repository를 읽는 한 곳은 lint의 예외다. 넘기기만 하는 `.service`를 만들지 않으려 해서다.
