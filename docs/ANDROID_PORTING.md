# 갤럭시 네이티브 Android(Kotlin) 전환 가이드

현재 저장소는 GitHub Pages에서 즉시 체험 가능한 **Web/PWA 시연 앱**입니다. 이를 삼성 갤럭시 스마트폰용 실제 **APK(Kotlin + Jetpack Compose)** 앱으로 구현할 때의 아키텍처 매핑과 필수 체크리스트입니다.

---

## 1. 웹 시연본 ↔ Android 네이티브 매핑

| 기능 영역 | Web / PWA 시연 앱 | Android Kotlin (Galaxy) |
| --- | --- | --- |
| 정확한 알람 예약 | `setInterval` 스케줄러 | `AlarmManager.setAlarmClock()` + `BroadcastReceiver` + `BOOT_COMPLETED` |
| 잠금화면 위 알람 표시 | `.ringing-overlay` | `ForegroundService` + `FullScreenIntent` (`showWhenLocked`, `turnScreenOn`) |
| 알람음 / 최대 음량 강제 | `Web Audio API` 리미터 + `IndexedDB` 음악 | `AudioManager.STREAM_ALARM` 최대치 자동 반영 + `MediaPlayer(USAGE_ALARM)` + `ACTION_OPEN_DOCUMENT` |
| 진동 패턴 | `navigator.vibrate()` | `VibratorManager` + `VibrationEffect.createWaveform()` |
| 영어 음성인식 (`en-US`) | `Web Speech API` | `SpeechRecognizer` 또는 온디바이스 `Whisper.cpp` (오프라인 기상 대응) |
| 문제·시각 읽어주기 (TTS) | `speechSynthesis` | `android.speech.tts.TextToSpeech` |
| 세계시각 & 시간대 변환 | `Intl.DateTimeFormat` | `java.time.ZonedDateTime` + `ZoneId` |
| 스톱워치 정밀 측정 | `performance.now()` | `SystemClock.elapsedRealtime()` + `ForegroundService` 알림 |
| 다중 타이머 | `Date.now()` `endAt` | `AlarmManager` + `StateFlow` + 알림 진행률 표시 |
| 공휴일 자동 제외 | `js/holidays.js` | 공공데이터포털 한국천문연구원 특일 정보 API + `Room` 로컬 캐시 |
| 데이터 영구 저장 | `localStorage` | `Room` Database + `Jetpack DataStore` |
| 삭제 방지 비밀번호 | `js/security.js` (SHA-256) | `Android Keystore` + `PBKDF2/Argon2` 해시 검증 |
| UI 프레임워크 | One UI 7 CSS | `Jetpack Compose` + Material 3 (다크 테마 커스텀 토큰) |

---

## 2. 권장 Android 권한 전략 (최소 권한 원칙)

- **설치 시 위험 권한 없음**: 마이크 권한 등은 설치 시 강제하지 않고 기능 사용 시점에 요청합니다.
- **런타임/특수 권한 (기능별 안내 후 요청)**:
  - `RECORD_AUDIO`: 영어 음성 퀴즈 답변 시점에만 요청
  - `POST_NOTIFICATIONS` (Android 13+): 알람/타이머 알림 표시용
  - `USE_EXACT_ALARM` / `SCHEDULE_EXACT_ALARM`: 정시 알람 트리거용
  - `USE_FULL_SCREEN_INTENT`: 잠금화면 위 알람 화면 표시용
  - `RECEIVE_BOOT_COMPLETED`: 기기 재부팅 후 알람 자동 복원용

---

## 3. 시스템 음량 무관 최대 음량 & 스마트폰 음악 선택 (Kotlin 예시)

```kotlin
// 1) 알람 스트림 볼륨을 기기 설정과 관계없이 최대치(MAX)로 강제 적용
val audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
val prevAlarmVol = audioManager.getStreamVolume(AudioManager.STREAM_ALARM)
val maxAlarmVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_ALARM)
audioManager.setStreamVolume(AudioManager.STREAM_ALARM, maxAlarmVol, 0)

// 2) 사용자가 선택한 기기 음악 URI (ACTION_OPEN_DOCUMENT + takePersistableUriPermission) 재생
val player = MediaPlayer().apply {
    setAudioAttributes(
        AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build()
    )
    setDataSource(this@AlarmService, selectedMusicUri)
    isLooping = true
    prepare()
    start()
}
// 해제 시 audioManager.setStreamVolume(AudioManager.STREAM_ALARM, prevAlarmVol, 0) 로 복원 가능
```

---

## 4. 삭제(Uninstall) 비밀번호 보호 구현 옵션

안드로이드 보안 정책상 무권한 일반 앱은 OS 자체 앱 삭제를 막을 수 없으므로, 목적에 따라 아래 3가지 중 하나를 선택하세요.

1. **앱 내 데이터 삭제 잠금 (권한 불필요)**:
   - 알람·퀴즈·프리셋·데이터 삭제/초기화 시 앱 내부 비밀번호 게이트 적용 (현재 웹 시연본과 동일)
2. **Device Admin 방식 (`DevicePolicyManager`)**:
   - 최초 1회 사용자가 기기 관리자 권한을 허용하면 일반 앱 삭제 버튼이 비활성화됨
   - 앱 내부에서 비밀번호 통과 시 `removeActiveAdmin()`을 호출해 삭제 허용
   - *(단, 사용자가 시스템 설정 → 기기 관리자 메뉴에서 직접 해제 가능)*
3. **Device Owner / MDM (강력 차단)**:
   - 삼성 **Knox Manage** 또는 **Google Family Link** 등 기업·보호자 관리 환경에서는 비밀번호/관리자 승인 없이 앱 삭제를 OS 수준에서 완전 차단 가능

---

## 5. 권장 모듈 구조 (Kotlin)

```text
app/src/main/java/com/wakespeak/
├── ui/
│   ├── theme/          # Color, Typography, OneUI Shapes
│   ├── alarm/          # AlarmListScreen, AlarmEditorSheet, RingingMissionActivity
│   ├── worldclock/     # WorldClockScreen, CityPickerSheet, TimeConverterBar
│   ├── stopwatch/      # StopwatchScreen, LapList
│   ├── timer/          # TimerScreen, PresetGrid, TimerDoneActivity
│   ├── quiz/           # QuizLibraryScreen, StatsScreen
│   └── settings/       # ClockSettingsScreen, HolidayScreen, SecurityLockScreen
├── domain/
│   ├── speech/         # AnswerEvaluator (정규화·숫자변환·레벤슈타인)
│   └── holiday/        # HolidayChecker
├── data/
│   ├── local/          # Room DB, DataStore
│   └── remote/         # 특일 정보 API Client
└── service/
    ├── AlarmService.kt
    ├── AlarmReceiver.kt
    └── BootReceiver.kt
```
