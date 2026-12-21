# 0020. 앱 module은 기능 폴더 안 MVVM과 Repository 한 구조, lint와 아키텍처 테스트가 강제

- 문제: 같은 일을 여러 방식으로 처리, 기능 경계 없음, 옆 파일을 따라 쓴 코드가 계속 어긋남
- 결정: 모든 module이 기능 폴더 안 MVVM·Repository 구조를 따름, 어긴 코드는 lint와 테스트에서 실패

| ID | 결정 |
| --- | --- |
| D1 | hook ViewModel의 MVVM과 Repository |
| D2 | 역할 파일은 평평하게, 하위 폴더는 `components/`와 sub-feature만 |
| D3 | 기능의 공개 면은 root와 sub-feature root |
| D4 | 파일 이름은 닫힌 역할 suffix 목록 |
| D5 | `arch` lint 규칙과 allowlist 구조 테스트가 강제 |
| D6 | 서버 응답은 zod로 관대하게 parse |
| D7 | cache는 서버가 보낸 값 저장, 실패한 fetch는 실패 |
| D9 | 순수 파일은 표 테스트, I/O 파일은 경계에서 테스트 |
| D10 | 새 guardrail은 기존 위반을 기록하고 green으로 켬 |
| D11 | 화면과 공개 section마다 ViewModel 하나, 반환은 객체 |
| D12 | 상태 종류마다 집 하나 |

## 결정

### D1. hook ViewModel의 MVVM과 Repository

- 결정: 계층마다 역할 하나, 의존은 아래로만
  - View: route 파일은 params를 읽고 screen 하나 render
  - View: screen, section, component는 render만, 자기 기능 hook만 호출
  - ViewModel: `use*.ts`, query·store·action을 화면 상태와 handler로 조합 (D11)
  - Domain(선택): `.service`, React 밖 기능 진입점
  - Data: `.client`, `.repository`, `.store` (Zustand, D12)
  - Pure: `.schema`, `.rules`, `.types`, `.constants`, I/O 없음, 시계는 인자
  - Native: `platform/<resource>`, native SDK 하나 또는 기기 시계
- 결정: `.client`는 endpoint 아닌 상대 시스템 단위
  - backend domain 하나(`/bus`, `/notices`)나 외부 시스템 하나의 모든 호출과 payload 번역
  - 호출하고 parse해 앱 데이터 반환, 실패는 throw
  - repository import 금지
  - resource마다 파일이면 한 domain의 오류 처리와 transport 설정이 분산
- 결정: `.service`는 React 밖 기능 진입점
  - data source 조합 또는 순서 있는 단계 (deep link로 mini app 열기, 점수 제출)
  - 호출 하나만 넘기는 service는 만들지 않음
- 결정: `.repository`는 앱이 소유한 데이터
  - Firestore, Cloud Functions, 사용자 소유 MMKV
  - 서버 응답 사본은 repository 아닌 `cachedQueryOptions` (D7)
  - 서버 응답을 cache하는 repository는 같은 데이터의 두 번째 client
- 결정: 서버 ADR 0010과 1:1 대응
  - controller는 route + screen, service·client·repository는 같은 이름
  - 서버 `.rules`와 `.mapper`는 앱 `.rules` 하나 (D4)
  - Android 가이드의 RemoteDataSource는 `.client`, LocalDataSource는 `.repository`
  - Android의 source 조합 Repository는 `.service`, source가 하나면 그 client나 repository
- 근거: 첫 pilot에서 `service`가 세 뜻, 에이전트는 먼저 읽은 뜻을 복사
- 감수: games가 `profile.repository`를 직접 읽는 import는 suppression으로 유지
  - 읽기만 넘기는 public `profile.service`는 위 규칙이 금지
- 기각: class 기반 MVVM (MobX)
  - hook이 이미 React ViewModel, Ignite도 MobX-State-Tree 폐기
- 기각: 완전한 Clean Architecture (port, entity, interface·구현 쌍)
  - 역할마다 구현 하나, 서버도 같은 이유로 기각
- 기각: Redux 등 Flux store
  - 서버 상태는 React Query, 클라이언트 상태는 Zustand
