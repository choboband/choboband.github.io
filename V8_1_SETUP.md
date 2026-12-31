# 최종 보관 안내
최신 운영 상태와 미검증 사항은 FINAL_HANDOVER.md 우선 참조. 2026-12-31 문서 갱신, 실행 소스 변경 없음.

# V8.1 공개 공지 + 리듬 화면 압축 (2026-12-31)

## 배포 전 Firebase 최초 1회 설정
1. Firebase 콘솔에서 choboband-up 프로젝트를 선택. Authentication > Users에서 본인 Google 계정의 UID를 복사. 계정이 없다면 기존 우리 밴드에서 Google 로그인 먼저 실행. Authentication > Settings > Authorized domains에 choboband.github.io 등록 확인.
2. Firestore Database > Data에서 컬렉션 noticeConfig, 문서 ID admin, 필드 uid (string), 값은 본인 UID로 생성. 다른 사람에게 프로젝트 관리자 권한을 주지 않는다. 이 설정은 웹에서 변경할 수 없다.
3. Firestore Rules 탭의 현재 규칙을 백업. 제공한 firestore.rules는 V8 기준 기존 규칙을 그대로 보존하고 noticeConfig/admin 및 publicNotices/next 규칙만 추가했다. 실제 운영 규칙에 별도 변경이 있다면 전체 덮어쓰기 대신 새 function noticeAdmin 및 두 match 블록만 기존 databases/{database}/documents 안에 추가. 공개 전체 허용 규칙이 없어야 한다. Publish.
4. GitHub ZIP 압축 해제 후 choboband/choboband.github.io 저장소 루트에 업로드, commit. 배포 후 새로고침.
5. 홈 관리자 공지 등록 > 본인 Google 로그인 > 날짜, 시간, 장소, 연습곡, 전달사항 입력 > 공개 공지 저장. 기존 합주 기록은 자동 이전되지 않으므로 첫 공지를 직접 등록한다. 공개 문서에는 개인정보나 비공개 링크를 넣지 않는다.
6. 시크릿 창에서 로그인 없이 공지 열람, 다른 계정으로 수정 거부 확인. 기존 밴드 로그인/기록도 확인. Firebase 실제 권한 테스트 전에는 정식 완료로 간주하지 않는다.

## 변경 범위
- 홈 공지 전용 문서 publicNotices/next만 비로그인 get 허용. 목록 조회 및 삭제 불가. 관리자 UID는 콘솔에서 지정, Google 인증과 이메일 검증 필요. 기존 bands/users 데이터와 규칙 유지. 기존 로컬 기록이 홈 공지를 덮어쓰지 않도록 변경. 기존 우리 밴드 버튼 유지.
- 리듬: 35:65 설정 배치, 기존 BPM 범위/간격 유지, 중복 제목 숨김(기록용 ID 유지), 새 악보 상단 이동, 세부 설정 톱니바퀴, 시작/일시정지 통합, TAP을 결과 위로 이동. 오디오/채점 알고리즘 변경 없음. 서비스워커 캐시 버전 변경.
- 확인: JS 문법, ID 중복 검사, Chromium 360×560 화면 모의 테스트(HTML 직접 주입, 로컬 경고 숨김): TAP y361~434, 하단 메뉴 y489, 드럼 패드 표시, 설정 열기, 시작/일시정지 전환 정상. 실제 삼성 인터넷, Firebase, 음향/진동은 미검증. 짧은 화면에서는 결과 일부 스크롤 가능.
- 향후 Instant: 화면/문구/단순 오류. Medium: 설정 저장, 가상 건반, 독립 쉼표, 복합 UI. High: 인증/보안 복합 변경, 오디오/채점 정밀화, 데이터 이전. 이번 공개 규칙은 실제 권한 검증 실패 시 보류하고 Medium/High 검토.
