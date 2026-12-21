# 0003. 출시 빌드는 EAS cloud 대신 로컬 EAS Build와 Fastlane

- 문제: store 빌드 경로로 EAS cloud와 `eas build --local` + Fastlane 중 선택 필요
- 결정: `eas build --local`로 빌드하고 Fastlane으로 올림, EAS cloud 빌드 없음

| ID | 결정 |
| --- | --- |
| D1 | 출시 빌드는 EAS Build `--local`, cloud 빌드 없음 |
| D2 | 서명 credential은 로컬 관리 |
| D3 | store 업로드는 Fastlane |
| D4 | build 번호는 EAS remote version이 자동 증가 |
| D5 | build archive는 `.easignore`로 거름 |
| D6 | monorepo 로컬 빌드는 Metro workspace root를 끔 |

## 결정

### D1. 출시 빌드는 EAS Build `--local`, cloud 빌드 없음

- 결정: store 빌드는 maintainer의 macOS에서 `eas build --local`
  - EAS cloud 빌드 미사용
  - 플랫폼별 build·beta·release 진입 script는 이 저장소 밖
- 근거: cloud 빌드는 credit 비용, cache·toolchain·secret 주입 통제를 넘김
- 감수: 재현성이 빌드 기기 한 대의 상태에 의존
  - 기기 교체 시 JDK 17, `ANDROID_HOME`, 인증서 재설정

### D2. 서명 credential은 로컬 관리

- 결정: beta·production profile은 `credentialsSource: "local"`
  - iOS 배포 인증서·provisioning profile과 Android upload keystore는 로컬 보관

### D3. store 업로드는 Fastlane

- 결정: Fastlane이 TestFlight, App Store, Play internal testing, Play production에 업로드
  - release note는 locale별 파일, script와 함께 이 저장소 밖

### D4. build 번호는 EAS remote version이 자동 증가

- 결정: `appVersionSource: "remote"`, beta·production profile `autoIncrement: true`
- 근거: `--local`에서도 `autoIncrement` 동작

### D5. build archive는 `.easignore`로 거름

- 결정: 빌드 중 `.easignore`가 `.gitignore`를 대체
  - Firebase client config 포함
  - OTA 공개 키 포함
  - `.env` 계열 제외, maintainer 전용 credential 보관
- 감수: `.gitignore`와 손으로 동기화
  - 줄 하나 누락이 artifact를 조용히 깸
  - 제외 줄 누락은 credential 파일 포함

### D6. monorepo 로컬 빌드는 Metro workspace root를 끔

- 결정: beta·production env에 `EXPO_NO_METRO_WORKSPACE_ROOT=1`
  - iOS 빌드는 symlink 없는 경로의 `TMPDIR`
  - 이 flag가 끄는 autolinking module resolution은 `experiments.autolinkingModuleResolution: true`로 유지
- 근거: EAS sandbox의 중첩 `node_modules`에서 Metro server root가 monorepo root가 되어 `ARCHIVE FAILED`
- 감수: 이 실패는 완전히 hoist된 로컬 저장소에서 재현 안 됨
  - EAS sandbox 안에서 `expo export:embed`를 직접 실행해 진단