- 기각: Feature-Sliced Design
  - layer가 한 domain을 여러 폴더로 분산
  - `app` layer가 Expo Router `src/app`과 충돌, linter는 beta
- 기각: Android처럼 remote와 local을 합치는 `.repository`
  - bus, map, search는 local source 없음, 넘기기만 하는 파일 증가
- 기각: `.client`를 `.api`로, `.repository`를 `.storage`로 개명
  - `api`는 금지 폴더 이름, `.storage`는 Firestore listener와 Functions 호출을 잘못 설명
  - 서버 대응 깨짐
- 기각: HTTP resource마다 `.client` 하나
  - endpoint가 sub-feature가 됨, 서버는 상대 시스템으로 client 정의

### D2. 역할 파일은 평평하게, 하위 폴더는 `components/`와 sub-feature만

- 결정: 폴더마다 `.client`, `.repository`, `.service`, `.store` 각 최대 하나
  - 두 번째가 필요한 flow는 자기 역할 파일을 가진 sub-feature 폴더
  - sub-feature는 한 단계 깊이 (transit의 `realtime/`, `schedule/`)
  - sub-feature는 endpoint 아닌 사용자 flow 단위
  - 같은 backend domain의 두 번째 호출은 폴더 `.client`의 두 번째 함수
- 결정: 형제 sub-feature는 서로 import 금지
  - 둘이 공유하는 코드는 부모에 둠
  - 다른 기능도 쓰면 부모 root, 아니면 부모 `components/`
  - sub-feature는 따로 지울 수 있게 유지
- 결정: 순수 역할은 주제마다 반복 가능 (`layers.rules.ts` 옆 `chips.rules.ts`)
  - 순수 파일은 크기 아닌 주제로 분리
- 결정: `components/`는 component, private hook, 주제 이름의 `.rules`·`.constants`만
  - 폴더 전체가 private
  - components만 쓰는 순수 helper를 root로 올리면 기능 data model로 보임
- 결정: 코드 종류 이름 폴더 금지
  - `hooks`, `utils`, `helpers`, `store`, `stores`, `services`, `lib`, `types`, `api`, `data`
- 결정: `features/` 밖 최상위 폴더는 `components/`, `platform/`, `bootstrap/`, `dev/`만
  - `components/`: 기능 공용 UI, prop 기반, 문구 없음
  - `bootstrap/`: 기능 아닌 앱 실행 코드 (provider, launch, OTA, tab, push 전달, deep link)
  - `dev/`: dev와 pre-release 전용 화면, 화면마다 기능 모양 폴더 하나
- 결정: 기능은 `bootstrap/` import 금지
  - FCM background handler는 자기 `bootstrap` service, `index.ts`가 `platform` wrapper로 등록
  - `index.ts`는 Android headless background task로도 실행, import graph를 작게 유지
- 결정: deep link 대기열은 그것을 비우는 기능 소유
  - 공지 link는 `notices.store`, mini app link와 SDUI action은 `web.store`, 지도 장소 link는 `map.store`
  - 각 기능 `.service`가 쓰고 비움
  - 비울 때 다른 기능이 필요하면 import 대신 load 시점 등록 (`registerMapPlaceOpener`)
  - web에서 map으로의 import는 기능 cycle
- 결정: `platform/`은 resource마다 wrapper와 순수 companion `<resource>.<pure role>.ts`
  - companion은 순수 파일, 어디서든 import 가능
  - companion의 판단은 SDK 없이 테스트
- 결정: load 시점 부작용은 자기 `platform` module, 실행할 곳에서 import (`ota-init`, `splash-init`)
  - wrapper는 첫 호출자가 load될 때 load, wrapper 안 init은 실행 시점이 불확실
- 결정: registry는 데이터만, component 금지
  - game의 page, 점수 spec, flag는 id로 찾는 순수 `registry.rules.ts`
  - game이 주는 view는 root component `GameOverlay.tsx`가 id로 대응
  - board 규칙과 analytics 타입이 registry를 읽음, 순수 파일은 `.tsx` import 불가
