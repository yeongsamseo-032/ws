# WakeSpeak 디자인 시스템 (Nano Banana · One UI 7)

WakeSpeak의 모든 아이콘, UI 화면 시안, UX 플로우 보드 및 알람 배경 월페이퍼는 **Nano Banana**로 생성하여 **삼성 갤럭시 One UI 7 다크 모드** 감성에 맞춘 단일 디자인 시스템으로 통일했습니다.

---

## 1. 앱 아이콘 (App Icon)

<p align="center">
  <img src="../assets/wakespeak-icon.jpg" alt="WakeSpeak App Icon" width="220" />
</p>

- **모티프**: 프로스트 글래스 트윈벨 알람 시계 실루엣 + 중앙 5-바 음성 사운드웨이브
- **배경 그라디언트**: Deep Midnight Indigo → Electric Royal Blue, 좌상단 Cyan 림 라이트, 우하단 Sunrise Coral 글로우
- **활용 위치**: Favicon, PWA 앱 아이콘(`manifest.json`), README 로고, 데스크톱 시연 패널

---

## 2. 컬러 팔레트 (Color Tokens)

| 역할 | HEX | 용도 |
| --- | --- | --- |
| Page Backdrop | `#040711` | 데스크톱 시연 배경 |
| App Base | `#070B18` | One UI 7 다크 모드 기본 배경 |
| Surface Card | `#121931` | 알람·세계시각·설정 카드 |
| Surface Elevated | `#192241` | 바텀시트·모달 배경 |
| Electric Indigo | `#5B6CFF` | 주요 강조, 그라디언트 시작점 |
| Luminous Cyan | `#38BDF8` | 활성 탭, 카운트다운, 음성인식 포인트 |
| Dawn Coral | `#FF8A5B` | 기상 알람 울림, CTA 버튼, 최장 구간 강조 |
| Verified Emerald | `#22C55E` | 정답 확인, 공휴일 제외 배지, 보안 보호 상태 |

---

## 3. UX 유저 플로우 보드

![WakeSpeak UX Flow Board](../assets/ux-flow-board.jpg)

1. **Set Alarm** — 시간·반복 요일·공휴일 제외·영어 퀴즈 난이도 설정
2. **Alarm Rings** — 오로라 링·알람음·진동·TTS로 기상 알림 시작
3. **Speak Answer** — 마이크 오브를 탭하고 영어로 퀴즈 정답 발화
4. **AI Check** — 정규화 및 유사도 판정 (오답 시 힌트 제공 및 재시도 루프)
5. **Dismissed** — 알람 해제, 축하 화면, 오늘의 영어 예문 및 연속 기상 기록 적립

---

## 4. 핵심 UI 시안 & 배경 에셋

| 알람 목록 (Alarms) | 알람 울림 · 음성 퀴즈 (Ringing) | 퀴즈 · 통계 (Stats) | 오로라 배경 (Background) |
| :---: | :---: | :---: | :---: |
| <img src="../assets/ui-alarms-screen.jpg" width="180" alt="Alarms Screen" /> | <img src="../assets/ui-ringing-screen.jpg" width="180" alt="Ringing Screen" /> | <img src="../assets/ui-stats-screen.jpg" width="180" alt="Stats Screen" /> | <img src="../assets/alarm-aurora-bg.jpg" width="180" alt="Aurora Background" /> |

---

## 5. 타이포그래피 & 레이아웃 원칙

- **폰트 스택**: `Pretendard`, `Inter`, `Noto Sans KR`, 시스템 산세리프
- **숫자 정렬**: 모든 시계·스톱워치·타이머 숫자에 `font-variant-numeric: tabular-nums` 적용 (초 단위 변경 시 흔들림 방지)
- **한국어 줄바꿈**: 헤더·안내 문구에 `word-break: keep-all` 적용
- **One UI 접근성**: 상단 헤더 여백 확보, 둥근 카드(`border-radius: 26px`), 4탭 하단 내비게이션(`알람 · 세계시각 · 스톱워치 · 타이머`) 및 `⋮` 오버플로우 메뉴 배치
- **모션 접근성**: `@media (prefers-reduced-motion: reduce)` 지원
