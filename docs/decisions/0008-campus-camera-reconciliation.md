# 0008. 캠퍼스 toggle은 camera를 따르지 않고 카드로 제안

- 문제: toggle이 마커 필터와 camera 목적지를 겸해 camera만 옮기면 건물 없는 지도와 틀린 toggle
- 결정: toggle은 사용자만 바꾸고, 어긋나면 카드로 제안하고, 마커는 캠퍼스로 거르지 않음

| ID | 결정 |
| --- | --- |
| D1 | toggle은 캠퍼스 하나, 사용자만 변경 |
| D2 | 어긋남은 sheet 위 카드로 제안 |
| D3 | 명시적 행동이 추론보다 우선 |
| D4 | 마커는 캠퍼스로 거르지 않음 |
| D5 | 캠퍼스 반경은 서버가 제공 |

## 결정

### D1. toggle은 캠퍼스 하나, 사용자만 변경

- 결정: toggle은 정확히 한 캠퍼스, camera를 따라 움직이지 않음
  - 예외: shell이 camera를 사용자 위치로 cold start하고 그 위치가 캠퍼스 안이면 한 번 전환 (ADR 0022 D5)
- 기각: camera에 가장 가까운 캠퍼스로 toggle 자동 추적
  - 사용자가 둔 control이 눈앞에서 바뀜
  - camera 목적지와 선택을 떼어야 feedback loop 없음

### D2. 어긋남은 sheet 위 카드로 제안

- 결정: camera settle 뒤 toggle과 어긋나면 지도 아래 control 행에 한 줄 카드
  - 사실을 말하고 동사는 채운 버튼
  - camera가 선택 캠퍼스 안: 카드 없음
  - 다른 캠퍼스 안: "지금 {other} 쪽을 보고 있어요", 수락은 toggle만 이동
  - 어느 캠퍼스도 아님: "가까운 캠퍼스는 {nearest} 쪽이에요", 수락은 toggle과 camera 이동
  - 가까운 캠퍼스가 이미 선택이면 camera 이동만, 먼 곳에서 돌아오는 길
- 결정: 판정 시점과 위치
  - settle마다 한 번 (`onCameraIdle`), pan의 매 frame(`onCameraChanged`) 아님
  - React·지도 SDK와 무관한 순수 함수 `resolveCampusSuggestion`
  - 카드는 지도 탭에서만 (ADR 0022 D5)
  - 제안 경로는 shell이 켜고 끔, shared-map shell은 끔 (ADR 0022 D1)
- 근거: 보고 있는 캠퍼스를 다시 framing하면 사용자가 둔 view를 뺏음
  - 화면에 캠퍼스가 없으면 이동 자체가 요청

### D3. 명시적 행동이 추론보다 우선

- 결정: toggle에서 캠퍼스를 고르면 세션 끝까지 drift 카드 숨김
  - 숨김은 세션 범위, 저장 안 함, 재실행하면 다시 제안
  - 닫은 카드는 camera가 선택과 맞을 때까지 같은 제안 숨김
- 결정: locate 누름은 더 새로운 명시적 행동, 숨김 무시
  - 캠퍼스 안에 서 있으면 카드 없이 그 캠퍼스로 전환
  - 어느 캠퍼스도 아니면 카드
  - 누름은 idle이 실제 판정을 낼 때 응답된 것으로 처리
  - 짧은 만료 시간, 응답 없는 누름이 나중의 무관한 pan을 차지하지 않음
- 결정: 위치 권한 거부가 둘 다보다 우선
  - 권한 켜기 카드, 닫기 없음
- 근거: 사용자가 캠퍼스를 고른 뒤의 제안은 반박
  - 권한 없으면 locate 버튼 무동작, 캠퍼스 제안은 실행 불가
  - tracking을 켜면 SDK가 camera 이동 전 옛 위치에서 idle을 먼저 보냄

### D4. 마커는 캠퍼스로 거르지 않음

- 결정: 지도는 endpoint가 준 마커를 모두 그림
  - camera 아래 건물은 toggle과 무관하게 보임
  - 카드는 화면을 다듬을 뿐, 건물을 보이게 하는 장치 아님
- 근거: 두 캠퍼스는 약 33km 거리, 하나는 늘 viewport 밖, SDK가 native로 제외
  - 두 캠퍼스 마커가 이미 한 응답, 추가 fetch 없음

### D5. 캠퍼스 반경은 서버가 제공

- 결정: `GET /map/config`의 `campuses[].radiusM`이 캠퍼스 안 판정
  - 반경은 측정 기준인 좌표 옆, client마다 복제 없음
  - 양쪽 모두 선택 field, 옛 서버는 안 보내고 옛 client는 무시
  - client fallback 상수는 영구, 설치된 build는 서버의 field 유무를 모름
  - 서버와 client는 어느 순서로든 배포
- 결정: 반경은 마커 데이터에서 유도
  - 가장 먼 건물은 반경 절반 미만
  - 반경은 두 중심 거리의 몇 %, 두 원은 겹치지 않음
  - 캠퍼스 판정은 늘 하나
- 근거: 가장 먼 건물이 캠퍼스 중심에서 487m, 두 중심 간 32,692m