- 결정: domain 코드는 `@skkuverse/shared`에서 소유 기능으로 이동
  - shared에 남는 것: transport, i18n, token, 기능 공용 순수 helper, `cachedQueryOptions`, 앱 전역 상태
  - shared domain 폴더는 새 파일 거부
  - shared의 새 파일은 역할 suffix (`kst.rules.ts`)
- 근거: 기능 하나가 폴더 하나, 에이전트가 작업 하나에 한 곳만 읽음
- 기각: 기능 안 코드 종류 하위 폴더 (`api/`, `hooks/`, `stores/`, `utils/`)
  - 서버가 자기 이력으로 측정하고 기각, catch-all을 막을 검사 없음
  - 가장 많이 복사되는 Expo starter인 Obytes도 평평한 구조

### D3. 기능의 공개 면은 root와 sub-feature root

- 결정: 다른 기능과 route가 import할 수 있는 파일
  - root의 `*.tsx` (screen, 끼워 넣는 section)
  - root의 `use*.ts` (section ViewModel, data hook)
  - root의 `.service`, `.constants`
  - sub-feature root의 같은 네 종류 (games `leaderboard/`의 `HomeHallOfFame.tsx`)
  - 모든 파일의 `import type`
- 결정: 다른 기능과 route의 import 금지
  - 깊이와 무관한 `components/` 아래 전부
  - runtime의 `.client`, `.repository`, `.store`, `.schema`, `.rules`, `.types`
- 결정: root에 둔 파일은 공개 선언
  - home은 다른 기능 section의 조합, 끼워 넣는 section은 import 가능해야 함
- 결정: sub-feature는 부모 root 파일 import 가능, `.client` 포함
  - 같은 domain의 두 번째 `.client`는 호출을 둘로 나눔 (D1)
- 결정: 문은 호출자의 필요에 맞춤
  - 다른 기능이 읽는 데이터: root `use<Resource>.ts` data hook, query 결과나 store selector 반환
  - 소유 기능이 query key와 fetch 하나 유지, 두 기능의 이중 cache 없음
  - 다른 화면이 담는 section: root `<Name>.tsx`와 옆 `use<Name>.ts`
  - React 밖 action (deep link, SDUI action): `.service`
  - 정적 데이터 (번들 game id): `.constants`
  - 상수만 반환하는 hook은 문 아님
- 결정: 기능 사이 cycle과 barrel 파일 금지
- 결정: `import type`으로만 아는 기능의 `kind`는 runtime에 쓰지 않음
  - 필요한 값은 요청에 실음 (key, kind로 찾는 표 행)
  - 또는 소유 기능이 주는 view 표
  - 해석 못 하는 타입은 통과 아닌 실패
- 근거: 지도 task reducer가 transit의 `line`·`bus_stop`·`subway_station`으로 분기, 새 장소 kind마다 switch 4곳 수정
- 기각: 기능 간 import 금지, route에서 조합 (bulletproof-react)
  - home 자체가 다른 기능의 조합, 모든 section이 route 파일로 이동
- 기각: 기능마다 `index.ts` 공개 API
  - Obytes, Ignite, bulletproof-react가 Fast Refresh, tree-shaking, cycle 문제로 폐기
  - Metro는 tree-shaking 없음

### D4. 파일 이름은 닫힌 역할 suffix 목록

- 결정: React 파일은 주 export 이름 (`HomeScreen.tsx`, `useHome.ts`)
- 결정: 그 밖 파일은 kebab-case `<base>.<role>.ts`
  - role: `.service`, `.client`, `.repository`, `.store`, `.schema`, `.rules`, `.types`, `.constants`, `.test`, `.generated`
  - data·service·store 파일의 base는 폴더 이름 (`games.client.ts`)
  - 순수 파일의 base는 폴더 이름이나 주제 (`chips.rules.ts`)
- 결정: `.rules`가 모든 순수 로직 (판단, 변환, reducer)
  - bus, notices, map, games 코드에서 rule과 mapper 경계는 대부분 판단 문제
