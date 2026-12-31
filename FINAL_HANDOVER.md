# V8.1 최종 보관 및 개발 인수인계 — 2026-12-31

## 현재 운영 상태
- 서비스: https://choboband.github.io/ (최종 주소, 사용자 화면에서 접속 확인).
- 저장소: https://github.com/choboband/choboband.github.io — main/root Pages. V8.1 업로드 후 홈 공개 공지 및 관리자 버튼 표시 확인.
- Firebase 프로젝트: choboband-up, Spark. Firestore noticeConfig/admin의 uid(string) 등록 및 Rules Publish 성공 메시지를 사용자 화면에서 확인. 실제 운영 규칙 전체 재검증은 하지 않음.
- 로그인 오류 auth/unauthorized-domain 발생 확인. 해결 방법: Firebase Authentication > Settings > Authorized domains > Add domain > choboband.github.io (https:// 및 / 제외). 관리자 등록에 사용한 Google 계정으로 재로그인. 도메인 추가 완료 및 실제 공지 저장 성공은 별도 확인되지 않음.
- 공지: 홈 관리자 공지 등록에서 날짜·시간·장소·연습곡·전달사항 입력 후 저장. publicNotices/next만 공개 조회 가능하도록 소스 규칙 구성. 다른 방문자는 로그인 없이 조회하도록 설계. 실제 비로그인 열람/타 계정 수정 거부 테스트는 남아 있음.
- 리듬: 모바일 Compact 배치 적용 소스 보존. BPM 슬라이더 유지, 연습 유형 폭 축소, TAP 위로 이동. 사용자가 개발 종료 의사를 표시했으나 실제 갤럭시 화면 전체 및 음향/진동 검증은 별도 기록 없음.

## 다음 ChatGPT에 전달할 작업 지침
이 ZIP을 읽으면 기존 프로젝트를 이어서 작업할 수 있다. 먼저 이 문서, DEVELOPMENT_GUIDE.md, V8_1_SETUP.md 및 실제 소스를 읽는다. 개발용 ZIP의 release/가 배포 기준이다. 사용자 요청 없이 기능을 추가하거나 배포·Firebase 설정을 변경하지 않는다. 현재 V8.1 유지, 별도 요청 전까지 개발 중단. 기존 기능, 저장 키, 인증, 규칙, 오디오/채점 엔진 유지. 친구 참여 확대는 보류. 새 작업은 변경 범위 및 추론 수준을 먼저 안내하고 기존 기능 회귀 검사 후 두 ZIP과 문서를 갱신한다.

| 추론 수준 | 권장 작업 |
|---|---|
| Instant | 문구, 색상, 여백, 단순 CSS/배치, 문서·ZIP, 명확한 설정 오류 안내 |
| Medium | 여러 파일 UI 연동, 가상 건반 음 재생, 독립 쉼표, 설정 저장, 멀티터치 검증 |
| High | Firebase 인증/권한 변경, 데이터 이전, 오디오 타이밍·채점 정확도, 복잡한 회귀 오류 |
| Extra High | 대규모 재설계, 자동 채보·실제 연주 채점 (보류) |

이는 권장 난이도이지 모델별 가능 범위의 절대 한계가 아니다. Instant만 요청받으면 범위를 확대하지 않는다.

## 보관 범위 및 검증
이번 보관 업데이트는 사용자 제공 V8.1 ZIP의 문서만 갱신한다. 실행 소스와 firestore.rules는 바이트 단위로 유지한다. 운영 서버에서 직접 내려받은 백업이나 Firebase 데이터 백업은 아니다. 기존 기록은 별도 백업 필요. GitHub 재업로드 및 Firebase 재설정은 이번 문서 갱신 때문에 필요하지 않다. 이전 문서와 충돌하면 이 문서가 우선한다.
