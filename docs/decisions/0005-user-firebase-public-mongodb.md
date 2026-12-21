# 0005. 사용자 데이터는 Firebase, 공개 데이터는 MongoDB

- 문제: 앱 데이터가 한 사람 소유의 사용자 데이터와 모두에게 같은 공개 데이터로 나뉨
- 결정: 사용자 데이터는 client가 Firebase에 직접, 공개 데이터는 backend API를 거쳐 MongoDB에서

## 결정

### D1. 사용자 데이터는 Firebase, client가 직접 읽고 씀

- 결정: 인증 상태, 알림 설정, 기기 등록은 Firebase Auth와 Firestore
  - client가 Firestore를 직접 읽고 씀 (`users/{uid}/preferences/main`, `devices/{deviceId}`)
  - 서버 logic이 필요하면 Cloud Functions trigger가 유도, 이 저장소 밖
- 근거: Firestore offline queue로 캠퍼스 wifi 음영에서도 설정 쓰기 유지
- 감수: 새 사용자 field·collection은 이 저장소 밖 rules·functions 변경 필요
  - 그 변경이 먼저 배포, 쓰는 앱 변경은 그 뒤

### D2. 공개 데이터는 MongoDB, client는 backend API로만 읽음

- 결정: 공지, 건물, 버스 시간표 같은 공개 데이터는 MongoDB
  - client는 DB에 직접 연결하지 않음
  - skkuverse-server API로만 읽음
- 근거: 서버가 crawler 출력을 client 계약으로 바꾸고 schema 변경을 흡수
- 감수: 두 저장소가 만나는 곳마다 계약 mirror
  - 공지 발송이 MongoDB 공지와 Firestore `devices`에 함께 의존

### D3. 저장소 선택 기준은 사용자별 소유와 권한

- 결정: 사용자별 소유와 권한이 필요하면 Firebase, 아니면 API 뒤 MongoDB