- 결정: 타입과 query options 접두어, query key 첫 원소는 기능의 domain 명사
  - 대개 폴더 이름: `GameRegistryEntry`, `gameIndexQueryOptions`, `['games', 'index']`
  - 폴더가 화면 면이면 resource의 domain 명사: `web/`의 `MiniAppIndexEntry`, `['miniapp', 'index']`
  - 화면 면은 여러 종류의 데이터를 담음
- 결정: 타입 이름
  - 서버 모양: `<Domain><Resource>…` (`HomeLayoutTile`), 판별자는 서버 field와 값 그대로
  - 화면 모양: `<Domain>Screen<Thing>` (`HomeScreenTile`), 판별자 `kind`
  - `…View`는 component 전용
  - 인자 묶음: `<Function>Inputs` (`ToHomeSectionsInputs`), React context로 읽히는 `Context` 금지
  - `.types.ts`는 `.tsx`를 타입으로도 import 금지, view가 타입에 맞춤
- 결정: 함수 동사는 반환 계약
  - `.client`: `fetch`·`post`·`send<Noun>`, 앱 데이터 또는 throw
  - `.rules`: `to<Target>`는 변환, `is`·`has`·`can`은 boolean, `decide<X>`는 닫힌 union 중 하나
  - `.schema`: `<name>Schema` (목록은 복수), `parse<X>`는 값 또는 `null`
  - 값을 반환하거나 `cachedQueryOptions`에 `parse`를 주는 client는 `parseOrThrow`
  - `.client`·`.service`: `<domain><Resource>QueryOptions`, key `[domain, resource]`
  - ViewModel: `on<Event>`, `open<Target>` handler
- 근거: 이름만으로 wire 층과 화면 층 구분, 둘 사이 값 이동은 compiler가 잡음
- 감수: 앱 `.rules`가 서버의 `.rules`와 `.mapper`를 겸함, 서버 개발자는 역할 하나를 더 읽음

### D5. `arch` lint 규칙과 allowlist 구조 테스트가 강제

- 결정: import와 순수성 규칙은 local ESLint plugin `arch`, 규칙마다 ID 하나, `error`
  - `arch/feature-door`: D3, `components/` 아래 importer에도 적용
  - `arch/banned-folder-door`: 코드 종류 이름 폴더 안 파일도 private
  - `arch/layer-imports`: D1 방향
  - `arch/data-direction`: pure < store < client·repository < service, client와 repository 상호 import 금지
  - `arch/store-access`: view는 `@skkuverse/shared`의 `use*Store` 금지, ViewModel만 (D12)
  - `arch/shared-io`: view와 순수 파일은 shared barrel의 I/O 금지
  - `arch/view-data`: view는 `@tanstack/react-query` 금지
  - `arch/pure-files`: network, storage, Firebase, native import와 인자 없는 `Date.now()`·`new Date()` 금지
  - `arch/platform-sdk`: 공용 native SDK는 `platform` wrapper만 runtime import
  - `arch/sibling-import`: D2 형제 규칙
  - `arch/zod-usage`, `arch/tolerant-schema`, `arch/schema-cast`: D6
  - `arch/file-size`: hook, view, route, service, data, platform 파일의 빈 줄 아닌 줄 예산, 주석 포함 (ADR 0025 D1)
- 결정: `arch/layer-imports` 세부
  - route, screen, component는 `.client`·`.repository`·`.store`, Firestore, Functions, MMKV, axios 접근 금지
  - route는 기능 private 파일 import 금지
  - data와 순수 파일은 runtime `.tsx` import 금지
  - analytics 같은 platform wrapper는 view에서 호출 가능
- 결정: `arch/platform-sdk` 대상
  - Analytics, Crashlytics, App Check, Messaging, hot-updater, haptics, store review, location, notifications
  - AdMob 제외, banner가 `.ts` wrapper로 못 그리는 native view
  - wrapper가 유일한 importer, throw 없음, dev build 미전송, release context 하나가 어디서나 성립
