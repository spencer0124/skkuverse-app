# 0023. 모든 플랫폼에 custom tab bar 하나, glass는 iOS 26 이상만

- 문제: NativeTabs는 tab마다 native screen, 아래에 둔 지도가 touch를 못 받고 tab press도 막을 수 없음
- 결정: expo-router headless tabs 위 custom tab bar 하나, 지도 하나를 tab content 아래에 mount

| ID | 결정 |
| --- | --- |
| D1 | 모든 플랫폼에 custom tab bar 하나 |
| D2 | glass는 iOS 26 이상만 |
| D3 | NativeTabs가 주던 동작을 다시 구현, 지도는 앱 시작 때 렌더 |
| D4 | 모든 빌드가 shared-map shell |

## 결정

### D1. 모든 플랫폼에 custom tab bar 하나

- 결정: NativeTabs(iOS 26 이상)와 JS Tabs(iOS 26 미만, Android)를 tab bar 하나로 대체
  - `expo-router/ui` headless tabs, tab을 `useTabsWithTriggers`에 data로 전달
  - `TabList`·`TabTrigger` 없음, `Tabs`는 직계 자식 `TabList`만 찾는데 bar는 map host 안
  - tab route와 deep link 유지
- 결정: bar는 MIT `expo-glass-tabs`를 vendor해 Instagram bar처럼 고침, npm 의존성 없음
  - icon만, tab마다 accessibility label
  - press에 부풂, lens는 drag 속도로 늘어남, 기하는 기기에서 계산
  - Phosphor icon, 대기 `regular`, 선택 `fill`, 두 shell 공통
  - `SquaresFour`(mini app), `MegaphoneSimple`(공지), `MapTrifold`(지도), `Bus`(교통)
  - `MapTrifold`: pin은 지도가 아닌 장소 하나로 읽힘
  - `Bus`는 0.86 배율, glyph가 다른 icon보다 약 1/3 넓음
- 결정: 지도는 tabs layout에 한 번 mount, tab content 아래
  - map·transit tab content는 `TabSlot` `renderFn`으로 `pointerEvents="box-none"`
  - 빈 곳 touch는 지도로, sheet·chip·floating bar는 자기 touch
  - box-none은 `TabSlot`의 `style`에, `pointerEvents` prop은 무시됨
  - `TabSlot`은 `detachInactiveScreens={false}`, 기본 native container의 UIKit view가 touch를 모두 가져감
  - map·transit tab layout은 중첩 Stack 없는 `<Slot/>`, 중첩 Stack screen이 touch를 가져가고 지도 위를 칠함
  - 두 tab에서 연 전체 page는 root Stack에 push
  - 숨은 tab은 mount 유지, freeze 없음
- 결정: map과 transit feature는 서로 import하지 않음
  - shell이 transit의 `TransitSheetViews`를 map의 view 표 옆에 조립, `TransitPlaceFeed`를 map host 안에 mount
  - transit은 runtime에 map을 import, map은 transit을 `import type`으로만 지칭
  - 노선 layer는 `/map/config` `tabs`로 transit tab에 도달
- 근거: 2026-10-23 iOS 26.5·18.6 simulator UIKit hit-testing, `detachInactiveScreens`·`<Slot/>` 없이는 touch가 지도에 닿지 않음
- 감수: system tab bar의 lens morph 포기
- 감수: HIG는 system component 선호, custom tab bar나 custom view glass의 App Store 거절 사례는 찾지 못함
- 기각: 지도 instance 둘과 camera 동기화
  - 지도 메모리 2배

### D2. glass는 iOS 26 이상만

- 결정: iOS 26 이상은 `expo-glass-effect`의 native Liquid Glass
  - 대상: tab bar, sheet, SDS glass surface
  - glass와 흰 surface의 분기는 `GLASS_AVAILABLE` 하나
- 결정: iOS 26 미만, Android, iOS 26의 Reduce Transparency는 blur 없는 흰 surface
  - tab bar는 그림자 있는 흰 capsule, dark blur 없음
- 결정: glass를 흉내 내는 surface 없음
- 근거: Android Naver 지도는 `SurfaceView`에 그림, blur library가 sample 못 해 지도 위 흉내 glass는 평평한 판

### D3. NativeTabs가 주던 동작을 다시 구현, 지도는 앱 시작 때 렌더

- 결정: 다시 구현한 동작
  - scroll down에 bar가 균일하게 줄고 scroll up에 복귀
  - tab 사이 drag: lens가 손가락을 따라가고 놓을 때 그 tab 선택
  - tab bar 높이 context로 하단 inset
  - tab 재탭: 맨 위로 scroll 또는 root로 pop
  - 공지 badge
  - accessibility: tab role, 선택 상태, 위치
  - keyboard가 열리면 bar 숨김
  - tab focus analytics
  - iPad도 phone의 하단 bar
  - iOS 26 공지 검색·필터 진입, NativeTabs bottom accessory 대체
  - map sheet의 tab bar 겹침 측정
- 결정: Android back
  - 중간 높이 sheet를 접고, 다음 sheet stack을 pop
  - home이 아닌 tab의 root는 home으로, home의 root는 앱 종료
  - tab router 자체 back은 `'none'`(`TAB_BACK_BEHAVIOR`)
  - router 기본 back은 map tab cold start를 back loop에 빠뜨림
- 결정: 지도는 첫 방문이 아닌 앱 시작 때 렌더
  - line이 목록만큼 빨리 열림
  - home·공지가 앞에 있어도 지도 유지
  - 메모리 6 GB 이하 iPhone은 background에서 지도 해제
- 감수: 지도·교통 tab을 열지 않는 사용자도 지도 메모리 부담

### D4. 모든 빌드가 shared-map shell

- 결정: `decideShell`이 prerelease와 store 모든 빌드에 shared-map shell
  - native-tabs shell은 개발자 비교용 local `SHELL_OVERRIDE` 뒤에만, 강제 값 commit 금지
  - `SHELL`은 route file만 module scope에서 읽음, feature는 읽지 않음
- 결정: store 빌드에서 빼는 기능은 `PRERELEASE_GATES` 목록 하나
- 결정: 나쁜 배포의 복구는 OTA 자동 rollback이나 새 OTA
- 감수: 자동 rollback은 첫 render 전 crash만 처리
  - 지도 mount 뒤 native crash, error boundary가 잡은 오류, touch를 받지 않는 화면은 rollback 없음
- 기각: `/app/config` flag로 server가 shell 선택
  - owner가 모든 빌드에 shared map 배포를 선택 (2026-10-25)
