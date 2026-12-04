# GovMap

대한민국 국가조직 및 중앙행정기관의 SVG 포스터입니다. 설치 없이 `index.html`을 브라우저에서 직접 열 수 있습니다. 처음에는 조직도 전체가 화면에 표시됩니다. 상단의 +/− 버튼이나 Mac 트랙패드 핀치 제스처로 확대·축소하고, 일반 스크롤(마우스 휠·트랙패드) 또는 드래그로 이동합니다. 전체 보기 버튼을 누르면 초기 배율로 복원됩니다. 카드 보기와 트리 보기 중 선택할 수 있으며, 왼쪽 상단의 공직 체계 사이드바 아이콘을 누르면 조직도 위에 블러 패널이 표시됩니다. 신분·직제, 일반직, 특정직, 국방 세그먼트와 하위 체계에서 직제와 계급을 구분하여 확인할 수 있으며, 기관이나 계급 항목을 선택하면 오른쪽 상세 정보가 표시됩니다. 기관 유형 범례는 화면 하단에 고정되며, 선택하면 해당 기관 유형으로 부드럽게 이동하고 강조 표시합니다. 직접 스크롤하면 선택이 해제됩니다. 기준일과 출처는 왼쪽 패널 하단에서 확인합니다.

## 화면 효과

지도 위 조작 버튼과 사이드바는 반투명 회색 배경 및 CSS 배경 블러를 사용합니다. 세그먼트 선택 표시의 이동과 드래그는 `segments.js`에서 관리합니다. 굴절 필터나 별도 배경 이미지 렌더링 없이 실행합니다.

## 데이터

2026년 12월 3일 기준을 목표로 2026년 10월 2일 시행 정부조직법과 기관별기구도를 반영했습니다. 중앙기관과 주요 위원회를 대상으로 하며, 모든 지방·부속기관 및 자문위원회를 전수 수록하는 목록은 아닙니다.

- [정부조직법](https://www.law.go.kr/법령/정부조직법)
- [정부조직 약칭과 영어 명칭에 관한 규칙](https://www.law.go.kr/LSW/flDownload.do?flSeq=170019107)
- [정부조직관리정보시스템 기관별기구도](https://www.org.go.kr/cop/bbs/getInstiChartList.do)
- [공소청 직제](https://www.law.go.kr/lsInfoP.do?lsiSeq=290251)
- [중대범죄수사청 직제](https://www.law.go.kr/lsRvsRsnListP.do?lsId=015192)

기관 데이터는 `organizations.js`, 기관별 상세 정보는 `institution-details.js`, 계급 체계는 `ranks.js`, 직제·계급별 상세 설명은 `rank-details-civil.js`와 `rank-details-uniformed.js`, 추가 공직 체계는 `extra-ranks.js`, `public-ranks.js`, `education-ranks.js`, `foreign-ranks.js`, SVG 레이아웃은 `chart.js`, 상세 사이드바는 `sidebar.js`, 계급 체계 오버레이는 `rank-sidebar.js`, 확대·축소는 `zoom.js`에서 관리합니다.

직급과 직위는 구별하며, 경찰·소방·군인 계급과 일반직 급수를 일대일로 대응하지 않습니다. 기관 및 계급장 아이콘은 식별용 벡터 도식으로 공식 휘장·제복 규격과 다릅니다.

- [경찰 계급과 역할](https://www.police.go.kr/www/agency/intro/intro0301.jsp) · [소방공무원 복제 규칙](https://www.law.go.kr/법령/소방공무원복제규칙) · [군인복제령](https://www.law.go.kr/법령/군인복제령)
- [연구·지도직 규정](https://www.law.go.kr/lsInfoP.do?efYd=20260801&lsiSeq=287533) · [전문경력관 규정](https://www.law.go.kr/법령/전문경력관규정)
- [군무원인사법](https://www.law.go.kr/법령/군무원인사법) · [외무공무원법](https://www.law.go.kr/법령/외무공무원법) · [외무공무원임용령](https://www.law.go.kr/법령/외무공무원임용령)
- [초·중등교육법](https://www.law.go.kr/lsInfoP.do?efYd=20261120&lsiSeq=286065) · [교육공무원법](https://www.law.go.kr/법령/교육공무원법) · [고등교육법](https://www.law.go.kr/법령/고등교육법)
- [국가공무원법](https://www.law.go.kr/법령/국가공무원법) · [공무원임용령](https://www.law.go.kr/법령/공무원임용령)
- [경찰공무원법](https://www.law.go.kr/법령/경찰공무원법) · [소방공무원법](https://www.law.go.kr/법령/소방공무원법) · [군인사법](https://www.law.go.kr/법령/군인사법)
- [공소청법](https://www.law.go.kr/법령/공소청법) · [선거관리위원회 사무기구에 관한 규칙](https://www.law.go.kr/법령/선거관리위원회사무기구에관한규칙)

## Raspberry Pi 배포

Unibeat-Server의 Beszel과 동일하게 Docker는 루프백에만 포트를 게시하고 Tailscale Serve가 HTTPS를 처리합니다. Beszel(8090/8443), Unibeat API(18766), 대전(18767)과 별도 포트를 사용합니다.

Pi에서 Docker Engine, Compose 플러그인 및 Tailscale 연결을 준비합니다. 8091/8445 포트가 사용 중인지 먼저 확인합니다.

```sh
tailscale serve status
ss -ltn
docker compose up -d --build
sudo tailscale serve --bg --https=8445 http://127.0.0.1:8091
```

Tailscale HTTPS 활성화 안내가 나오면 이를 따릅니다. Serve가 출력하는 `https://<pi의-tailnet-호스트명>:8445` 주소로 접속합니다. Tailscale 접근 정책에서 허용할 VPN 사용자에게 Pi의 TCP 8445 접근만 허용합니다. Funnel이나 공인 포트 포워딩은 사용하지 않습니다. 기존 8443 설정은 유지합니다.

### 업데이트

```sh
docker compose up -d --build
```

### 중지

```sh
sudo tailscale serve --bg --https=8445 off
docker compose down
```

GovMap 전용 포트만 종료하며 기존 Unibeat 서비스에는 영향을 주지 않습니다.

### 확인

- Pi에서 `curl http://127.0.0.1:8091/` 응답 확인
- 허용된 VPN 기기에서 HTTPS 접속 확인
- VPN 미연결 기기에서 접속 불가 확인
- `docker compose ps`에서 127.0.0.1에만 게시되는지 확인
