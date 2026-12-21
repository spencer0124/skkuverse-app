# 0009. 게임은 native renderer가 아닌 web view 안의 page

- 문제: 게임 화면을 web view 안의 web page로 둘지 native renderer로 옮길지 선택 필요
- 결정: 게임은 web page, 앱은 web view로 실행

## 결정

### D1. 게임은 web view 안의 web page

- 결정: 게임은 web page, 앱은 web view로 실행
  - page의 출처, 권한, 점수 경로는 ADR 0021
- 근거: page 변경은 native build와 store 출시 없이 배포
- 기각: Skia로 native 이식
  - native module 추가, renderer 변경마다 native build와 store 출시
