# 0004. OTA는 self-host하고 beta channel을 거쳐 production에 배포

- 문제: store 심사 없이 JS만 바꾸는 OTA의 server와 channel 결정 필요
- 결정: EAS Update 대신 직접 운영하는 server, build profile이 정하는 `beta`·`production` channel

## 결정

### D1. OTA는 EAS Update 대신 self-host

- 결정: OTA server를 직접 운영, EAS Update 미사용
  - 지금의 server와 서명 방식은 ADR 0010
- 근거: server와 channel 직접 통제, EAS Update 의존과 비용 없음
- 감수: server 운영 부담 (가용성, credential)

### D2. channel은 build profile이 정하고 update는 beta를 거쳐 production

- 결정: binary의 channel은 build 시 `EAS_BUILD_PROFILE`로 결정
  - beta profile은 `beta`, 그 밖은 `production`
  - `beta`: TestFlight·Play internal testing build
  - `production`: store build
  - 서버는 binary의 channel 변경 불가
- 결정: update는 `beta` 배포, beta build에서 검증, `production` 배포 순서
