# 0026. 주석은 pstack Comment Sicko 유지 목록을 그대로 따름

- 문제: 저장소 자체 주석 태그 규칙과 검사가 pstack 규칙 위에 덧붙음
- 결정: Comment Sicko 유지 목록만 따르고 저장소 추가분과 태그 체계 없음

## 결정

### D1. 주석은 Comment Sicko 유지 목록 그대로 따름

- 결정: 다음 다섯 가지 주석만 유지, 나머지는 삭제
  - 라이선스 헤더
  - 외부 의존성·플랫폼·벤더·프로토콜이 강제한 비자명한 동작
  - `prettier-ignore`, 규칙이 잘못됐거나 지엽적이거나 스타일 전용인 lint suppression
  - 공개 API 계약을 정의하는 doc comment
  - 코드로 표현 못 하는 제약을 설명하는 issue·RFC 링크
  - 목록은 pstack이 배포한 그대로, 저장소 추가 항목 없음
  - ADR 링크는 목록에 없음
- 결정: 태그 체계 없음
  - `QUIRK`, `CONTRACT`, `EVIDENCE`, `WHY`, `SEE` 같은 접두어 요구 없음
  - 테스트 본문의 Arrange·Act·Assert 표시 없음
- 결정: 주석 모양을 정하는 저장소 검사 없음
  - 테스트, lint 규칙, hook, 문서 규칙, ADR 모두 해당
- 감수: 주석 정책이 아닌 저장소 전역 규칙은 주석에도 적용
  - `arch/file-size`는 주석 줄도 셈 (ADR 0025)
  - lint 지시문 자체를 다루는 ESLint 규칙
- 기각: 유지 목록 옆에 `QUIRK`·`CONTRACT`·`WHY` 같은 태그 유지
  - 태그 검사는 접두어만 보고 뒤의 낡은 내용도 통과
