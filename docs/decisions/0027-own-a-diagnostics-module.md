# 0027. 진단 module은 앱이 직접 소유

- 문제: 설치된 도구로 iOS background 종료의 원인·빈도와 main thread hang 위치를 OTA 번들별로 볼 수 없음
- 결정: system 보고를 읽지 않고 넘기는 자체 native module, parse와 전송은 JavaScript의 source 목록

## 결정

### D1. module은 앱 소유, 기존 Analytics·Crashlytics로 보고

- 결정: native module과 `platform` JavaScript로 구성된 앱 자체 module
  - 보고는 이미 쓰는 Analytics와 Crashlytics 설정으로 전송
  - 보고는 `ota_id`를 포함한 release context와 함께
- 근거: iOS MetricKit이 하루 1회 종료 횟수와 hang마다 call stack 제공, 빠진 것은 `ota_id`와 함께 내보낼 경로
- 기각: Crashlytics만
  - crash와 앱이 기록한 오류만, system 종료는 둘 다 아님
  - iOS hang 보고 없음
- 기각: App Store Connect, Xcode Organizer
  - store version별 합계, OTA 번들별 분리 없음
  - 3.6.2에 hang stack 없음
- 기각: Sentry
  - 종료 감지는 foreground만, 질문은 background
  - 두 번째 crash handler가 Crashlytics와 충돌
- 기각: `react-native-metrickit-sdk` 0.1.0
  - 지난 payload를 읽지 않음
  - Swift에서 field 선택, 새 field마다 store build
- 기각: `expo-observe` 57
  - MetricKit subscriber가 crash 보고만 유지, hang과 종료 횟수 버림

### D2. native는 보고를 읽지 않고 넘김

- 결정: Swift module은 payload마다 `{ kind, from, to, json }` 전달
  - `kind`: Apple class 이름
  - `json`: Apple 자체 직렬화
- 결정: parse, field 선택, 전송은 JavaScript
  - 새 field는 OTA, 새 종류의 system 보고는 store build
- 결정: 새 보고 종류는 새 `kind`, parser는 기존 parser 옆
- 감수: 문서가 느슨하고 iOS version마다 바뀐 Apple JSON에 의존
- 감수: system 전달과 전송 사이에 앱이 끝나면 보고 유실
  - 횟수는 기기·일 표본, 드문 유실은 결과 불변
- 기각: Swift에서 parse해 typed 객체 전송
  - 새 field나 수정마다 store build
- 기각: JavaScript 확인 전까지 payload를 파일로 보관
  - system이 아직 전달하지 않은 보고는 system이 보관
  - 파일은 전달과 전송 사이만 지킴, 크기 상한과 정리가 따로 필요

### D3. source는 목록의 항목 하나, 나머지는 runner 몫

- 결정: `DiagnosticSource`는 이름, 상한, `start`
  - `start`는 수집 시작 또는 `unavailable` 응답
- 결정: runner(`startDiagnostics`)가 모든 source에 공통인 일 담당
  - launch 뒤 시작, 오류 격리
  - 보고는 1회, 그 보고가 다루는 release로
  - GA4와 Crashlytics 한도 안
- 결정: 목록은 존재하는 source만, plugin interface와 원격 switch 없음
- 결정: `unavailable`은 정상 응답, 오류 아님
  - 같은 JavaScript가 module 이전 binary에 도달
  - Android는 native 부분 없음
