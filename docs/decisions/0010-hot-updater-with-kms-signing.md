# 0010. OTA는 hot-updater, bundle은 Cloud KMS 키로 배포 시 서명

- 문제: expo-open-ota server는 요청마다 manifest에 서명해 서명 키를 보유
- 결정: hot-updater로 교체, 배포 시 Cloud KMS 키로 서명, binary에 공개 키 내장

| ID | 결정 |
| --- | --- |
| D1 | OTA는 hot-updater 1.0 release candidate |
| D2 | expo-updates 제거, update 대상은 앱 `version` |
| D3 | bundle은 배포 시 Cloud KMS 키로 서명 |
| D4 | binary는 내장 공개 키로 검증 |

## 결정

### D1. OTA는 hot-updater 1.0 release candidate

- 결정: client, CLI, Cloudflare Worker, D1, console 모두 hot-updater 1.0 RC
  - hot-updater package는 모두 정확한 버전 고정
  - 다음 hot-updater 세대는 새 host, 새 DB, 새 native build, 제자리 upgrade 없음
- 근거: 검증된 open source, server는 update 제공·dashboard·rollback만, 서명 없음
  - CLI가 배포 시 파일 hash마다 서명, 1.0에 Cloud KMS 서명 내장
- 감수: RC의 protocol과 DB는 1.0 전에 바뀔 수 있음
  - host 이름은 세대별
- 기각: EAS Update
  - code signing은 Production plan에서만
- 기각: 다른 self-hosted expo-updates server (expo-open-ota, Expo 참조 server)
  - 모두 server에서 서명
- 기각: CodePush server
  - archive되었거나 유지보수 없음

### D2. expo-updates 제거, update 대상은 앱 `version`

- 결정: 앱에서 expo-updates 제거
  - hot-updater는 expo-updates와 함께 실행 거부
- 결정: update는 앱 `version` 대상 (`updateStrategy: "appVersion"`)
  - `runtimeVersion`의 역할을 `version`이 대신
  - beta update는 binary의 앱 `version` 대상, native 출시마다 `version` 올림
  - production update는 maintainer가 이 저장소 밖에 둔 store 버전 목록 대상
  - OTA로 못 가는 변경(native module, SDK, plugin, 서명 키)은 native build와 `version` 올림

### D3. bundle은 배포 시 Cloud KMS 키로 서명

- 결정: 모든 bundle은 배포 시 Cloud KMS 키로 서명
  - 키는 Cloud KMS를 떠나지 않음
  - maintainer가 이 저장소 밖에서 배포
  - 이 저장소의 hot-updater 설정은 서명자 없음, `deploy` 거부
- 감수: OTA server와 이 저장소 모두 서명 secret 없음

### D4. binary는 내장 공개 키로 검증

- 결정: `@hot-updater/expo`가 KMS 공개 키를 binary에 내장
  - 그 키의 유효한 서명 없는 bundle은 설치 안 함
- 감수: 서명 키 교체는 native 출시 필요
