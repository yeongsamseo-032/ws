<div align="center">
  <img src="assets/wakespeak-icon.jpg" alt="WakeSpeak App Icon" width="128" style="border-radius: 28px;" />

  # WakeSpeak (웨이크스픽)
  **삼성 갤럭시 시계 앱의 모든 기능(알람 · 세계시각 · 스톱워치 · 타이머) + 영어 음성 퀴즈 알람 해제**

  [![Live Demo](https://img.shields.io/badge/Demo-GitHub%20Pages%20Ready-5B6CFF?style=for-the-badge)](./index.html)
  [![Design](https://img.shields.io/badge/Design-Nano%20Banana%20%7C%20One%20UI%207-38BDF8?style=for-the-badge)](#-나노바나나-아이콘--ui--ux-디자인)
  [![Target](https://img.shields.io/badge/Target-Samsung%20Galaxy%20Android-22C55E?style=for-the-badge)](#-갤럭시-네이티브-앱-전환-계획)

  <p>
    빌드 도구 없이 브라우저에서 바로 체험할 수 있는 갤럭시 One UI 7 스타일 웹·PWA 시연 앱입니다.<br />
    갤럭시 시계 앱과 동일한 <strong>4개 하단 탭(알람 · 세계시각 · 스톱워치 · 타이머)</strong>과 <code>⋮</code> 설정 메뉴 위에<br />
    <strong>영어 음성 퀴즈 알람 해제</strong>(<code>Web Speech API</code> · <code>TTS</code> · <code>Web Audio API</code>)를 결합했습니다.
  </p>
</div>

---

## ✨ 갤럭시 시계 앱 동일 기능 + WakeSpeak 특화 기능

### 1. 알람 (Alarm) + 영어 음성 퀴즈 미션
- 다음 알람까지 남은 시간 카운트다운, 정렬(`시간순` / `등록순`), 전체 켜기/끄기, 복제·편집·삭제
- 오전/오후(`AM/PM`) 선택, 반복 요일(`일~토`), 미선택 시 지정 날짜 1회 알람
- **알람음 · 내 스마트폰 음악 선택**: 기본 4종 벨소리 미리듣기, **`내 스마트폰 음악 선택`(MP3 · M4A · WAV 등, IndexedDB 로컬 영구 저장)**, **스마트폰 음량 설정과 무관한 최대 음량(100%) 자동 반영**(웹은 `DynamicsCompressor` 리미터 기반 MAX 출력 / 네이티브 APK는 `STREAM_ALARM` 최대치 강제 설정), **시간과 알람 이름 읽어주기(TTS)**
- **진동**: 켜기/끄기, 4종 패턴(`Basic call`, `Heartbeat`, `Ticktock`, `Zigzag` · 모바일 `navigator.vibrate()` 연동)
- **다시 울림(스누즈)**: 켜기/끄기, 간격(`5/10/15/30분`), 반복(`3/5회/계속`), 대기 카운트다운 배너 & 취소
- **공휴일에는 알람 끄기**: 2026–2027 대한민국 법정 공휴일·대체공휴일(노동절 5/1, 제헌절 7/17, 2026 지방선거 6/3 포함) 자동 제외, 다음 공휴일 표시, 사용자 휴일(연차/창립기념일) 추가, **오늘을 공휴일로 시뮬레이션** 테스트 토글
- **자유로운 알람 리스트 삭제**: 알람·퀴즈·프리셋·사용자 휴일 삭제 및 초기화는 권한·비밀번호 없이 바로 가능합니다.
- **WakeSpeak 영어 음성 퀴즈**: 5개 카테고리(36문항) + 커스텀 퀴즈, 난이도·문제 수(`1~3문제`), `en-US` 실시간 발음 판정, 오답 2회 자동 힌트, 3초 비상 해제, 성공 통계 및 연속 기상 기록

### 2. 세계시각 (World Clock)
- 현재 위치 기준 시각 + `GMT` 오프셋 표시
- **32개 주요 도시 검색 및 추가** (`Intl.DateTimeFormat` 기반 실제 IANA 시간대 계산)
- **시간대 변환기 슬라이더 (`-12시간 ~ +12시간`)**: 모든 도시 시각을 동시에 이동해 시차 비교
- 낮/밤 아이콘, 상대 시차(`N시간 빠름/느림`, `어제/오늘/내일`), 도시 순서 이동(▲▼) 및 삭제

### 3. 스톱워치 (Stopwatch)
- `performance.now()` + `requestAnimationFrame` 기반 정밀 측정(`00:00.00`, 1/100초)
- 60초 원형 프로그레스 아크, **시작 / 구간 기록 / 중지 / 계속 / 초기화**
- **최단 구간(초록) · 최장 구간(코랄)** 자동 강조 및 구간 기록 클립보드 복사

### 4. 타이머 (Timer)
- 시/분/초 설정 휠 + 빠른 추가 버튼(`+1분`, `+3분`, `+5분`, `+10분`, `+30분`, `+1시간`)
- **자주 쓰는 타이머 프리셋**: 기본 5종(라면, 계란 반숙, 파스타, 낮잠, 집중 25분) + 사용자 프리셋 추가·삭제
- **다중 타이머 동시 실행**, 원형 카운트다운 링 + 종료 예정 시각 표시, **`+1분 연장` / 일시정지 / 취소**
- 타이머 완료 오버레이 + 합성 알림음 반복 + 진동 + `+1분 다시` / `해제`

### 5. 시계 설정 & 퀴즈·통계 (`⋮` 더보기 메뉴)
- **24시간 형식 사용** 토글(알람·세계시각·타이머 종료 시각 실시간 반영), 무음 모드 알람, 예정된 알람 알림
- 발음 판정 민감도(`관대 66%` / `보통 78%` / `엄격 90%`), 문제 자동 읽어주기, 볼륨 점진 상승, 자동 힌트
- 발음 정확도 링 게이지, 연속 기상일, 평균 해제 시간, 주간 활동 차트, 커스텀 영어 퀴즈 추가/삭제, 최근 히스토리

### 6. 무권한 설치 & 어플 자체 삭제 비밀번호 보호 (`⋮` → 시계 설정)
- **무권한 설치 · 자유로운 알람 삭제**: 설치 시 별도 위험 권한을 요구하지 않으며, 마이크 권한은 음성인식 사용 시점에만 요청합니다. 알람 리스트 등 앱 내 항목 삭제는 비밀번호 없이 자유롭게 가능합니다.
- **어플 자체 삭제만 고정 비밀번호 보호** (솔트 적용 `SHA-256` 해시 고정 저장 · 수정/해제 불가 · 평문 미노출): **`어플 삭제`** 실행 시에만 고정 비밀번호 확인을 요구합니다.
- **Android/갤럭시 OS 보안 한계 안내**: 안드로이드 정책상 일반 무권한 앱은 OS 자체 앱 삭제(Uninstall)를 강제로 차단할 수 없습니다. 실제 갤럭시 단말에서 OS 수준 삭제까지 비밀번호로 제한하려면 **Device Admin / Knox·Family Link(MDM)** 또는 **갤럭시 보안 폴더** 연동이 필요합니다.

---

## 🎨 나노바나나 아이콘 · UI · UX 디자인

### UX 유저 플로우 보드
![WakeSpeak UX Flow Board](assets/ux-flow-board.jpg)

### 핵심 화면 시안 (One UI 7)
| 알람 목록 (Alarms) | 알람 울림 · 음성 퀴즈 (Ringing) | 퀴즈 라이브러리 · 통계 (Stats) |
| :---: | :---: | :---: |
| <img src="assets/ui-alarms-screen.jpg" width="240" alt="Alarms UI" /> | <img src="assets/ui-ringing-screen.jpg" width="240" alt="Ringing Alarm Quiz UI" /> | <img src="assets/ui-stats-screen.jpg" width="240" alt="Quiz Library and Stats UI" /> |

---

## 🚀 로컬 실행 & GitHub Pages 배포

### 로컬 실행 (Windows 무설치)
```powershell
powershell -ExecutionPolicy Bypass -File .\launch-demo.ps1
```
또는 `index.html`을 Chrome/Edge로 바로 열어도 텍스트 입력·모의 발화·세계시각·스톱워치·타이머가 모두 작동합니다. (실시간 마이크 권한은 `localhost` 또는 `https://`에서 활성화됩니다.)

### GitHub Pages 배포
1. GitHub 저장소 생성 후 이 폴더의 모든 파일을 업로드(`git push`).
2. **Settings → Pages**에서 Branch `main` / `/ (root)` 선택.
3. 발급된 `https://<아이디>.github.io/WakeSpeak/` 주소로 갤럭시 스마트폰 Chrome에서 접속 후 **홈 화면에 추가(PWA)**!

---

## 📁 프로젝트 구조

```text
WakeSpeak/
├── index.html              # 4탭 갤럭시 시계 UI + 오버플로우 메뉴 + 편집 시트 + 퀴즈/설정/울림 화면
├── styles.css              # One UI 7 다크 테마, 원형 다이얼, 슬라이더, 반응형 레이아웃
├── js/
│   ├── quizzes.js          # 5개 카테고리 36문항 영어 퀴즈 데이터 및 출제 엔진
│   ├── audio.js            # Web Audio API 리미터 기반 MAX 음량 합성·로컬 음악 재생·진동·TTS
│   ├── musicdb.js          # IndexedDB 내 스마트폰 음악 로컬 보관함
│   ├── speech.js           # Web Speech API (en-US) + 숫자/유사도 발음 판정기
│   ├── worldclock.js       # 32개 도시 IANA 시간대 계산 + 시간대 변환기
│   ├── holidays.js         # 2026–2027 대한민국 법정 공휴일·대체공휴일 + 사용자 휴일
│   ├── security.js         # 솔트 적용 SHA-256 삭제 방지 비밀번호 해시·검증
│   └── app.js              # 알람·세계시각·스톱워치·타이머·공휴일·잠금 통합 컨트롤러
├── assets/                 # 나노바나나 생성 아이콘 · UI 시안 · UX 플로우 · 배경
├── manifest.json           # PWA 매니페스트
├── sw.js                   # 오프라인 캐시 서비스 워커 (v5)
├── start-server.ps1        # 무설치 PowerShell 로컬 HTTP 서버
├── launch-demo.ps1         # 원클릭 실행 스크립트
└── README.md
```

---

## 📱 갤럭시 네이티브 앱 전환 계획

| 시연 앱 (Web / PWA) | 네이티브 갤럭시 (Android Kotlin) |
| --- | --- |
| `setInterval` 알람·스누즈·타이머 | `AlarmManager.setAlarmClock()` + `BroadcastReceiver` + `BOOT_COMPLETED` |
| 알람/타이머 완료 오버레이 | `ForegroundService` + `FullScreenIntent` (잠금화면 위 즉시 표시) |
| `Web Audio API` + `navigator.vibrate` | `MediaPlayer` (`AudioAttributes.USAGE_ALARM`) + `VibratorManager` |
| `Web Speech API` (`en-US`) | Android `SpeechRecognizer` / 온디바이스 Whisper (오프라인 대응) |
| `speechSynthesis` TTS | `android.speech.tts.TextToSpeech` |
| `Intl.DateTimeFormat` 세계시각 | `java.time.ZonedDateTime` + `ZoneId` |
| `localStorage` / `IndexedDB` | `Room` DB + `DataStore` + `MediaStore` 음악 URI |
| MAX 음량 강제 (`audio.js`) | `AudioManager.setStreamVolume(STREAM_ALARM, maxVol, 0)` + `USAGE_ALARM` |
| 공휴일 자동 제외 (`holidays.js`) | 대한민국 공공데이터포털 특일 정보 API + `Room` 캐시 |
| 삭제 방지 비밀번호 잠금 (`security.js`) | Android Keystore 해시 + 앱 내 보호 / OS 삭제 차단은 Knox·MDM(Device Owner) 또는 Device Admin 연동 |
| One UI 7 CSS | Jetpack Compose + Material 3 / One UI 스타일 컴포넌트 |

---

## 📚 관련 문서 및 라이선스

- [나노바나나 디자인 시스템](docs/DESIGN.md)
- [갤럭시 Android(Kotlin) 네이티브 전환 가이드](docs/ANDROID_PORTING.md)
- [GitHub 업로드 & Pages 배포 상세 가이드](GITHUB_UPLOAD_GUIDE.md)
- [기여 가이드 (CONTRIBUTING.md)](CONTRIBUTING.md)
- [보안 정책 (SECURITY.md)](SECURITY.md)
- [MIT 라이선스 (LICENSE)](LICENSE)