- 결정: 폴더와 이름 규칙은 `node:test` 구조 테스트
  - 파일 이름, 폴더당 역할 파일 하나, sub-feature 깊이, 금지 폴더 이름
  - 최상위 폴더, 닫힌 shared domain 폴더, 기능 cycle, type-only seam의 `kind`
  - 규칙마다 allowlist, 목록에 없는 위반과 더는 위반 아닌 항목 모두 실패
  - 같은 변경이 추가한 파일은 목록에 못 오름
- 결정: 판단 문제는 이 문서, heuristic 테스트 없음
  - join 위치, 순수 파일의 주제 분리, 이름
- 결정: `bootstrap/`, `dev/`, `platform/` 포함 모든 파일이 D3의 문을 거침
- 근거: 산문만의 규칙은 읽힐 때만 성립, 에이전트는 옆 파일을 따라 씀
- 기각: eslint-plugin-boundaries, dependency-cruiser
  - local 규칙과 테스트가 이미 하는 일에 새 의존성
- 기각: 내장 `no-restricted-imports`
  - 기존 금지와 rule ID 하나 공유, 관심사별 기록 불가
- 기각: 가장 큰 파일 크기의 `max-lines` 상한
  - review가 통과시킬 것만 막음, 크기 예산은 ADR 0025

### D6. 서버 응답은 zod로 관대하게 parse

- 결정: object는 `z.object`, 모르는 key 제거
  - 옛 OTA 번들이 몇 달 설치, 새 서버 field로 parse 실패 금지
- 결정: 목록과 enum은 shared helper (`arch/tolerant-schema`)
  - `tolerantArray`: 잘못된 항목만 버리고 log
  - `openUnionArray`: 모르는 판별자는 조용히 건너뜀, 잘못된 아는 항목은 버리고 log
  - `openEnum`: 모르는 값은 선언한 fallback
  - `text`: 빈 문자열 아님, `optionalText`: 비거나 없거나 문자열 아니면 없음
  - `parsedBy`: hand parser의 `null`은 그 field 실패, 목록에서는 그 항목만 버림
  - `opt`: 서버 `null`은 없음
  - `finiteNumber`: 숫자나 공백 아닌 숫자 문자열, `null`을 0으로 읽지 않음
  - `parseOrThrow`: 못 쓰는 응답은 zod 이유와 함께 throw, hook의 `dataOrFallback` 적용
- 결정: 잘못된 부분만 버림, 화면이 못 쓸 때만 응답 실패
  - 잘못된 section은 unknown, 잘못된 항목은 버림, 목록 자리의 값은 빈 목록
  - 실패 때 마지막 정상 사본을 유지하는 목록(실시간 버스 위치)은 응답 실패
  - 목록이 아니거나, 항목이 있는데 하나도 못 읽을 때
  - 필수 문자열은 `z.string()` 아닌 `text`, 빈 값은 그 부분을 버림
- 결정: 버린 항목은 `setDropReporter`가 설치한 reporter가 기록
  - 앱 reporter `logSchemaDrop`: dev build는 console 경고, release는 Crashlytics breadcrumb
  - 목록마다 process당 1회
  - 항목마다 non-fatal이면 서버 변경 하나가 기기마다 fetch마다 보고
- 결정: `arch/zod-usage` 금지: `z.strictObject`·`.strict()`, `z.coerce`, `z.discriminatedUnion`
  - transform 안 schema 생성도 금지, parse마다 재compile, review 몫
- 결정: domain 타입은 `.types.ts`에 손으로, schema 출력은 `satisfies`로 대조
  - transform의 `z.output`은 branch union, 타입의 문서 손실
- 결정: Firestore 문서도 repository가 `.schema`로 parse
- 결정: schema는 값을 검사, cast 금지 (`arch/schema-cast`)
  - `as`(`as const` 제외), `<T>`, non-null `!`, `any` 금지
  - `parsedBy`가 감싸는 hand parser 포함
  - `raw.label as string`이 빠진 label을 타입 있는 값으로 통과시킴
- 결정: 서버 `.wire.ts` schema 재사용 안 함
  - enum이 닫혀 옛 클라이언트가 새 값 거부
- 결정: zod classic, import하는 모든 workspace에서 한 버전 exact pin
  - React context와 앱 상태가 없어 singleton 검사 대상 아님
  - build 도구의 자체 사본은 bundle에 들어가지 않음
- 감수: zod 의존성, bundle 비용, bump마다 smoke test
  - zod가 React Native와 Metro에서 깨진 전례
- 기각: `zod/mini`
  - tree-shaking 없는 Metro에서 절감 없음
- 기각: valibot
  - 서버 zod와 다른 방언

### D7. cache는 서버가 보낸 값 저장, 실패한 fetch는 실패

- 결정: 서버 응답의 마지막 정상 사본은 shared helper `cachedQueryOptions` 하나로
  - 입력 `CachedQueryOptionsInputs<T>`: `queryKey`, `cacheKey`, `fetch`, `parse`, `staleTime`, `retiredCacheKeys`
  - `queryKey`는 `[domain, resource]` (D4)
  - MMKV `cacheKey`는 저장 형식이 바뀌면 바뀜
  - `staleTime`은 서버 `max-age` 이하
  - `retiredCacheKeys`는 첫 성공 쓰기에서 삭제
- 결정: 원본 payload를 저장하고 읽을 때 parse
  - parse한 값의 cache는 parser 입력이어야 함, transform이 깨뜨림
  - 옛 home cache가 왕복에서 link tile 전부 손실
  - 새 번들이 옛 번들이 저장한 field를 읽음
  - 응답보다 오래 남으면 안 되는 값은 `toCopy`로 뺀 서버 모양 사본 저장
- 결정: cache는 query의 seed, 실패한 fetch의 답 아님
  - cache를 `initialData`로, `initialDataUpdatedAt: 0`이라 즉시 재검증
  - `queryFn`은 성공 때 cache 쓰기, 실패 때 throw (`parse` 거부 포함)
  - 그 오류는 cache key와 parser 이유 포함
  - `parse`가 throw하면 cache read는 `null`, 이 build가 못 읽는 사본은 seed 없음
  - React Query는 이미 가진 data 유지
- 결정: 이 helper로 만든 query options는 `.client` (D12)
  - 예: `gameIndexQueryOptions`는 `games.client.ts`
- 결정: cache하면 안 되는 source는 cache 없음
  - 실시간 버스 위치, 낡은 위치는 오도
- 근거: 실패한 `queryFn`이 cache를 반환하면 실패가 새 성공으로 기록, stale time 내내 refetch 없음
- 기각: 사본을 두는 기능마다 seed, 쓰기, fallback 구현
  - 사본마다 실패를 cache로 답할 기회

### D9. 순수 파일은 표 테스트, I/O 파일은 경계에서 테스트

- 결정: 순수 파일은 table-driven 테스트
- 결정: schema는 서버가 공개한 fixture와 tolerance case로 테스트
- 결정: client, repository, service는 경계에서 테스트
  - HTTP client와 MMKV만 대체, 실제 파일 실행
- 결정: mobile workspace의 새 테스트는 vitest
  - 남은 `*.test.mts`는 `node:test`
  - strip-types runner는 상대 runtime import 파일을 못 읽음, D1 순수 파일에 필요
- 결정: 서버 fixture는 기능의 `__fixtures__/`에 commit
  - 서버가 공개한 fixture의 사본은 고정한 서버 commit과 같음, CI가 대조
  - 사본마다 출처를 적은 `_about`

### D10. 새 guardrail은 기존 위반을 기록하고 green으로 켬

- 결정: 새 검사는 tree 전체에서 green으로 켬, 기존 위반은 기록
  - lint 규칙은 bulk suppression 기록 (ADR 0016)
  - 구조 규칙은 allowlist (D5)
- 결정: 기록된 항목을 고친 변경은 같은 commit에서 그 항목 삭제
  - 더는 위반 아닌 기록 항목은 검사 실패

### D11. 화면과 공개 section마다 ViewModel 하나, 반환은 객체

- 결정: query, store, data 파일, async action을 쓰는 screen과 section은 ViewModel 보유
  - local UI 상태, analytics 기록, navigation만 하면 없음
- 결정: screen마다, 공개 section마다 ViewModel 하나
  - 다른 화면에 끼운 section은 자기 데이터를 직접 fetch (home의 Hall of Fame)
  - host ViewModel은 다른 기능의 query를 갖지 않음
- 결정: ViewModel은 다른 기능의 공개 data hook 호출 가능 (D3), fetch 반복 금지
  - 같은 resource의 두 번째 fetch는 첫째와 어긋날 수 있는 두 번째 cache entry
- 결정: ViewModel은 render용 data, handler, ref를 담은 객체 반환
  - JSX와 배열 반환 금지, field를 추가해도 호출부 불변
  - data 변환은 `t`와 `now`를 인자로 받는 `.rules` 함수
  - ViewModel은 handler와 명령형 부분 bind (`fetchNextPage`, `onPress`, scroll target)
- 결정: view가 loading이나 error로 분기하면 객체에 `status` union
  - 화면은 root 교체 대신 목록의 빈 상태 안에서 분기 (iOS 26 tab 규칙)
  - 분기하지 않는 view는 `status` 없음 (home은 `{ sections }`)
- 결정: private hook은 `components/`
  - 화면 내부 ViewModel (지도 camera), view 전용 명령형 hook (scroll landing)
  - 모든 `use*.ts`는 D5 layer 규칙상 ViewModel, 폴더는 importer만 결정
- 결정: 명령형 native helper는 종류대로 배치
  - 판단은 순수 `.rules` (`camera-move.rules.ts`, `pinch-lock.rules.ts`, `sheet-handoff.rules.ts`)
  - mount된 view의 ref 호출(지도 camera, sheet)은 ref를 가진 ViewModel이나 옆 `components/` private hook
  - 앱이 부르는 native SDK는 `platform` wrapper (`expo-location`)
- 근거: ref는 SDK singleton 아닌 mount된 view 하나 소유, 순수 판단만 기기 없이 테스트

### D12. 상태 종류마다 집 하나

- 결정: `queryOptions`는 `queryFn`에 필요한 것을 모두 가진 가장 낮은 파일
  - 서버 resource: `.client`, `cachedQueryOptions` 사본 포함
  - Firestore read: `.repository`
  - source 조합: `.service`
  - 무한 목록도 `infiniteQueryOptions`로 동일
- 결정: 상태의 집
  - 앱이 listen하는 Firestore 문서: `.store`, bootstrap이 부르는 service가 repository subscription 연결
  - 한 번 읽는 Firestore 문서: query, repository read
  - 사용자 의도인 MMKV 값: 영속 `.store`, ViewModel이나 service가 기록
  - 서버 데이터 사본: `cachedQueryOptions` (D7), `.client`
  - 서버 데이터: React Query, `.client`
- 결정: Firestore
  - repository는 read, write, unsubscribe를 반환하는 subscription 제공
  - service가 사용자 변경에 맞춰 subscription 연결과 해제, bootstrap이 호출
  - mutation은 ViewModel이 `useMutation`으로 부르는 repository write
  - 알림 intent는 dot-path `updateDoc` 하나씩, transaction 밖, repository 계약
- 결정: store는 클라이언트 상태의 data 층
  - ViewModel과 service만 읽고 씀
  - 사용자 의도와 session 상태만, 파생 값은 `.rules`, 서버 데이터는 React Query
  - 파일 하나가 store 여럿 생성 가능
  - 기능 상태는 MMKV key 이전과 함께 기능으로, 앱 전역 상태(auth, settings)는 `@skkuverse/shared`
- 결정: 시간
  - 순수 함수는 `now`를 인자로, KST는 epoch에서 도출, `Date.getHours()` 금지
  - 주기로 움직이는 label: `platform` clock의 `useNow(everyMs)`
  - 호출자가 계산한 순간에 바뀌는 label: `useClock(nextEdge)`
  - 둘 다 foreground 복귀 때 re-render
  - handler와 effect: `readNowOutsideRender()`
  - 예약 계산은 shared 순수 `clock.rules.ts`
- 근거: 종류마다 집 하나, 어느 사본이 최신인지 묻지 않음
