(function () {
  'use strict';

  const STORAGE_KEY = 'wakespeak_galaxy_clock_v2';
  const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];
  const CHART_DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  const SW_CIRCUMFERENCE = 2 * Math.PI * 112; // 703.72

  const DESIGN_ASSETS = [
    {
      title: '앱 아이콘 (App Icon)',
      src: 'assets/wakespeak-icon.jpg',
      caption: '나노바나나로 생성한 WakeSpeak 정식 스퀘어 아이콘. 미드나잇 인디고·로열 블루 그라디언트 위에 프로스트 글래스 알람 벨과 음성 사운드웨이브 바를 결합했습니다.'
    },
    {
      title: '알람 목록 UI (One UI 7)',
      src: 'assets/ui-alarms-screen.jpg',
      caption: '삼성 갤럭시 One UI 7 다크 모드 기반 알람 목록 시안. 넓은 상단 가독 영역, 다음 알람 카운트다운, 퀴즈 카테고리 배지와 액션 버튼을 배치했습니다.'
    },
    {
      title: '알람 울림·음성 퀴즈 UI',
      src: 'assets/ui-ringing-screen.jpg',
      caption: '핵심 시그니처 화면인 알람 울림 화면 시안. 인디고·시안·코랄 오로라 링 중앙에 영어 퀴즈 카드, 실시간 파형 마이크 버튼, 비상 해제/스누즈 버튼을 배치했습니다.'
    },
    {
      title: '퀴즈·통계 대시보드 UI',
      src: 'assets/ui-stats-screen.jpg',
      caption: '발음 정확도 링 게이지, 연속 기상일, 평균 해제 시간, 주간 활동 막대 그래프 및 카테고리별 퀴즈 진입 카드를 한눈에 보여주는 대시보드 시안입니다.'
    },
    {
      title: 'UX 유저 플로우 보드',
      src: 'assets/ux-flow-board.jpg',
      caption: '1. 알람·퀴즈 설정 → 2. 알람 울림 → 3. 영어로 정답 발화 → 4. AI 발음 판정(오답 시 힌트·재시도 루프) → 5. 해제 완료·연속 기록 적립의 전체 UX 흐름도입니다.'
    }
  ];

  const VIBE_LABELS = {
    basic: 'Basic call',
    heartbeat: 'Heartbeat',
    ticktock: 'Ticktock',
    zigzag: 'Zigzag'
  };

  const Q = window.WakeSpeakQuizzes;
  const A = window.WakeSpeakAudio;
  const MDB = window.WakeSpeakMusicDB;
  const S = window.WakeSpeakSpeech;
  const WC = window.WakeSpeakWorldClock;
  const H = window.WakeSpeakHolidays;
  const SEC = window.WakeSpeakSecurity;

  function createDefaultState() {
    return {
      alarms: [
        {
          id: 'alarm-1',
          hour: 6,
          minute: 30,
          days: [1, 2, 3, 4, 5],
          onceDate: '',
          label: '출근 아침 기상',
          category: 'daily',
          difficulty: 'medium',
          quizCount: 1,
          soundEnabled: true,
          ringtone: 'galaxy-morning',
          volume: 100,
          forceMaxVolume: true,
          readAloud: true,
          vibrateEnabled: true,
          vibratePattern: 'basic',
          snoozeEnabled: true,
          snoozeInterval: 5,
          snoozeRepeats: 3,
          skipHolidays: true,
          enabled: true
        },
        {
          id: 'alarm-2',
          hour: 7,
          minute: 15,
          days: [0, 6],
          onceDate: '',
          label: '주말 토익 워드',
          category: 'toeic',
          difficulty: 'medium',
          quizCount: 2,
          soundEnabled: true,
          ringtone: 'sharp-pulse',
          volume: 100,
          forceMaxVolume: true,
          readAloud: false,
          vibrateEnabled: true,
          vibratePattern: 'heartbeat',
          snoozeEnabled: false,
          snoozeInterval: 5,
          snoozeRepeats: 3,
          skipHolidays: false,
          enabled: true
        },
        {
          id: 'alarm-3',
          hour: 8,
          minute: 0,
          days: [],
          onceDate: '',
          label: '영어 암산 체크',
          category: 'math',
          difficulty: 'easy',
          quizCount: 1,
          soundEnabled: true,
          ringtone: 'soft-chime',
          volume: 100,
          forceMaxVolume: true,
          readAloud: true,
          vibrateEnabled: true,
          vibratePattern: 'ticktock',
          snoozeEnabled: true,
          snoozeInterval: 10,
          snoozeRepeats: 3,
          skipHolidays: true,
          enabled: false
        }
      ],
      alarmSort: 'time', // 'time' | 'order'
      worldCities: ['tokyo', 'newyork', 'london', 'paris'],
      customHolidays: [],
      security: SEC.getFixedLock(),
      timerPresets: [
        { id: 'tp-1', name: '라면', seconds: 180 },
        { id: 'tp-2', name: '계란 반숙', seconds: 360 },
        { id: 'tp-3', name: '파스타', seconds: 540 },
        { id: 'tp-4', name: '낮잠', seconds: 1200 },
        { id: 'tp-5', name: '집중 25분', seconds: 1500 }
      ],
      customQuizzes: [],
      settings: {
        use24h: false,
        silentModeAlarm: true,
        upcomingNotification: true,
        simulateHolidayToday: false,
        sensitivity: 'normal',
        autoSpeak: true,
        forceMaxVolume: true,
        autoHintOnFail: true,
        defaultRingtone: 'galaxy-morning'
      },
      stats: {
        streak: 12,
        totalDismissed: 12,
        avgAccuracy: 94,
        avgSeconds: 18,
        weeklyCounts: [1, 2, 1, 2, 1, 2, 1],
        history: [
          { id: 'h1', date: '오늘 06:30', category: '일상 회화', answer: 'modern', score: 96, elapsedSec: 11, method: 'voice' },
          { id: 'h2', date: '어제 06:30', category: '비즈니스·토익', answer: 'postpone', score: 92, elapsedSec: 19, method: 'voice' }
        ]
      }
    };
  }

  let state = loadState();
  let editingAlarmId = null;
  let editorDraft = {
    ampm: 'AM',
    days: [1, 2, 3, 4, 5],
    skipHolidays: true,
    soundEnabled: true,
    readAloud: true,
    vibrateEnabled: true,
    snoozeEnabled: true
  };
  let deviceTracks = [];
  let musicPickerContext = 'settings'; // 'editor' | 'settings'
  let pendingUninstallAction = null;
  let converterOffsetMin = 0;
  let triggeredAlarmKeys = new Set();
  const appStartedAt = Date.now();
  let lastGlobalTickMs = 0;
  let tickWorker = null;
  let missionSeq = 0;
  let titleFlashTimer = null;
  const DEFAULT_DOC_TITLE = document.title;
  let wakeLockSentinel = null;
  let toastTimer = null;

  // Active snooze state
  let snooze = {
    active: false,
    alarm: null,
    targetAt: 0,
    remainingRepeats: 0
  };

  // Ringing mission session state
  let mission = {
    active: false,
    alarm: null,
    questions: [],
    currentIndex: 0,
    attempts: 0,
    scores: [],
    startedAt: 0,
    timerId: null,
    recognizer: null,
    isListening: false,
    hintShown: false,
    lastExample: '',
    transitioning: false,
    snoozeUsedCount: 0
  };

  let holdState = { raf: null, startAt: 0, durationMs: 3000 };

  // Stopwatch state (drift-free performance.now())
  let sw = {
    running: false,
    elapsedMs: 0,
    startPerf: 0,
    lapStartMs: 0,
    laps: [], // { index, splitMs, totalMs }
    raf: null
  };

  // Concurrent timers state
  let timers = []; // { id, name, totalSec, remainingMs, endAt, running }
  let selectedTimerId = null;
  let showTimerPickerForce = true;
  let finishedTimerId = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(num) {
    return String(Math.max(0, Number(num) || 0)).padStart(2, '0');
  }

  function formatClockTime(hour24, minute) {
    const h = Number(hour24) % 24;
    if (state.settings.use24h) {
      return { time: `${pad2(h)}:${pad2(minute)}`, ampm: '' };
    }
    const ampm = h < 12 ? 'AM' : 'PM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return { time: `${pad2(h12)}:${pad2(minute)}`, ampm };
  }

  function formatDurationLabel(totalSec) {
    const sec = Math.max(0, Math.round(totalSec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
    return `${pad2(m)}:${pad2(s)}`;
  }

  function formatStopwatch(ms) {
    const clamped = Math.max(0, Math.floor(ms));
    const cs = Math.floor((clamped % 1000) / 10);
    const totalSec = Math.floor(clamped / 1000);
    const s = totalSec % 60;
    const totalMin = Math.floor(totalSec / 60);
    const m = totalMin % 60;
    const h = Math.floor(totalMin / 60);
    if (h > 0) return `${h}:${pad2(m)}:${pad2(s)}.${pad2(cs)}`;
    return `${pad2(m)}:${pad2(s)}.${pad2(cs)}`;
  }

  function formatDays(alarm) {
    if (!alarm.days || alarm.days.length === 0) {
      return alarm.onceDate ? `${alarm.onceDate} (1회)` : '1회';
    }
    if (alarm.days.length === 7) return '매일';
    const sorted = alarm.days.slice().sort((a, b) => a - b);
    const key = sorted.join(',');
    if (key === '1,2,3,4,5') return '평일 (월–금)';
    if (key === '0,6') return '주말 (토·일)';
    return sorted.map((d) => DAY_LABELS[d]).join('·');
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('wakespeak_demo_state_v1');
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      const seenIds = new Set();
      const mergedAlarms = Array.isArray(parsed.alarms)
        ? parsed.alarms.map((a, idx) => {
            const safeSrc = a && typeof a === 'object' ? a : {};
            let baseId = safeSrc.id ? String(safeSrc.id) : `alarm-${idx}-${Date.now()}`;
            while (seenIds.has(baseId)) {
              baseId = `${baseId}-${idx}`;
            }
            seenIds.add(baseId);
            const rawHour = Number(safeSrc.hour);
            const rawMinute = Number(safeSrc.minute);
            const safeDays = Array.isArray(safeSrc.days)
              ? safeSrc.days
                  .map((d) => Number(d))
                  .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
              : [];
            return Object.assign({}, def.alarms[0], safeSrc, {
              id: baseId,
              hour: Number.isFinite(rawHour) ? ((Math.floor(rawHour) % 24) + 24) % 24 : def.alarms[0].hour,
              minute: Number.isFinite(rawMinute) ? ((Math.floor(rawMinute) % 60) + 60) % 60 : def.alarms[0].minute,
              days: safeDays,
              onceDate: typeof safeSrc.onceDate === 'string' ? safeSrc.onceDate : '',
              skipHolidays: typeof safeSrc.skipHolidays === 'boolean' ? safeSrc.skipHolidays : true,
              enabled: Boolean(safeSrc.enabled)
            });
          })
        : def.alarms;
      return {
        alarms: mergedAlarms,
        alarmSort: parsed.alarmSort === 'order' ? 'order' : 'time',
        worldCities: Array.isArray(parsed.worldCities) ? parsed.worldCities : def.worldCities,
        customHolidays: Array.isArray(parsed.customHolidays) ? parsed.customHolidays : [],
        security: SEC.getFixedLock(),
        timerPresets: Array.isArray(parsed.timerPresets) ? parsed.timerPresets : def.timerPresets,
        customQuizzes: Array.isArray(parsed.customQuizzes) ? parsed.customQuizzes : [],
        nativeTracks: Array.isArray(parsed.nativeTracks) ? parsed.nativeTracks : [],
        settings: Object.assign({}, def.settings, parsed.settings || {}),
        stats: Object.assign({}, def.stats, parsed.stats || {})
      };
    } catch (_e) {
      return createDefaultState();
    }
  }

  function isNativeAndroid() {
    return Boolean(window.WakeSpeakNative && typeof window.WakeSpeakNative.syncState === 'function');
  }

  function syncNativeAlarms() {
    if (!isNativeAndroid()) return;
    try {
      const payload = {
        alarms: state.alarms,
        customHolidays: state.customHolidays,
        settings: state.settings,
        quizzes: Q.BUILTIN_QUIZZES.concat(Array.isArray(state.customQuizzes) ? state.customQuizzes : [])
      };
      window.WakeSpeakNative.syncState(JSON.stringify(payload));
    } catch (_e) {
      // Ignore native bridge sync error
    }
  }

  function triggerNativeAlarm(alarmConfig) {
    if (!isNativeAndroid() || typeof window.WakeSpeakNative.triggerAlarmNow !== 'function') return false;
    try {
      const fallback = state.alarms.find((a) => a.enabled) || state.alarms[0] || {
        id: 'alarm-demo',
        hour: new Date().getHours(),
        minute: new Date().getMinutes(),
        days: [],
        onceDate: '',
        label: '영어 음성 퀴즈 시연',
        category: 'daily',
        difficulty: 'medium',
        quizCount: 1,
        soundEnabled: true,
        ringtone: state.settings.defaultRingtone,
        readAloud: state.settings.autoSpeak,
        vibrateEnabled: true,
        vibratePattern: 'basic',
        snoozeEnabled: true,
        snoozeInterval: 5,
        snoozeRepeats: 3,
        skipHolidays: false,
        enabled: true
      };
      syncNativeAlarms();
      window.WakeSpeakNative.triggerAlarmNow(JSON.stringify(Object.assign({}, fallback, alarmConfig || {})));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function renderNativePermissionBanner() {
    if (!isNativeAndroid() || typeof window.WakeSpeakNative.getPermissionStatus !== 'function') return;
    const host = document.getElementById('tab-alarms');
    const alarmList = document.getElementById('alarmList');
    if (!host || !alarmList) return;
    let banner = document.getElementById('nativePermBanner');
    let status = null;
    try {
      status = JSON.parse(window.WakeSpeakNative.getPermissionStatus());
    } catch (_e) {
      return;
    }
    const missing = [];
    if (!status.notifications) missing.push({ label: '알림', action: 'runtime' });
    if (!status.microphone) missing.push({ label: '마이크', action: 'runtime' });
    if (!status.exactAlarm) missing.push({ label: '정확한 알람', action: 'exact' });
    if (!status.fullScreenIntent) missing.push({ label: '잠금화면 전체표시', action: 'fullscreen' });
    if (!status.batteryExempt) missing.push({ label: '배터리 제한 없음', action: 'battery' });

    if (missing.length === 0) {
      if (banner) banner.remove();
      return;
    }

    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'nativePermBanner';
      banner.className = 'holiday-banner';
      banner.style.flexDirection = 'column';
      banner.style.alignItems = 'stretch';
      banner.style.gap = '8px';
      banner.style.background = 'rgba(255, 138, 91, 0.14)';
      banner.style.borderColor = 'rgba(255, 138, 91, 0.42)';
      host.insertBefore(banner, alarmList);
      banner.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-native-perm]');
        if (!btn || !isNativeAndroid()) return;
        const act = btn.dataset.nativePerm;
        if (act === 'runtime') window.WakeSpeakNative.requestAllPermissions();
        else if (act === 'exact') window.WakeSpeakNative.openExactAlarmSettings();
        else if (act === 'fullscreen') window.WakeSpeakNative.openFullScreenIntentSettings();
        else if (act === 'battery') window.WakeSpeakNative.openBatteryOptimizationSettings();
      });
    }

    banner.innerHTML = `
      <div style="font-size:12px; font-weight:700; color:#ffd8c7;">
        화면 꺼짐 알람 권한 설정 필요 (${missing.map((m) => escapeHtml(m.label)).join(' · ')})
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:6px;">
        ${missing.map((m) => `<button type="button" class="mini-action-btn ring-now" data-native-perm="${m.action}">${escapeHtml(m.label)} 허용</button>`).join('')}
      </div>
    `;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_e) {
      // Ignore storage errors
    }
    syncNativeAlarms();
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* ---------- Tab & Overlay Navigation ---------- */
  function switchTab(tabId) {
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabId}`);
    });
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    const scroll = document.getElementById('appScroll');
    if (scroll) scroll.scrollTop = 0;
    if (tabId === 'world') renderWorldClock();
    if (tabId === 'timer') renderTimerUI();
  }

  function openOverflowMenu() {
    document.getElementById('menuSortLabel').textContent =
      state.alarmSort === 'time' ? '알람 정렬: 시간순 (탭하여 변경)' : '알람 정렬: 등록순 (탭하여 변경)';
    const lockBadge = document.getElementById('menuLockBadge');
    if (lockBadge) {
      lockBadge.textContent = '고정 잠금';
    }
    document.getElementById('overflowMenuBackdrop').classList.add('open');
  }

  function closeOverflowMenu() {
    document.getElementById('overflowMenuBackdrop').classList.remove('open');
  }

  function openQuizPage() {
    renderQuizTab();
    document.getElementById('quizPageOverlay').classList.add('open');
  }

  function openSettingsPage() {
    renderSettings();
    document.getElementById('settingsPageOverlay').classList.add('open');
  }

  /* ---------- Tab 1: Alarms ---------- */
  function getNextAlarmDiffMs(alarm) {
    const now = new Date();
    if ((!alarm.days || alarm.days.length === 0) && alarm.onceDate) {
      const parts = alarm.onceDate.split('-').map(Number);
      if (parts.length === 3) {
        const dt = new Date(parts[0], parts[1] - 1, parts[2], alarm.hour, alarm.minute, 0, 0);
        if (dt.getTime() <= now.getTime()) return null;
        if (alarm.skipHolidays && H.getHolidayInfo(dt, state.customHolidays, state.settings.simulateHolidayToday).isHoliday) {
          return null;
        }
        return dt.getTime() - now.getTime();
      }
    }
    for (let offset = 0; offset <= 31; offset++) {
      const candidate = new Date(now);
      candidate.setDate(now.getDate() + offset);
      candidate.setHours(alarm.hour, alarm.minute, 0, 0);
      if (candidate.getTime() <= now.getTime()) continue;
      if (alarm.days && alarm.days.length > 0 && !alarm.days.includes(candidate.getDay())) continue;
      if (alarm.skipHolidays && H.getHolidayInfo(candidate, state.customHolidays, state.settings.simulateHolidayToday).isHoliday) {
        continue;
      }
      return candidate.getTime() - now.getTime();
    }
    return null;
  }

  function updateHolidayBanner() {
    const banner = document.getElementById('holidayBanner');
    const textEl = document.getElementById('holidayBannerText');
    const simBtn = document.getElementById('disableSimHolidayBtn');
    const info = H.getHolidayInfo(new Date(), state.customHolidays, state.settings.simulateHolidayToday);
    if (banner && textEl) {
      if (info.isHoliday) {
        banner.style.display = 'flex';
        textEl.textContent = info.isSimulated
          ? '🎉 시뮬레이션 공휴일 ON — 공휴일 제외 알람을 건너뜁니다'
          : `🎉 오늘은 ${info.name} — 공휴일 제외 알람을 건너뜁니다`;
        if (simBtn) simBtn.style.display = info.isSimulated ? 'inline-block' : 'none';
      } else {
        banner.style.display = 'none';
      }
    }
    const nextH = H.getNextHoliday(new Date(), state.customHolidays);
    const badge = document.getElementById('nextHolidayBadge');
    if (badge) {
      badge.textContent = state.settings.simulateHolidayToday
        ? '오늘(시뮬레이션)'
        : nextH
          ? `${nextH.name} (${nextH.dDay})`
          : '없음';
      badge.className = `status-badge ${state.settings.simulateHolidayToday ? 'ok' : 'info'}`;
    }
  }

  function updateNextAlarmCountdown() {
    const titleEl = document.getElementById('alarmHeroTitle');
    const subEl = document.getElementById('nextAlarmCountdown');
    if (!titleEl || !subEl) return;

    const enabled = state.alarms.filter((a) => a.enabled);
    if (enabled.length === 0) {
      titleEl.textContent = '알람';
      subEl.textContent = '켜져 있는 알람이 없습니다';
      updateHolidayBanner();
      return;
    }

    let minDiff = Infinity;
    let nextAlarm = null;
    for (const alarm of enabled) {
      const diff = getNextAlarmDiffMs(alarm);
      if (diff !== null && diff < minDiff) {
        minDiff = diff;
        nextAlarm = alarm;
      }
    }
    if (!Number.isFinite(minDiff) || !nextAlarm) {
      titleEl.textContent = '알람';
      subEl.textContent = '예약된 알람이 없습니다';
      updateHolidayBanner();
      return;
    }

    const totalMin = Math.ceil(minDiff / 60000);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    const parts = [];
    if (days > 0) parts.push(`${days}일`);
    if (hours > 0) parts.push(`${hours}시간`);
    parts.push(`${mins}분`);
    titleEl.textContent = `${parts.join(' ')} 후 알람`;
    const fmt = formatClockTime(nextAlarm.hour, nextAlarm.minute);
    const nextHol = H.getNextHoliday(new Date(), state.customHolidays);
    const skipHint = nextAlarm.skipHolidays && nextHol ? ' · 공휴일 제외' : '';
    subEl.innerHTML = `다음 알람: <strong>${fmt.time} ${fmt.ampm}</strong> · ${escapeHtml(nextAlarm.label || '영어 퀴즈 알람')}${skipHint}`;
    updateHolidayBanner();
  }

  function resolveToneLabel(toneId) {
    if (String(toneId || '').startsWith('custom:')) {
      const id = toneId.slice(7);
      const track = deviceTracks.find((t) => t.id === id);
      return track ? `🎵 ${track.name}` : '기본 알람음';
    }
    const found = A.RINGTONES.find((r) => r.id === toneId);
    return found ? found.label : 'Galaxy Morning';
  }

  function populateRingtoneSelect(selectedValue) {
    const sel = document.getElementById('inputRingtone');
    if (!sel) return;
    let html = '<optgroup label="기본 알람음">' +
      A.RINGTONES.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.label)}</option>`).join('') +
      '</optgroup>';
    if (deviceTracks.length > 0) {
      html += '<optgroup label="내 스마트폰 음악">' +
        deviceTracks.map((tr) => `<option value="custom:${escapeHtml(tr.id)}">🎵 ${escapeHtml(tr.name)}</option>`).join('') +
        '</optgroup>';
    }
    sel.innerHTML = html;
    if (selectedValue && Array.from(sel.options).some((o) => o.value === selectedValue)) {
      sel.value = selectedValue;
    } else {
      sel.value = 'galaxy-morning';
    }
  }

  async function refreshDeviceTracks() {
    const idbTracks = MDB ? await MDB.listTracks() : [];
    const nativeTracks = Array.isArray(state.nativeTracks) ? state.nativeTracks : [];
    deviceTracks = nativeTracks.concat(idbTracks);
    populateRingtoneSelect(document.getElementById('inputRingtone').value);
    renderDeviceMusicList();
    renderAlarms();
  }

  async function getToneBlob(toneId) {
    if (!MDB || !String(toneId || '').startsWith('custom:')) return null;
    const track = await MDB.getTrack(toneId.slice(7));
    return track && track.blob ? track.blob : null;
  }

  async function getToneBlobWithTimeout(toneId, timeoutMs) {
    if (!MDB || !String(toneId || '').startsWith('custom:')) return null;
    const ms = Math.max(300, Number(timeoutMs) || 1200);
    return Promise.race([
      getToneBlob(toneId).catch(() => null),
      new Promise((resolve) => setTimeout(() => resolve(null), ms))
    ]);
  }

  function showAlarmNotification(alarm) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const title = `WakeSpeak 알람 · ${alarm.label || '영어 퀴즈 알람'}`;
    const options = {
      body: '영어로 퀴즈 정답을 말해 알람을 해제하세요!',
      icon: 'assets/wakespeak-icon.jpg',
      requireInteraction: true,
      renotify: true,
      tag: 'wakespeak-alarm',
      vibrate: alarm.vibrateEnabled === false ? undefined : [400, 200, 400]
    };

    // Android Chrome forbids `new Notification()` and requires ServiceWorkerRegistration.showNotification()
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg && typeof reg.showNotification === 'function') {
          return reg.showNotification(title, options);
        }
        try { new Notification(title, options); } catch (_e) { /* ignore */ }
        return undefined;
      }).catch(() => {
        try { new Notification(title, options); } catch (_e) { /* ignore */ }
      });
      return;
    }

    try {
      new Notification(title, options);
    } catch (_e) {
      // Ignore notification error
    }
  }

  function requestNotificationPermissionOnGesture() {
    if (!('Notification' in window) || Notification.permission !== 'default') return;
    try {
      const res = Notification.requestPermission();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch (_e) {
      // Ignore notification permission errors
    }
  }

  function getMinuteKey(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}-${pad2(date.getHours())}-${pad2(date.getMinutes())}`;
  }

  function getTodayIsoDate(date) {
    const d = date || new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function renderDeviceMusicList() {
    const box = document.getElementById('deviceMusicList');
    if (!box) return;
    if (deviceTracks.length === 0) {
      box.innerHTML = '<div style="font-size:11.5px; color:var(--text-muted); padding:4px 2px;">아직 추가된 기기 음악이 없습니다.</div>';
      return;
    }
    box.innerHTML = deviceTracks
      .map((tr) => {
        const toneId = `custom:${tr.id}`;
        const active = state.settings.defaultRingtone === toneId;
        return `
          <div class="music-track-row ${active ? 'active' : ''}">
            <div class="music-track-meta">
              <div class="music-track-name">🎵 ${escapeHtml(tr.name)}</div>
              <div class="music-track-size">${escapeHtml(tr.sizeLabel)} · ${active ? '기본 알람음 선택됨' : '저장됨'}</div>
            </div>
            <div style="display:flex; gap:5px; flex-shrink:0;">
              <button type="button" class="mini-action-btn ring-now" data-music-use="${escapeHtml(tr.id)}">${active ? '재생' : '선택'}</button>
              <button type="button" class="mini-action-btn danger" data-music-del="${escapeHtml(tr.id)}">삭제</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderAlarms() {
    const list = document.getElementById('alarmList');
    if (!list) return;

    if (state.alarms.length === 0) {
      list.innerHTML = `
        <div class="glass-card" style="text-align:center; padding:32px 18px;">
          <div style="font-size:15px; font-weight:700; margin-bottom:6px;">등록된 알람이 없습니다</div>
          <div style="font-size:12.5px; color:var(--text-secondary);">오른쪽 상단 + 버튼으로 새 알람을 추가해 보세요.</div>
        </div>
      `;
      updateNextAlarmCountdown();
      return;
    }

    const items = state.alarmSort === 'time'
      ? state.alarms.slice().sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute))
      : state.alarms.slice();

    list.innerHTML = items
      .map((alarm) => {
        const f = formatClockTime(alarm.hour, alarm.minute);
        const cat = Q.getCategoryMeta(alarm.category);
        const diff = Q.getDifficultyMeta(alarm.difficulty);
        const badgeClass =
          alarm.category === 'daily'
            ? 'accent-cyan'
            : alarm.category === 'toeic'
              ? 'accent-coral'
              : alarm.category === 'math'
                ? 'accent-emerald'
                : 'accent-indigo';

        const soundBadge = alarm.soundEnabled
          ? `${String(alarm.ringtone || '').startsWith('custom:') ? resolveToneLabel(alarm.ringtone) : 'MAX 100%'}`
          : '무음';
        const vibeBadge = alarm.vibrateEnabled ? VIBE_LABELS[alarm.vibratePattern] || '진동' : '';
        const snoozeBadge = alarm.snoozeEnabled ? `스누즈 ${alarm.snoozeInterval || 5}분` : '스누즈 꺼짐';

        return `
          <article class="alarm-card ${alarm.enabled ? '' : 'disabled'}" data-id="${escapeHtml(alarm.id)}">
            <div class="alarm-card-top" data-action="edit" data-id="${escapeHtml(alarm.id)}">
              <div>
                <div class="alarm-time-row">
                  <span class="alarm-time">${f.time}</span>
                  ${f.ampm ? `<span class="alarm-ampm">${f.ampm}</span>` : ''}
                </div>
                <div class="alarm-meta">
                  <span>${escapeHtml(formatDays(alarm))}</span>
                  <span>·</span>
                  <span class="alarm-label-text">${escapeHtml(alarm.label || '영어 퀴즈 알람')}</span>
                </div>
              </div>
              <button type="button" class="toggle-switch ${alarm.enabled ? 'on' : ''}" data-action="toggle" data-id="${escapeHtml(alarm.id)}" aria-label="${escapeHtml(alarm.label || '알람')} 켜기/끄기"></button>
            </div>
            <div class="alarm-badges">
              <span class="pill-badge ${badgeClass}">${escapeHtml(cat.label)} · ${escapeHtml(diff.label)} ${alarm.quizCount}문제</span>
              ${alarm.skipHolidays ? '<span class="pill-badge accent-emerald">공휴일 제외</span>' : ''}
              <span class="pill-badge">${escapeHtml(snoozeBadge)}</span>
              <span class="pill-badge">${escapeHtml(soundBadge)}${vibeBadge ? ` · ${escapeHtml(vibeBadge)}` : ''}</span>
            </div>
            <div class="alarm-card-actions">
              <button type="button" class="mini-action-btn ring-now" data-action="ring" data-id="${escapeHtml(alarm.id)}">▶ 지금 울려보기</button>
              <div style="display:flex; gap:4px;">
                <button type="button" class="mini-action-btn" data-action="duplicate" data-id="${escapeHtml(alarm.id)}">복제</button>
                <button type="button" class="mini-action-btn" data-action="edit" data-id="${escapeHtml(alarm.id)}">편집</button>
                <button type="button" class="mini-action-btn danger" data-action="delete" data-id="${escapeHtml(alarm.id)}">삭제</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    updateNextAlarmCountdown();
  }

  function resolveEditorHour24() {
    const raw = document.getElementById('inputHour').value.trim();
    if (raw === '') return editorDraft.ampm === 'PM' ? 12 : 0;
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return editorDraft.ampm === 'PM' ? 12 : 0;
    if (parsed === 0) return 0;
    if (parsed >= 13 && parsed <= 23) return parsed;
    const h12 = Math.max(1, Math.min(12, parsed));
    return editorDraft.ampm === 'PM' ? (h12 === 12 ? 12 : h12 + 12) : (h12 === 12 ? 0 : h12);
  }

  function updateEditorPreview() {
    const el = document.getElementById('editorNextPreview');
    if (!el) return;
    const hour24 = resolveEditorHour24();
    const minute = Math.max(0, Math.min(59, parseInt(document.getElementById('inputMinute').value, 10) || 0));
    const draftAlarm = {
      hour: hour24,
      minute,
      days: editorDraft.days.slice(),
      onceDate: editorDraft.days.length === 0 ? document.getElementById('inputOnceDate').value : '',
      skipHolidays: editorDraft.skipHolidays
    };
    const diffMs = getNextAlarmDiffMs(draftAlarm);
    const fmt = formatClockTime(hour24, minute);
    const timeLabel = fmt.ampm ? `${fmt.ampm === 'AM' ? '오전' : '오후'} ${fmt.time}` : fmt.time;

    if (diffMs === null) {
      el.textContent = '⚠️ 선택한 날짜·조건으로는 울릴 시각이 없습니다 (날짜를 확인하세요)';
      el.className = 'editor-next-preview warn';
      return;
    }

    const targetDate = new Date(Date.now() + diffMs);
    const now = new Date();
    const isToday =
      targetDate.getFullYear() === now.getFullYear() &&
      targetDate.getMonth() === now.getMonth() &&
      targetDate.getDate() === now.getDate();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const isTomorrow =
      targetDate.getFullYear() === tomorrow.getFullYear() &&
      targetDate.getMonth() === tomorrow.getMonth() &&
      targetDate.getDate() === tomorrow.getDate();

    const dayPrefix = isToday
      ? '오늘'
      : isTomorrow
        ? '내일'
        : `${targetDate.getMonth() + 1}월 ${targetDate.getDate()}일 (${DAY_LABELS[targetDate.getDay()]})`;

    const totalSec = Math.max(1, Math.round(diffMs / 1000));
    const totalMin = Math.floor(totalSec / 60);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    let rel = '';
    if (totalSec < 60) rel = `${totalSec}초 후`;
    else {
      const p = [];
      if (days > 0) p.push(`${days}일`);
      if (hours > 0) p.push(`${hours}시간`);
      if (mins > 0 || p.length === 0) p.push(`${mins}분`);
      rel = `${p.join(' ')} 후`;
    }

    const todayHol = H.getHolidayInfo(now, state.customHolidays, state.settings.simulateHolidayToday);
    const sameMinuteToday = hour24 === now.getHours() && minute === now.getMinutes() && !isToday;
    if (sameMinuteToday) {
      el.textContent = `⚠️ 이미 지난 시각 → ${dayPrefix} ${timeLabel} (${rel}, 지금 테스트하려면 +1분)`;
      el.className = 'editor-next-preview warn';
    } else if (draftAlarm.skipHolidays && todayHol.isHoliday && !isToday) {
      el.textContent = `⚠️ 오늘(${todayHol.name})은 건너뜀 → ${dayPrefix} ${timeLabel} (${rel})`;
      el.className = 'editor-next-preview warn';
    } else {
      el.textContent = `⏰ ${dayPrefix} ${timeLabel}에 울립니다 (${rel})`;
      el.className = 'editor-next-preview';
    }
  }

  function renderEditorState() {
    document.querySelectorAll('.ampm-pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.ampm === editorDraft.ampm);
    });
    document.getElementById('dayChips').innerHTML = DAY_LABELS.map((label, idx) => {
      const active = editorDraft.days.includes(idx);
      return `<button type="button" class="day-chip ${active ? 'active' : ''}" data-day="${idx}">${label}</button>`;
    }).join('');
    document.getElementById('onceDateRow').style.display = editorDraft.days.length === 0 ? 'block' : 'none';
    document.getElementById('edSkipHolidaysToggle').classList.toggle('on', editorDraft.skipHolidays);
    const nextHol = H.getNextHoliday(new Date(), state.customHolidays);
    const edHolText = document.getElementById('edHolidayNextText');
    if (edHolText) {
      edHolText.textContent = nextHol
        ? `다음 공휴일: ${nextHol.displayDate} · ${nextHol.name}`
        : '대한민국 법정 공휴일·대체공휴일 자동 제외';
    }

    document.getElementById('edSoundToggle').classList.toggle('on', editorDraft.soundEnabled);
    document.getElementById('edSoundOptions').style.display = editorDraft.soundEnabled ? 'block' : 'none';
    document.getElementById('edReadAloudToggle').classList.toggle('on', editorDraft.readAloud);
    document.getElementById('edVibeToggle').classList.toggle('on', editorDraft.vibrateEnabled);
    document.getElementById('edVibeOptions').style.display = editorDraft.vibrateEnabled ? 'block' : 'none';
    document.getElementById('edSnoozeToggle').classList.toggle('on', editorDraft.snoozeEnabled);
    document.getElementById('edSnoozeOptions').style.display = editorDraft.snoozeEnabled ? 'grid' : 'none';
    updateEditorPreview();
  }

  function openAlarmSheet(alarm) {
    editingAlarmId = alarm ? alarm.id : null;
    // Default new alarm to current local time + 2 minutes (preserving AM/PM) so testing never accidentally picks 06:30 AM!
    const defaultDate = new Date(Date.now() + 2 * 60000);
    const h24 = alarm ? alarm.hour : defaultDate.getHours();
    const min = alarm ? alarm.minute : defaultDate.getMinutes();
    const isPm = h24 >= 12;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

    editorDraft = {
      ampm: isPm ? 'PM' : 'AM',
      days: alarm && Array.isArray(alarm.days) ? alarm.days.slice() : [],
      skipHolidays: alarm ? alarm.skipHolidays !== false : true,
      soundEnabled: alarm ? alarm.soundEnabled !== false : true,
      readAloud: alarm ? alarm.readAloud !== false : state.settings.autoSpeak,
      vibrateEnabled: alarm ? alarm.vibrateEnabled !== false : true,
      snoozeEnabled: alarm ? Boolean(alarm.snoozeEnabled) : true
    };

    document.getElementById('sheetTitle').textContent = alarm ? '알람 편집' : '알람 추가';
    document.getElementById('inputHour').value = pad2(h12);
    document.getElementById('inputMinute').value = pad2(min);
    document.getElementById('inputOnceDate').value = alarm && alarm.onceDate ? alarm.onceDate : '';
    document.getElementById('inputLabel').value = alarm ? alarm.label : '';
    document.getElementById('inputCategory').value = alarm ? alarm.category : 'daily';
    document.getElementById('inputDifficulty').value = alarm ? alarm.difficulty : 'medium';
    document.getElementById('inputQuizCount').value = String(alarm ? alarm.quizCount : 1);
    populateRingtoneSelect(alarm ? alarm.ringtone : state.settings.defaultRingtone);
    document.getElementById('inputVibePattern').value = alarm && alarm.vibratePattern ? alarm.vibratePattern : 'basic';
    document.getElementById('inputSnoozeInterval').value = String(alarm && alarm.snoozeInterval ? alarm.snoozeInterval : 5);
    document.getElementById('inputSnoozeRepeats').value = String(alarm && alarm.snoozeRepeats ? alarm.snoozeRepeats : 3);

    renderEditorState();
    document.getElementById('alarmSheetBackdrop').classList.add('open');
  }

  function closeAlarmSheet() {
    document.getElementById('alarmSheetBackdrop').classList.remove('open');
    editingAlarmId = null;
  }

  /* ---------- Tab 2: World Clock ---------- */
  function renderWorldClock() {
    const baseDate = new Date(Date.now() + converterOffsetMin * 60000);
    const localFmt = formatClockTime(baseDate.getHours(), baseDate.getMinutes());
    const localGmt = WC.formatGmtOffset(-baseDate.getTimezoneOffset());

    document.getElementById('localHeroTime').textContent = localFmt.ampm
      ? `${localFmt.time} ${localFmt.ampm}`
      : localFmt.time;
    document.getElementById('localHeroMeta').textContent =
      converterOffsetMin === 0
        ? `현재 위치 기준 · ${baseDate.getMonth() + 1}월 ${baseDate.getDate()}일 (${DAY_LABELS[baseDate.getDay()]}) · ${localGmt}`
        : `변환된 기준 시각 · ${baseDate.getMonth() + 1}월 ${baseDate.getDate()}일 (${DAY_LABELS[baseDate.getDay()]})`;

    const offsetLabel = document.getElementById('converterOffsetLabel');
    const resetBtn = document.getElementById('resetConverterBtn');
    if (converterOffsetMin === 0) {
      offsetLabel.textContent = '현재 시각';
      resetBtn.style.display = 'none';
    } else {
      const sign = converterOffsetMin > 0 ? '+' : '-';
      const absM = Math.abs(converterOffsetMin);
      const h = Math.floor(absM / 60);
      const m = absM % 60;
      offsetLabel.textContent = `${sign}${h}시간${m ? ` ${m}분` : ''}`;
      resetBtn.style.display = 'inline-block';
    }

    const listEl = document.getElementById('worldCityList');
    if (!state.worldCities.length) {
      listEl.innerHTML = `
        <div class="glass-card" style="text-align:center; padding:28px 18px;">
          <div style="font-size:14px; font-weight:700; margin-bottom:6px;">추가된 도시가 없습니다</div>
          <div style="font-size:12px; color:var(--text-secondary);">오른쪽 상단 + 버튼으로 세계 도시를 추가하세요.</div>
        </div>
      `;
      return;
    }

    listEl.innerHTML = state.worldCities
      .map((cityId, idx) => {
        const city = WC.getCityById(cityId);
        if (!city) return '';
        const snap = WC.getCitySnapshot(city, baseDate, state.settings.use24h);
        return `
          <article class="city-card">
            <div class="city-info">
              <div class="city-title-row">
                <span class="city-name">${escapeHtml(city.nameKo)}</span>
                <span class="city-daynight" title="${snap.isDaytime ? '낮' : '밤'}">${snap.isDaytime ? '☀️' : '🌙'}</span>
              </div>
              <div class="city-sub">
                ${escapeHtml(city.nameEn)} · ${escapeHtml(city.country)} (${escapeHtml(snap.gmtLabel)})<br/>
                ${escapeHtml(snap.dateLabel)} · ${escapeHtml(snap.diffLabel)}
              </div>
            </div>
            <div class="city-right">
              <div class="city-time-row">
                <span class="city-time">${snap.timeText}</span>
                ${snap.ampm ? `<span class="city-ampm">${snap.ampm}</span>` : ''}
              </div>
              <div class="city-actions">
                ${idx > 0 ? `<button type="button" class="city-mini-btn" data-city-move="up" data-city-idx="${idx}" aria-label="위로 이동">▲</button>` : ''}
                ${idx < state.worldCities.length - 1 ? `<button type="button" class="city-mini-btn" data-city-move="down" data-city-idx="${idx}" aria-label="아래로 이동">▼</button>` : ''}
                <button type="button" class="city-mini-btn danger" data-city-del="${escapeHtml(cityId)}" aria-label="도시 삭제">✕</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderCityPicker(query) {
    const matches = WC.searchCities(query);
    const listEl = document.getElementById('cityPickerList');
    if (!matches.length) {
      listEl.innerHTML = '<div style="text-align:center; padding:20px; font-size:12.5px; color:var(--text-secondary);">일치하는 도시가 없습니다.</div>';
      return;
    }
    const now = new Date();
    listEl.innerHTML = matches
      .map((city) => {
        const added = state.worldCities.includes(city.id);
        const snap = WC.getCitySnapshot(city, now, state.settings.use24h);
        return `
          <button type="button" class="city-pick-row" data-pick-city="${city.id}" ${added ? 'disabled' : ''}>
            <div>
              <div style="font-size:13.5px; font-weight:700;">${escapeHtml(city.nameKo)} <span style="font-weight:500; color:var(--text-secondary); font-size:12px;">${escapeHtml(city.nameEn)}</span></div>
              <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(city.country)} · ${escapeHtml(snap.gmtLabel)}</div>
            </div>
            <div style="text-align:right; font-size:12.5px; font-weight:700; color:${added ? 'var(--text-muted)' : 'var(--accent-cyan)'};">
              ${added ? '추가됨' : `${snap.timeText} ${snap.ampm}`}
            </div>
          </button>
        `;
      })
      .join('');
  }

  /* ---------- Tab 3: Stopwatch ---------- */
  function renderStopwatchButtons() {
    const box = document.getElementById('swControls');
    const copyBtn = document.getElementById('swCopyLapsBtn');
    const sub = document.getElementById('swStatusSubtitle');

    if (sw.running) {
      sub.textContent = '측정 중 · 구간 버튼으로 랩을 기록하세요';
      box.innerHTML = `
        <button type="button" class="clock-pill-btn secondary" id="swLapBtn">구간 기록</button>
        <button type="button" class="clock-pill-btn danger" id="swStopBtn">중지</button>
      `;
    } else if (sw.elapsedMs > 0) {
      sub.textContent = '일시정지됨';
      box.innerHTML = `
        <button type="button" class="clock-pill-btn secondary" id="swResetBtn">초기화</button>
        <button type="button" class="clock-pill-btn primary" id="swResumeBtn">계속</button>
      `;
    } else {
      sub.textContent = '시작 버튼을 눌러 측정을 시작하세요';
      box.innerHTML = `<button type="button" class="clock-pill-btn primary" id="swStartBtn">시작</button>`;
    }

    copyBtn.style.display = sw.laps.length > 0 ? 'inline-flex' : 'none';
  }

  function renderStopwatchLaps() {
    const card = document.getElementById('lapTableCard');
    const list = document.getElementById('swLapList');
    if (sw.laps.length === 0) {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'block';

    let fastest = Infinity;
    let slowest = -1;
    if (sw.laps.length >= 2) {
      sw.laps.forEach((lap) => {
        if (lap.splitMs < fastest) fastest = lap.splitMs;
        if (lap.splitMs > slowest) slowest = lap.splitMs;
      });
    }

    list.innerHTML = sw.laps
      .map((lap) => {
        let cls = '';
        if (sw.laps.length >= 2 && lap.splitMs === fastest) cls = 'fastest';
        else if (sw.laps.length >= 2 && lap.splitMs === slowest) cls = 'slowest';
        return `
          <div class="lap-row ${cls}">
            <span>${pad2(lap.index)}</span>
            <span>${formatStopwatch(lap.splitMs)}</span>
            <span>${formatStopwatch(lap.totalMs)}</span>
          </div>
        `;
      })
      .join('');
  }

  function updateStopwatchFrame() {
    const total = sw.running ? sw.elapsedMs + (performance.now() - sw.startPerf) : sw.elapsedMs;
    const lapNow = Math.max(0, total - sw.lapStartMs);

    document.getElementById('swMainTime').textContent = formatStopwatch(total);
    document.getElementById('swCurrentLapTime').textContent =
      sw.laps.length > 0 || sw.running ? `구간 ${formatStopwatch(lapNow)}` : '구간 00:00.00';

    const secFrac = (total % 60000) / 60000;
    const circle = document.getElementById('swProgressCircle');
    if (circle) {
      circle.setAttribute('stroke-dashoffset', (SW_CIRCUMFERENCE * (1 - secFrac)).toFixed(2));
    }

    if (sw.running) {
      sw.raf = requestAnimationFrame(updateStopwatchFrame);
    }
  }

  function swStart() {
    sw.running = true;
    sw.startPerf = performance.now();
    renderStopwatchButtons();
    updateStopwatchFrame();
  }

  function swStop() {
    if (!sw.running) return;
    sw.elapsedMs += performance.now() - sw.startPerf;
    sw.running = false;
    if (sw.raf) cancelAnimationFrame(sw.raf);
    renderStopwatchButtons();
    updateStopwatchFrame();
  }

  function swLap() {
    if (!sw.running) return;
    const total = sw.elapsedMs + (performance.now() - sw.startPerf);
    const split = Math.max(0, total - sw.lapStartMs);
    sw.lapStartMs = total;
    sw.laps.unshift({ index: sw.laps.length + 1, splitMs: split, totalMs: total });
    renderStopwatchButtons();
    renderStopwatchLaps();
  }

  function swReset() {
    sw.running = false;
    if (sw.raf) cancelAnimationFrame(sw.raf);
    sw.elapsedMs = 0;
    sw.lapStartMs = 0;
    sw.laps = [];
    renderStopwatchButtons();
    renderStopwatchLaps();
    updateStopwatchFrame();
  }

  /* ---------- Tab 4: Timer ---------- */
  function readPickerSeconds() {
    const h = Math.max(0, Math.min(23, parseInt(document.getElementById('timerInputH').value, 10) || 0));
    const m = Math.max(0, Math.min(59, parseInt(document.getElementById('timerInputM').value, 10) || 0));
    const s = Math.max(0, Math.min(59, parseInt(document.getElementById('timerInputS').value, 10) || 0));
    return h * 3600 + m * 60 + s;
  }

  function writePickerSeconds(totalSec) {
    const clamped = Math.max(0, Math.min(23 * 3600 + 59 * 60 + 59, totalSec));
    document.getElementById('timerInputH').value = pad2(Math.floor(clamped / 3600));
    document.getElementById('timerInputM').value = pad2(Math.floor((clamped % 3600) / 60));
    document.getElementById('timerInputS').value = pad2(clamped % 60);
  }

  function startNewTimer(seconds, name) {
    const sec = Math.max(1, Math.round(seconds));
    A.ensureContext();
    const t = {
      id: `tm-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      name: String(name || '').trim() || `${formatDurationLabel(sec)} 타이머`,
      totalSec: sec,
      remainingMs: sec * 1000,
      endAt: Date.now() + sec * 1000,
      running: true
    };
    timers.unshift(t);
    selectedTimerId = t.id;
    showTimerPickerForce = false;
    renderTimerUI();
    showToast(`"${t.name}" 타이머를 시작했습니다.`);
  }

  function getSelectedTimer() {
    return timers.find((t) => t.id === selectedTimerId) || timers[0] || null;
  }

  function renderTimerPresets() {
    document.getElementById('presetCountLabel').textContent = `${state.timerPresets.length}개`;
    document.getElementById('timerPresetGrid').innerHTML = state.timerPresets
      .map(
        (p) => `
        <div class="preset-card" data-start-preset="${escapeHtml(p.id)}" role="button" tabindex="0">
          <button type="button" class="preset-del-btn" data-del-preset="${escapeHtml(p.id)}" aria-label="프리셋 삭제">✕</button>
          <div class="preset-name">${escapeHtml(p.name)}</div>
          <div class="preset-duration">${formatDurationLabel(p.seconds)}</div>
        </div>
      `
      )
      .join('');
  }

  function renderTimerUI() {
    renderTimerPresets();
    const pickerView = document.getElementById('timerPickerView');
    const activeView = document.getElementById('timerActiveView');
    const active = getSelectedTimer();

    if (!active || showTimerPickerForce) {
      pickerView.style.display = 'block';
      activeView.style.display = timers.length > 0 ? 'block' : 'none';
      document.getElementById('timerSubtitle').textContent =
        timers.length > 0 ? `실행 중인 타이머 ${timers.length}개` : '시간을 설정하거나 프리셋을 선택하세요';
    } else {
      pickerView.style.display = 'none';
      activeView.style.display = 'block';
      document.getElementById('timerSubtitle').textContent =
        timers.length > 1 ? `총 ${timers.length}개 타이머 실행 중` : active.running ? '카운트다운 중' : '일시정지됨';
    }

    if (active) {
      const remMs = active.running ? Math.max(0, active.endAt - Date.now()) : active.remainingMs;
      const remSec = Math.ceil(remMs / 1000);
      document.getElementById('activeTimerName').textContent = active.name;
      document.getElementById('activeTimerRemaining').textContent = formatDurationLabel(remSec);

      const endDate = new Date(active.running ? active.endAt : Date.now() + remMs);
      const fmt = formatClockTime(endDate.getHours(), endDate.getMinutes());
      document.getElementById('activeTimerEndTime').textContent = active.running
        ? `🔔 ${fmt.time}${fmt.ampm ? ` ${fmt.ampm}` : ''} 종료 예정`
        : '⏸ 일시정지됨';

      const ratio = active.totalSec > 0 ? Math.max(0, Math.min(1, remMs / (active.totalSec * 1000))) : 0;
      document
        .getElementById('timerProgressCircle')
        .setAttribute('stroke-dashoffset', (SW_CIRCUMFERENCE * (1 - ratio)).toFixed(2));

      const pauseBtn = document.getElementById('timerPauseResumeBtn');
      pauseBtn.textContent = active.running ? '일시정지' : '계속';
      pauseBtn.className = `clock-pill-btn ${active.running ? 'danger' : 'primary'}`;
    }

    const listEl = document.getElementById('activeTimerList');
    if (timers.length <= 1 && !showTimerPickerForce) {
      listEl.innerHTML = '';
    } else {
      listEl.innerHTML = timers
        .map((t) => {
          const rMs = t.running ? Math.max(0, t.endAt - Date.now()) : t.remainingMs;
          const isSel = active && t.id === active.id;
          return `
            <div class="mini-timer-card ${isSel ? 'selected' : ''}" data-select-timer="${escapeHtml(t.id)}">
              <div>
                <div style="font-size:12.5px; font-weight:700;">${escapeHtml(t.name)}</div>
                <div style="font-size:11px; color:var(--text-secondary);">${t.running ? '실행 중' : '일시정지'}</div>
              </div>
              <div style="font-size:17px; font-weight:800; font-variant-numeric:tabular-nums; color:var(--accent-cyan);">
                ${formatDurationLabel(Math.ceil(rMs / 1000))}
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  function tickTimers() {
    if (timers.length === 0) return;
    const now = Date.now();
    let triggered = null;

    for (const t of timers) {
      if (t.running && t.endAt <= now) {
        t.running = false;
        t.remainingMs = 0;
        triggered = t;
      }
    }

    if (triggered && !finishedTimerId) {
      finishedTimerId = triggered.id;
      document.getElementById('timerDoneName').textContent = triggered.name;
      document.getElementById('timerDoneClock').textContent = formatDurationLabel(triggered.totalSec);
      document.getElementById('timerDoneOverlay').classList.add('open');
      A.startTimerRing(state.settings.defaultRingtone);
    }

    if (document.getElementById('tab-timer').classList.contains('active')) {
      renderTimerUI();
    }
  }

  /* ---------- Quiz & Stats Overlay ---------- */
  function renderQuizTab() {
    const acc = Math.max(0, Math.min(100, Math.round(state.stats.avgAccuracy || 0)));
    const circumference = 2 * Math.PI * 48;
    const circle = document.getElementById('accuracyRingCircle');
    if (circle) {
      circle.setAttribute('stroke-dasharray', circumference.toFixed(2));
      circle.setAttribute('stroke-dashoffset', (circumference * (1 - acc / 100)).toFixed(2));
    }

    document.getElementById('statAccuracy').textContent = `${acc}%`;
    document.getElementById('statStreak').textContent = `${state.stats.streak}일`;
    document.getElementById('statAvgTime').textContent = `${state.stats.avgSeconds}초`;

    const weekly = Array.isArray(state.stats.weeklyCounts) && state.stats.weeklyCounts.length === 7
      ? state.stats.weeklyCounts
      : [1, 1, 1, 1, 1, 1, 1];
    const maxVal = Math.max(2, ...weekly);
    document.getElementById('statWeeklyTotal').textContent = `이번 주 ${weekly.reduce((s, n) => s + n, 0)}회`;
    const todayIdx = (new Date().getDay() + 6) % 7;

    document.getElementById('weeklyChart').innerHTML = weekly
      .map((val, idx) => {
        const pct = Math.max(12, Math.round((val / maxVal) * 100));
        return `
          <div class="chart-col">
            <div class="chart-bar-track">
              <div class="chart-bar ${idx === todayIdx ? 'today' : ''}" style="height:${pct}%;"></div>
            </div>
            <span class="chart-day">${CHART_DAYS[idx]}</span>
          </div>
        `;
      })
      .join('');

    const catIcons = {
      daily: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      vocab: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
      toeic: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>',
      math: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
      trivia: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    };

    document.getElementById('categoryGrid').innerHTML = Q.CATEGORIES.filter((c) => c.id !== 'all')
      .map((cat) => {
        const count = Q.getPool(state.customQuizzes, cat.id, 'all').length;
        return `
          <button type="button" class="category-card" data-practice-cat="${cat.id}">
            <div class="cat-icon" style="background:${cat.color}22; color:${cat.color}; border:1px solid ${cat.color}44;">
              ${catIcons[cat.id] || ''}
            </div>
            <div class="cat-name">${escapeHtml(cat.label)}</div>
            <div class="cat-sub">${count}문제 · 탭하여 체험</div>
          </button>
        `;
      })
      .join('');

    document.getElementById('customCountLabel').textContent = `${state.customQuizzes.length}개 등록됨`;
    document.getElementById('customQuizList').innerHTML = state.customQuizzes
      .map(
        (item) => `
        <div class="custom-quiz-item">
          <div>
            <div class="custom-quiz-q">${escapeHtml(item.question)}</div>
            <div class="custom-quiz-a">정답: ${escapeHtml(item.answers.join(', '))}</div>
          </div>
          <button type="button" class="mini-action-btn danger" data-delete-cq="${escapeHtml(item.id)}">삭제</button>
        </div>
      `
      )
      .join('');

    const history = state.stats.history || [];
    document.getElementById('historyCountLabel').textContent = `${history.length}건`;
    document.getElementById('wakeHistoryList').innerHTML =
      history.length === 0
        ? '<div style="font-size:12px; color:var(--text-secondary);">아직 해제 기록이 없습니다.</div>'
        : history
            .slice(0, 6)
            .map(
              (h) => `
              <div class="history-item">
                <div>
                  <div style="font-weight:600;">${escapeHtml(h.answer)} <span style="color:var(--text-muted); font-weight:500;">· ${escapeHtml(h.category)}</span></div>
                  <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">${escapeHtml(h.date)} · ${h.method === 'emergency' ? '비상 해제' : h.method === 'voice' ? '음성' : '텍스트/모의'}</div>
                </div>
                <div style="text-align:right;">
                  <div style="font-weight:700; color:${h.method === 'emergency' ? 'var(--accent-coral)' : '#4ade80'};">${h.method === 'emergency' ? '스킵' : `${h.score}%`}</div>
                  <div style="font-size:11px; color:var(--text-secondary);">${h.elapsedSec}초</div>
                </div>
              </div>
            `
            )
            .join('');
  }

  /* ---------- Fixed App-Uninstall-Only Password Protection & Holidays UI ---------- */
  function runWithAppUninstallAuth(onAuthorized) {
    pendingUninstallAction = onAuthorized;
    document.getElementById('pwPromptTitle').textContent = '어플 삭제 비밀번호 확인';
    document.getElementById('pwPromptDesc').textContent = '어플 자체를 삭제하려면 설정된 고정 비밀번호를 입력하세요.';
    document.getElementById('pwPromptInput').value = '';
    document.getElementById('pwPromptError').textContent = '';
    document.getElementById('pwPromptBox').classList.remove('shake');
    document.getElementById('passwordPromptBackdrop').classList.add('open');
    setTimeout(() => document.getElementById('pwPromptInput').focus(), 60);
  }

  function closePasswordPrompt() {
    pendingUninstallAction = null;
    document.getElementById('passwordPromptBackdrop').classList.remove('open');
  }

  function renderHolidaysAndSecurity() {
    updateHolidayBanner();

    document.getElementById('toggleSimHoliday').classList.toggle('on', Boolean(state.settings.simulateHolidayToday));
    const nextH = H.getNextHoliday(new Date(), state.customHolidays);
    document.getElementById('settingsNextHolidayLabel').textContent = nextH
      ? `다음: ${nextH.name} (${nextH.dDay})`
      : '법정 공휴일';

    const upcoming = H.getUpcomingHolidays(new Date(), state.customHolidays, 12);
    document.getElementById('upcomingHolidayList').innerHTML = upcoming
      .map(
        (h) => `
        <div class="holiday-row">
          <div>
            <div class="h-name">${escapeHtml(h.name)}${h.isCustom ? ' <span style="color:var(--accent-coral); font-size:10.5px;">(사용자)</span>' : ''}</div>
            <div class="h-date">${escapeHtml(h.displayDate)}</div>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <span class="holiday-dday">${escapeHtml(h.dDay)}</span>
            ${h.isCustom ? `<button type="button" class="city-mini-btn danger" data-del-holiday="${escapeHtml(h.date)}" aria-label="휴일 삭제">✕</button>` : ''}
          </div>
        </div>
      `
      )
      .join('');

    const sideLock = document.getElementById('lockStatusBadge');
    const setLock = document.getElementById('settingsLockBadge');
    if (sideLock) {
      sideLock.textContent = '고정 보호됨';
      sideLock.className = 'status-badge ok';
    }
    if (setLock) {
      setLock.textContent = '고정 보호됨';
      setLock.className = 'status-badge ok';
    }

    const actionsEl = document.getElementById('securityActionsArea');
    if (actionsEl) {
      actionsEl.innerHTML = `
        <button type="button" class="secondary-btn" disabled style="grid-column: 1 / -1; opacity: 0.72; cursor: not-allowed;">🔒 비밀번호 변경·해제 잠김 (고정 보호)</button>
        <button type="button" class="primary-btn" id="btnTestUninstall" style="grid-column: 1 / -1; background: linear-gradient(135deg, #f97316, #ef4444);">어플 자체 삭제 (비밀번호 필요)</button>
      `;
    }
  }

  /* ---------- Settings Overlay ---------- */
  function renderSettings() {
    document.getElementById('toggle24h').classList.toggle('on', Boolean(state.settings.use24h));
    document.getElementById('toggleSilentAlarm').classList.toggle('on', Boolean(state.settings.silentModeAlarm));
    document.getElementById('toggleUpcomingNotif').classList.toggle('on', Boolean(state.settings.upcomingNotification));

    const sensMap = { lenient: '관대 (66%)', normal: '보통 (78%)', strict: '엄격 (90%)' };
    document.getElementById('sensitivityLabel').textContent = sensMap[state.settings.sensitivity] || sensMap.normal;
    document.querySelectorAll('#sensitivitySegmented .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.sens === state.settings.sensitivity);
    });

    document.getElementById('toggleAutoSpeak').classList.toggle('on', Boolean(state.settings.autoSpeak));
    document.getElementById('toggleMaxVolume').classList.add('on');
    document.getElementById('toggleAutoHint').classList.toggle('on', Boolean(state.settings.autoHintOnFail));

    document.getElementById('ringtoneList').innerHTML = A.RINGTONES.map((tone) => {
      const active = tone.id === state.settings.defaultRingtone;
      return `
        <button type="button" class="tone-option ${active ? 'active' : ''}" data-tone-id="${tone.id}">
          <div>
            <div style="font-size:13px; font-weight:700; color:${active ? '#fff' : '#e2e8f0'};">${escapeHtml(tone.label)}</div>
            <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">${escapeHtml(tone.desc)}</div>
          </div>
          <span style="font-size:12px; font-weight:700; color:${active ? 'var(--accent-cyan)' : 'var(--text-muted)'};">
            ${active ? '선택됨' : '미리듣기'}
          </span>
        </button>
      `;
    }).join('');

    renderDeviceMusicList();
    renderHolidaysAndSecurity();
  }

  function updateEngineBadges() {
    const speechBadge = document.getElementById('speechStatusBadge');
    const ttsBadge = document.getElementById('ttsStatusBadge');
    const originBadge = document.getElementById('originStatusBadge');
    const hintText = document.getElementById('engineHintText');

    const speechOk = S.isSupported();
    const secureOk = S.isSecureOriginForMic();
    const ttsOk = 'speechSynthesis' in window;

    if (speechBadge) {
      speechBadge.textContent = speechOk && secureOk ? '사용 가능' : speechOk ? '권한 제한' : '미지원';
      speechBadge.className = `status-badge ${speechOk && secureOk ? 'ok' : 'warn'}`;
    }
    if (ttsBadge) {
      ttsBadge.textContent = ttsOk ? '사용 가능' : '미지원';
      ttsBadge.className = `status-badge ${ttsOk ? 'ok' : 'warn'}`;
    }
    if (originBadge) {
      if (location.protocol === 'https:') {
        originBadge.textContent = 'HTTPS';
        originBadge.className = 'status-badge ok';
      } else if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
        originBadge.textContent = 'localhost';
        originBadge.className = 'status-badge ok';
      } else {
        originBadge.textContent = 'file://';
        originBadge.className = 'status-badge warn';
      }
    }
    if (hintText) {
      if (speechOk && secureOk) {
        hintText.textContent = '실시간 영어 음성인식이 준비되었습니다! 알람을 울린 뒤 마이크 버튼을 눌러 영어로 정답을 말해보세요.';
      } else if (!secureOk) {
        hintText.innerHTML = '현재 <code>file://</code>로 열려 있어 마이크가 제한될 수 있습니다. <code>launch-demo.ps1</code> 또는 GitHub Pages(HTTPS)에서 실시간 음성인식이 작동합니다.';
      } else {
        hintText.textContent = '이 브라우저는 음성인식을 지원하지 않습니다. 직접 입력창과 모의 발화 버튼으로 체험할 수 있습니다.';
      }
    }
  }

  function startTitleFlash(label) {
    stopTitleFlash();
    let flip = false;
    titleFlashTimer = setInterval(() => {
      flip = !flip;
      document.title = flip ? `🔔 알람 울림! · ${label}` : DEFAULT_DOC_TITLE;
    }, 800);
  }

  function stopTitleFlash() {
    if (titleFlashTimer) {
      clearInterval(titleFlashTimer);
      titleFlashTimer = null;
    }
    document.title = DEFAULT_DOC_TITLE;
  }

  async function requestScreenWakeLock() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    if (wakeLockSentinel && !wakeLockSentinel.released) return;
    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
    } catch (_e) {
      // Ignore unsupported or denied wake lock
    }
  }

  /* ---------- Ringing Alarm Mission Controller ---------- */
  async function startAlarmMission(alarmConfig, fromSnooze) {
    const mySeq = ++missionSeq;
    try {
      A.ensureContext();
    } catch (_e) {
      // Ignore context initialization errors
    }
    const fallbackAlarm = state.alarms.find((a) => a.enabled) || state.alarms[0] || {
      hour: new Date().getHours(),
      minute: new Date().getMinutes(),
      label: '영어 음성 퀴즈 시연',
      category: 'daily',
      difficulty: 'medium',
      quizCount: 1,
      soundEnabled: true,
      ringtone: state.settings.defaultRingtone,
      volume: 100,
      forceMaxVolume: true,
      readAloud: state.settings.autoSpeak,
      vibrateEnabled: true,
      vibratePattern: 'basic',
      snoozeEnabled: true,
      snoozeInterval: 5,
      snoozeRepeats: 3
    };

    const alarm = Object.assign({}, fallbackAlarm, alarmConfig || {});
    const count = Math.max(1, Math.min(3, Number(alarm.quizCount) || 1));
    const questions = Q.pickQuestions(state.customQuizzes, alarm.category, alarm.difficulty, count);
    const chosenTone = alarm.ringtone || state.settings.defaultRingtone;
    const isCustomTone = alarm.soundEnabled !== false && String(chosenTone || '').startsWith('custom:');

    stopListening();
    A.stopSpeaking();

    if (fromSnooze) {
      snooze.active = false;
      document.getElementById('snoozeBanner').style.display = 'none';
    }

    const prevSnoozeCount = fromSnooze ? mission.snoozeUsedCount + 1 : 0;
    mission = {
      active: true,
      alarm,
      questions,
      currentIndex: 0,
      attempts: 0,
      scores: [],
      startedAt: Date.now(),
      timerId: null,
      recognizer: null,
      isListening: false,
      hintShown: false,
      lastExample: questions[0] ? questions[0].example || '' : '',
      transitioning: false,
      snoozeUsedCount: prevSnoozeCount,
      chosenTone,
      customBlob: null
    };

    try {
      const unlockBtn = document.getElementById('unlockAudioBanner');
      if (unlockBtn) unlockBtn.style.display = 'none';

      A.setMuted(alarm.soundEnabled === false);
      updateMuteButton();

      const onAudioBlocked = () => {
        if (mission.active && mySeq === missionSeq && unlockBtn) {
          unlockBtn.style.display = 'inline-block';
        }
      };

      const vibePattern = alarm.vibrateEnabled ? alarm.vibratePattern || 'basic' : 'off';

      // Show UI and start vibration immediately so IndexedDB latency can never swallow an alarm
      startTitleFlash(alarm.label || 'WakeSpeak');
      requestScreenWakeLock();

      showAlarmNotification(alarm);

      const now = new Date();
      const fmt = formatClockTime(now.getHours(), now.getMinutes());
      document.getElementById('ringClockText').textContent = fmt.time;
      const toneName = alarm.soundEnabled === false ? '무음' : resolveToneLabel(chosenTone);
      document.getElementById('ringAlarmName').textContent = `WakeSpeak · ${alarm.label || '영어 퀴즈 알람'} (${toneName})`;
      document.getElementById('volumeBarFill').style.width = alarm.soundEnabled === false ? '0%' : '100%';

      const snoozeBtn = document.getElementById('ringSnoozeBtn');
      const maxRepeats = Number(alarm.snoozeRepeats) || 3;
      if (alarm.snoozeEnabled && mission.snoozeUsedCount < maxRepeats) {
        snoozeBtn.style.display = 'inline-flex';
        snoozeBtn.textContent = `${alarm.snoozeInterval || 5}분 후 다시 울림`;
      } else {
        snoozeBtn.style.display = 'none';
      }

      document.getElementById('quizPageOverlay').classList.remove('open');
      document.getElementById('settingsPageOverlay').classList.remove('open');
      document.getElementById('ringingOverlay').classList.add('open');

      renderCurrentMissionQuestion();

      if (mission.timerId) clearInterval(mission.timerId);
      mission.timerId = setInterval(() => {
        if (!mission.active) return;
        const elapsed = Math.floor((Date.now() - mission.startedAt) / 1000);
        document.getElementById('ringElapsedText').textContent = `${elapsed}초`;
        const fill = document.getElementById('volumeBarFill');
        if (fill) fill.style.width = `${Math.max(20, A.getVolumeLevel())}%`;
        if (unlockBtn && unlockBtn.style.display !== 'none' && !A.isAudioBlocked() && A.getAudioState() === 'running') {
          unlockBtn.style.display = 'none';
        }
      }, 300);

      if (alarm.soundEnabled !== false) {
        if (isCustomTone) {
          if (vibePattern !== 'off') A.startVibration(vibePattern);
          const customBlob = await getToneBlobWithTimeout(chosenTone, 1200);
          if (!mission.active || mySeq !== missionSeq) return;
          mission.customBlob = customBlob;
          const fallbackTone = customBlob ? chosenTone : 'galaxy-morning';
          A.startAlarm(fallbackTone, true, vibePattern, customBlob, onAudioBlocked);
        } else {
          A.startAlarm(chosenTone, true, vibePattern, null, onAudioBlocked);
        }
      } else if (vibePattern !== 'off') {
        A.startVibration(vibePattern);
      }

      if (alarm.readAloud !== false && state.settings.autoSpeak) {
        setTimeout(() => {
          if (!mission.active || mySeq !== missionSeq) return;
          const q = mission.questions[mission.currentIndex];
          if (!q) return;
          const intro = `Alarm ${pad2(now.getHours())}:${pad2(now.getMinutes())}. ${q.question}`;
          A.speakQuestion(intro);
        }, 450);
      }
    } catch (err) {
      mission.active = false;
      if (mission.timerId) {
        clearInterval(mission.timerId);
        mission.timerId = null;
      }
      throw err;
    }
  }

  function snoozeCurrentAlarm() {
    if (!mission.active || !mission.alarm) return;
    const intervalMin = Number(mission.alarm.snoozeInterval) || 5;
    const alarmCopy = Object.assign({}, mission.alarm);

    A.stopAlarm();
    A.stopSpeaking();
    stopListening();
    stopTitleFlash();
    if (mission.timerId) {
      clearInterval(mission.timerId);
      mission.timerId = null;
    }
    mission.active = false;

    snooze = {
      active: true,
      alarm: alarmCopy,
      targetAt: Date.now() + intervalMin * 60000,
      remainingRepeats: Math.max(0, (Number(alarmCopy.snoozeRepeats) || 3) - mission.snoozeUsedCount - 1)
    };
    document.getElementById('ringingOverlay').classList.remove('open');
    document.getElementById('snoozeBanner').style.display = 'flex';
    updateSnoozeBanner();
    showToast(`${intervalMin}분 후에 알람이 다시 울립니다.`);
  }

  function updateSnoozeBanner() {
    if (!snooze.active) return;
    const remSec = Math.max(0, Math.ceil((snooze.targetAt - Date.now()) / 1000));
    const el = document.getElementById('snoozeBannerText');
    if (el) el.textContent = `다시 울림 대기: ${formatDurationLabel(remSec)} 후 (${snooze.alarm.label || '알람'})`;
    if (remSec <= 0) {
      const a = snooze.alarm;
      snooze.active = false;
      document.getElementById('snoozeBanner').style.display = 'none';
      startAlarmMission(a, true);
    }
  }

  function renderCurrentMissionQuestion() {
    const q = mission.questions[mission.currentIndex];
    if (!q) return;
    const cat = Q.getCategoryMeta(q.category);
    const diff = Q.getDifficultyMeta(q.difficulty);

    mission.hintShown = false;
    document.getElementById('ringMissionBadge').textContent = `ALARM · ${mission.currentIndex + 1}/${mission.questions.length}`;
    document.getElementById('quizCategoryTag').textContent = `${cat.labelEn.toUpperCase()} · ${diff.labelEn.toUpperCase()}`;
    document.getElementById('quizAttemptTag').textContent = `시도 ${mission.attempts}회`;
    document.getElementById('quizQuestionText').textContent = q.question;

    const hintBox = document.getElementById('quizHintBox');
    hintBox.style.display = 'none';
    hintBox.textContent = '';

    document.getElementById('quizMissionCard').classList.remove('shake', 'correct');
    setTranscriptState('마이크 버튼을 눌러 영어로 정답을 말하세요', '');
    document.getElementById('typedAnswerInput').value = '';
  }

  function showHint() {
    const q = mission.questions[mission.currentIndex];
    if (!q) return;
    mission.hintShown = true;
    const hintBox = document.getElementById('quizHintBox');
    hintBox.style.display = 'block';
    const pieces = [];
    if (q.hintKo) pieces.push(`💡 ${q.hintKo}`);
    if (q.hintEn) pieces.push(`(${q.hintEn})`);
    hintBox.textContent = pieces.join(' ');
  }

  function setTranscriptState(text, kind) {
    const pill = document.getElementById('transcriptPill');
    if (!pill) return;
    pill.textContent = text;
    pill.className = 'transcript-pill';
    if (kind) pill.classList.add(kind);
  }

  function updateMuteButton() {
    const muted = A.getMuted();
    document.getElementById('muteIcon').textContent = muted ? '🔇' : '🔊';
    document.getElementById('muteLabel').textContent = muted ? '소리 켜기' : '음소거';
  }

  function speakCurrentQuestion() {
    const q = mission.questions[mission.currentIndex];
    if (!q) return;
    const btn = document.getElementById('listenQuestionBtn');
    const ok = A.speakQuestion(q.question, (st) => {
      if (btn) btn.classList.toggle('speaking', st === 'speaking');
    });
    if (!ok) showToast('이 브라우저에서는 음성 합성을 지원하지 않습니다.');
  }

  function toggleListening() {
    if (!mission.active || mission.transitioning) return;
    if (mission.isListening) {
      stopListening();
      return;
    }
    if (!S.isSupported()) {
      setTranscriptState('이 브라우저는 음성인식을 지원하지 않습니다. 아래 입력/모의 버튼을 사용하세요.', 'error');
      return;
    }

    A.stopSpeaking();
    mission.recognizer = S.createRecognizer({
      onStart: () => {
        mission.isListening = true;
        document.getElementById('micOrbWrap').classList.add('listening');
        document.getElementById('micStage').classList.add('listening');
        setTranscriptState('듣고 있어요... 영어로 크게 말해보세요 🎙', '');
      },
      onInterim: (text) => setTranscriptState(`인식 중: "${text}"`, ''),
      onFinal: (candidates) => evaluateSpokenSubmission(candidates, 'voice'),
      onError: (err) => {
        mission.isListening = false;
        document.getElementById('micOrbWrap').classList.remove('listening');
        document.getElementById('micStage').classList.remove('listening');
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setTranscriptState('마이크 권한이 차단되었습니다. 아래 입력창 또는 모의 버튼으로 체험하세요.', 'error');
        } else if (err === 'no-speech') {
          setTranscriptState('음성이 감지되지 않았습니다. 다시 눌러 말씀해 주세요.', 'error');
        } else {
          setTranscriptState(`음성인식 오류 (${err}). 다시 시도하거나 모의 발화를 사용하세요.`, 'error');
        }
      },
      onEnd: () => {
        mission.isListening = false;
        document.getElementById('micOrbWrap').classList.remove('listening');
        document.getElementById('micStage').classList.remove('listening');
      }
    });

    if (mission.recognizer) mission.recognizer.start();
  }

  function stopListening() {
    if (mission.recognizer) {
      mission.recognizer.abort();
      mission.recognizer = null;
    }
    mission.isListening = false;
    const orb = document.getElementById('micOrbWrap');
    const stage = document.getElementById('micStage');
    if (orb) orb.classList.remove('listening');
    if (stage) stage.classList.remove('listening');
  }

  function evaluateSpokenSubmission(candidates, method) {
    if (!mission.active || mission.transitioning) return;
    const q = mission.questions[mission.currentIndex];
    if (!q) return;

    mission.attempts += 1;
    document.getElementById('quizAttemptTag').textContent = `시도 ${mission.attempts}회`;

    const result = S.evaluateAnswer(candidates, q.answers, state.settings.sensitivity);
    const card = document.getElementById('quizMissionCard');

    if (result.isCorrect) {
      mission.scores.push(result.score);
      mission.lastExample = q.example || `Great job saying "${q.displayAnswer}"!`;
      mission.transitioning = true;
      stopListening();

      card.classList.remove('shake');
      card.classList.add('correct');
      setTranscriptState(`정답! "${result.matchedText}" (${result.score}%)`, 'success');
      A.playSuccessChime();

      setTimeout(() => {
        mission.transitioning = false;
        if (mission.currentIndex + 1 < mission.questions.length) {
          mission.currentIndex += 1;
          renderCurrentMissionQuestion();
          if (state.settings.autoSpeak) speakCurrentQuestion();
        } else {
          finishAlarmMission(method, q);
        }
      }, 850);
    } else {
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
      A.playRetryBeep();

      const hintSuffix = result.score >= 45 ? ' (거의 맞았어요!)' : '';
      setTranscriptState(`오답: "${result.matchedText}" (${result.score}% / 기준 ${result.threshold}%)${hintSuffix}`, 'error');
      if (state.settings.autoHintOnFail && mission.attempts >= 2 && !mission.hintShown) {
        showHint();
      }
    }
  }

  function finishAlarmMission(method, lastQuestion) {
    const elapsedSec = Math.max(1, Math.floor((Date.now() - mission.startedAt) / 1000));
    const avgScore =
      mission.scores.length > 0
        ? Math.round(mission.scores.reduce((s, n) => s + n, 0) / mission.scores.length)
        : 0;

    A.stopAlarm();
    A.stopSpeaking();
    stopListening();
    stopTitleFlash();
    if (mission.timerId) {
      clearInterval(mission.timerId);
      mission.timerId = null;
    }
    mission.active = false;

    const now = new Date();
    const catMeta = Q.getCategoryMeta(lastQuestion ? lastQuestion.category : 'daily');
    const isEmergency = method === 'emergency';

    if (!isEmergency) {
      const prevCount = state.stats.totalDismissed || 1;
      state.stats.totalDismissed = prevCount + 1;
      state.stats.streak = (state.stats.streak || 0) + 1;
      state.stats.avgAccuracy = Math.round(((state.stats.avgAccuracy || 90) * prevCount + avgScore) / (prevCount + 1));
      state.stats.avgSeconds = Math.round(((state.stats.avgSeconds || 18) * prevCount + elapsedSec) / (prevCount + 1));
      const todayIdx = (now.getDay() + 6) % 7;
      if (!Array.isArray(state.stats.weeklyCounts) || state.stats.weeklyCounts.length !== 7) {
        state.stats.weeklyCounts = [1, 1, 1, 1, 1, 1, 1];
      }
      state.stats.weeklyCounts[todayIdx] += 1;
    }

    state.stats.history.unshift({
      id: `h-${Date.now()}`,
      date: `오늘 ${pad2(now.getHours())}:${pad2(now.getMinutes())}`,
      category: catMeta.label,
      answer: lastQuestion ? lastQuestion.displayAnswer : '-',
      score: avgScore,
      elapsedSec,
      method
    });
    state.stats.history = state.stats.history.slice(0, 15);
    saveState();
    renderQuizTab();

    document.getElementById('ringingOverlay').classList.remove('open');
    if (isEmergency) {
      showToast('비상 해제로 알람을 종료했습니다.');
      return;
    }

    document.getElementById('successSubtitle').textContent =
      method === 'voice' ? '영어 음성 발화 정답으로 알람이 해제되었습니다!' : '영어 퀴즈 정답 확인으로 알람이 해제되었습니다!';
    document.getElementById('resScore').textContent = `${avgScore}%`;
    document.getElementById('resElapsed').textContent = `${elapsedSec}초`;
    document.getElementById('resStreak').textContent = `${state.stats.streak}일`;
    document.getElementById('resExampleText').textContent = mission.lastExample;
    document.getElementById('successOverlay').classList.add('open');
    launchConfetti();
  }

  function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(300, rect.width);
    canvas.height = Math.max(400, rect.height);
    const colors = ['#5B6CFF', '#38BDF8', '#FF8A5B', '#22C55E', '#FDE047', '#FFFFFF'];
    const particles = Array.from({ length: 68 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      r: 3 + Math.random() * 4.5,
      vx: -2 + Math.random() * 4,
      vy: 2.2 + Math.random() * 3.8,
      rot: Math.random() * Math.PI * 2,
      vr: -0.14 + Math.random() * 0.28,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    const start = Date.now();
    function frame() {
      const elapsed = Date.now() - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.vy += 0.04;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - elapsed / 2600);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1);
        ctx.restore();
      });
      if (elapsed < 2600) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Emergency Hold-to-Dismiss ---------- */
  function startEmergencyHold() {
    if (!mission.active) return;
    cancelEmergencyHold();
    holdState.startAt = Date.now();
    const fill = document.getElementById('holdProgressFill');
    const lbl = document.getElementById('holdDismissLabel');
    function tick() {
      const pct = Math.min(100, ((Date.now() - holdState.startAt) / holdState.durationMs) * 100);
      fill.style.width = `${pct}%`;
      const left = Math.max(0, (holdState.durationMs - (Date.now() - holdState.startAt)) / 1000);
      lbl.textContent = `계속 누르세요... ${left.toFixed(1)}초`;
      if (pct >= 100) {
        cancelEmergencyHold();
        finishAlarmMission('emergency', mission.questions[mission.currentIndex]);
        return;
      }
      holdState.raf = requestAnimationFrame(tick);
    }
    holdState.raf = requestAnimationFrame(tick);
  }

  function cancelEmergencyHold() {
    if (holdState.raf) {
      cancelAnimationFrame(holdState.raf);
      holdState.raf = null;
    }
    const fill = document.getElementById('holdProgressFill');
    const lbl = document.getElementById('holdDismissLabel');
    if (fill) fill.style.width = '0%';
    if (lbl) lbl.textContent = '비상 해제: 3초간 길게 누르기';
  }

  /* ---------- Lightbox Gallery ---------- */
  function openDesignLightbox(index) {
    const idx = Math.max(0, Math.min(DESIGN_ASSETS.length - 1, Number(index) || 0));
    document.getElementById('lightboxTabs').innerHTML = DESIGN_ASSETS.map(
      (item, i) => `<button type="button" class="lb-tab ${i === idx ? 'active' : ''}" data-lb-idx="${i}">${escapeHtml(item.title)}</button>`
    ).join('');
    selectDesignSlide(idx);
    document.getElementById('designLightbox').classList.add('open');
  }

  function selectDesignSlide(idx) {
    const item = DESIGN_ASSETS[idx];
    if (!item) return;
    document.getElementById('lightboxTitle').textContent = item.title;
    document.getElementById('lightboxImage').src = item.src;
    document.getElementById('lightboxImage').alt = item.title;
    document.getElementById('lightboxCaption').textContent = item.caption;
    document.querySelectorAll('.lb-tab').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.lbIdx) === idx);
    });
  }

  function closeDesignLightbox() {
    document.getElementById('designLightbox').classList.remove('open');
  }

  /* ---------- Global 1s Tick (with Background Throttling Catch-Up) ---------- */
  function isAlarmDueAtMinute(alarm, candidateDate) {
    if (!alarm || !alarm.enabled) return false;
    const h = Number(alarm.hour);
    const m = Number(alarm.minute);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return false;
    if (h !== candidateDate.getHours() || m !== candidateDate.getMinutes()) return false;
    const hol = H.getHolidayInfo(candidateDate, state.customHolidays, state.settings.simulateHolidayToday);
    if (alarm.skipHolidays && hol.isHoliday) return false;
    const days = Array.isArray(alarm.days) ? alarm.days.map(Number) : [];
    if (days.length === 0) {
      const iso = `${candidateDate.getFullYear()}-${pad2(candidateDate.getMonth() + 1)}-${pad2(candidateDate.getDate())}`;
      return !alarm.onceDate || alarm.onceDate === iso;
    }
    return days.includes(candidateDate.getDay());
  }

  function tickGlobalClock(force) {
    const nowMs = Date.now();
    // Guard against duplicate worker+interval ticks within 600ms, but never freeze if the clock jumps backward
    if (!force && nowMs >= lastGlobalTickMs && nowMs - lastGlobalTickMs < 600) return;
    lastGlobalTickMs = nowMs;

    const now = new Date(nowMs);
    try {
      const sheet = document.getElementById('alarmSheetBackdrop');
      if (sheet && sheet.classList.contains('open')) {
        updateEditorPreview();
      }
    } catch (_e) {
      // Never block alarm checks on preview updates
    }
    try {
      const fmt = formatClockTime(now.getHours(), now.getMinutes());
      const statusClock = document.getElementById('statusClock');
      if (statusClock) {
        statusClock.textContent = state.settings.use24h ? fmt.time : `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
      }
      if (mission.active) {
        const ringClock = document.getElementById('ringClockText');
        if (ringClock) ringClock.textContent = fmt.time;
      }
    } catch (_e) {
      // Never block alarm checks on clock display errors
    }

    try { updateNextAlarmCountdown(); } catch (_e) { /* keep scheduler alive */ }
    try { updateSnoozeBanner(); } catch (_e) { /* keep scheduler alive */ }
    try { tickTimers(); } catch (_e) { /* keep scheduler alive */ }

    try {
      if (document.getElementById('tab-world').classList.contains('active')) {
        renderWorldClock();
      }
    } catch (_e) {
      // Keep scheduler alive
    }

    if (mission.active) return;
    // In the native Android APK, AlarmManager.setAlarmClock() exclusively handles exact alarm firing
    if (isNativeAndroid()) return;

    // Check current minute and up to 60 missed minutes (ONLY for minutes at/after appStartedAt - 59s)
    // so background tab throttling or short sleep never silently drops an alarm.
    const windowStart = Math.max(appStartedAt - 59000, now.getTime() - 60 * 60000);
    for (let backMin = 0; backMin <= 60; backMin++) {
      const probe = new Date(now.getTime() - backMin * 60000);
      probe.setSeconds(0, 0);
      if (backMin > 0 && probe.getTime() < windowStart) continue;

      const minPrefix = getMinuteKey(probe);
      const match = state.alarms.find((alarm) => {
        const key = `${minPrefix}:${alarm.id}`;
        if (triggeredAlarmKeys.has(key)) return false;
        return isAlarmDueAtMinute(alarm, probe);
      });

      if (match) {
        const fireKey = `${minPrefix}:${match.id}`;
        const wasEnabled = match.enabled;
        const isOneTime = !Array.isArray(match.days) || match.days.length === 0;
        triggeredAlarmKeys.add(fireKey);
        if (triggeredAlarmKeys.size > 400) {
          triggeredAlarmKeys = new Set(Array.from(triggeredAlarmKeys).slice(-200));
        }
        if (isOneTime) {
          match.enabled = false;
          saveState();
          renderAlarms();
        }
        startAlarmMission(match, false).catch(() => {
          triggeredAlarmKeys.delete(fireKey);
          if (isOneTime && wasEnabled) {
            match.enabled = true;
            saveState();
            renderAlarms();
          }
        });
        break;
      }
    }
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    // 4-tab bottom nav
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
    });

    // Side panel actions
    document.getElementById('sideTriggerBtn').addEventListener('click', () => {
      if (!triggerNativeAlarm(null)) startAlarmMission(null, false);
    });
    document.getElementById('inlineTriggerBtn').addEventListener('click', () => {
      if (!triggerNativeAlarm(null)) startAlarmMission(null, false);
    });
    document.getElementById('openQuizChipBtn').addEventListener('click', openQuizPage);
    document.getElementById('sideOpenQuizBtn').addEventListener('click', openQuizPage);
    document.getElementById('sideOpenSettingsBtn').addEventListener('click', openSettingsPage);
    document.getElementById('sideGalleryLink').addEventListener('click', () => openDesignLightbox(4));

    // Header add & overflow menu buttons
    document.getElementById('headerAddAlarmBtn').addEventListener('click', () => openAlarmSheet(null));
    ['headerMenuBtn', 'worldMenuBtn', 'swMenuBtn', 'timerMenuBtn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', openOverflowMenu);
    });
    document.getElementById('closeOverflowMenuBtn').addEventListener('click', closeOverflowMenu);
    document.getElementById('overflowMenuBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'overflowMenuBackdrop') closeOverflowMenu();
    });
    document.querySelectorAll('[data-menu-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.menuAction;
        closeOverflowMenu();
        if (act === 'quiz') openQuizPage();
        else if (act === 'settings') openSettingsPage();
        else if (act === 'holidays') {
          openSettingsPage();
          setTimeout(() => document.getElementById('settingsHolidayCard').scrollIntoView({ behavior: 'smooth' }), 120);
        } else if (act === 'security') {
          openSettingsPage();
          setTimeout(() => document.getElementById('settingsSecurityCard').scrollIntoView({ behavior: 'smooth' }), 120);
        } else if (act === 'design') openDesignLightbox(0);
        else if (act === 'sort-alarms') {
          state.alarmSort = state.alarmSort === 'time' ? 'order' : 'time';
          saveState();
          renderAlarms();
          showToast(state.alarmSort === 'time' ? '알람을 시간순으로 정렬했습니다.' : '알람을 등록순으로 정렬했습니다.');
        } else if (act === 'toggle-all-on') {
          const todayIso = getTodayIsoDate(new Date());
          state.alarms.forEach((a) => {
            a.enabled = true;
            if ((!a.days || a.days.length === 0) && a.onceDate && a.onceDate < todayIso) {
              a.onceDate = '';
            }
          });
          triggeredAlarmKeys.clear();
          A.unlockAudio();
          requestNotificationPermissionOnGesture();
          requestScreenWakeLock();
          saveState();
          renderAlarms();
          showToast('모든 알람을 켰습니다.');
        } else if (act === 'toggle-all-off') {
          state.alarms.forEach((a) => { a.enabled = false; });
          saveState();
          renderAlarms();
          showToast('모든 알람을 껐습니다.');
        }
      });
    });

    // Subpage back buttons
    document.getElementById('closeQuizPageBtn').addEventListener('click', () => {
      document.getElementById('quizPageOverlay').classList.remove('open');
    });
    document.getElementById('closeSettingsPageBtn').addEventListener('click', () => {
      document.getElementById('settingsPageOverlay').classList.remove('open');
    });
    document.getElementById('practiceQuizBtn').addEventListener('click', () => {
      startAlarmMission({ label: '연습 모드 · 랜덤 퀴즈', category: 'all', quizCount: 1 }, false);
    });

    // Snooze banner cancel
    document.getElementById('cancelSnoozeBtn').addEventListener('click', () => {
      snooze.active = false;
      document.getElementById('snoozeBanner').style.display = 'none';
      if (isNativeAndroid() && typeof window.WakeSpeakNative.cancelSnooze === 'function') {
        try { window.WakeSpeakNative.cancelSnooze(); } catch (_e) { /* ignore */ }
      }
      showToast('예약된 다시 울림을 취소했습니다.');
    });

    // Alarm list delegated actions
    document.getElementById('alarmList').addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const id = actionEl.dataset.id;
      const alarm = state.alarms.find((a) => a.id === id);
      if (!alarm) return;

      if (action === 'toggle') {
        e.stopPropagation();
        alarm.enabled = !alarm.enabled;
        let clearedPastDate = false;
        if (alarm.enabled) {
          A.unlockAudio();
          requestNotificationPermissionOnGesture();
          requestScreenWakeLock();
          if ((!alarm.days || alarm.days.length === 0) && alarm.onceDate && alarm.onceDate < getTodayIsoDate(new Date())) {
            alarm.onceDate = '';
            clearedPastDate = true;
          }
          // Clear any previous trigger mark for this alarm so re-enabling fires properly
          triggeredAlarmKeys.forEach((k) => {
            if (k.endsWith(`:${alarm.id}`)) triggeredAlarmKeys.delete(k);
          });
        }
        saveState();
        renderAlarms();
        if (alarm.enabled) {
          showToast(
            clearedPastDate
              ? `${pad2(alarm.hour)}:${pad2(alarm.minute)} 지난 날짜를 해제하고 알람을 켰습니다.`
              : `${pad2(alarm.hour)}:${pad2(alarm.minute)} 알람을 켰습니다.`
          );
        } else {
          showToast('알람을 껐습니다.');
        }
      } else if (action === 'edit') {
        openAlarmSheet(alarm);
      } else if (action === 'duplicate') {
        const clone = Object.assign({}, alarm, {
          id: `alarm-${Date.now()}`,
          label: `${alarm.label || '알람'} (복사본)`,
          days: (alarm.days || []).slice()
        });
        state.alarms.push(clone);
        saveState();
        renderAlarms();
        showToast('알람을 복제했습니다.');
      } else if (action === 'ring') {
        if (!triggerNativeAlarm(alarm)) startAlarmMission(alarm, false);
      } else if (action === 'delete') {
        state.alarms = state.alarms.filter((a) => a.id !== id);
        saveState();
        renderAlarms();
        showToast('알람을 삭제했습니다.');
      }
    });

    // Full Alarm Editor controls
    document.getElementById('closeSheetBtn').addEventListener('click', closeAlarmSheet);
    document.getElementById('cancelSheetBtn').addEventListener('click', closeAlarmSheet);
    document.getElementById('alarmSheetBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'alarmSheetBackdrop') closeAlarmSheet();
    });
    document.querySelectorAll('.ampm-pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hourInput = document.getElementById('inputHour');
        const parsed = parseInt(hourInput.value, 10);
        if (!Number.isNaN(parsed)) {
          if (parsed === 0 && btn.dataset.ampm === 'PM') {
            hourInput.value = '12';
          } else if (parsed >= 13 && parsed <= 23) {
            hourInput.value = pad2(parsed - 12);
          }
        }
        editorDraft.ampm = btn.dataset.ampm;
        renderEditorState();
      });
    });
    document.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isHour = btn.dataset.step === 'hour';
        const delta = Number(btn.dataset.delta);
        const input = document.getElementById(isHour ? 'inputHour' : 'inputMinute');
        if (isHour) {
          const parsed = parseInt(input.value, 10);
          let curH12 = 12;
          if (!Number.isNaN(parsed)) {
            if (parsed === 0) {
              curH12 = 12;
              editorDraft.ampm = 'AM';
            } else if (parsed >= 13 && parsed <= 23) {
              curH12 = parsed - 12;
              editorDraft.ampm = 'PM';
            } else {
              curH12 = Math.max(1, Math.min(12, parsed));
            }
          }
          let val = curH12 + delta;
          if (val > 12) val = 1;
          if (val < 1) val = 12;
          input.value = pad2(val);
          document.querySelectorAll('.ampm-pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.ampm === editorDraft.ampm));
        } else {
          const val = (parseInt(input.value, 10) || 0) + delta;
          input.value = pad2(((val % 60) + 60) % 60);
        }
        updateEditorPreview();
      });
    });
    document.getElementById('inputHour').addEventListener('input', (e) => {
      const n = parseInt(e.target.value, 10);
      if (!Number.isNaN(n)) {
        if (n === 0) {
          editorDraft.ampm = 'AM';
          document.querySelectorAll('.ampm-pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.ampm === 'AM'));
        } else if (n >= 13 && n <= 23) {
          editorDraft.ampm = 'PM';
          document.querySelectorAll('.ampm-pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.ampm === 'PM'));
        }
      }
      updateEditorPreview();
    });
    document.getElementById('inputMinute').addEventListener('input', updateEditorPreview);
    document.getElementById('inputOnceDate').addEventListener('change', updateEditorPreview);
    document.getElementById('dayChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-day]');
      if (!chip) return;
      const d = Number(chip.dataset.day);
      editorDraft.days = editorDraft.days.includes(d)
        ? editorDraft.days.filter((x) => x !== d)
        : editorDraft.days.concat(d);
      renderEditorState();
    });
    document.getElementById('edSkipHolidaysToggle').addEventListener('click', () => {
      editorDraft.skipHolidays = !editorDraft.skipHolidays;
      renderEditorState();
    });
    document.getElementById('disableSimHolidayBtn').addEventListener('click', () => {
      state.settings.simulateHolidayToday = false;
      saveState();
      renderAlarms();
      renderHolidaysAndSecurity();
      showToast('공휴일 시뮬레이션을 해제했습니다.');
    });
    document.getElementById('edSoundToggle').addEventListener('click', () => {
      editorDraft.soundEnabled = !editorDraft.soundEnabled;
      renderEditorState();
    });
    document.getElementById('edReadAloudToggle').addEventListener('click', () => {
      editorDraft.readAloud = !editorDraft.readAloud;
      renderEditorState();
    });
    document.getElementById('edVibeToggle').addEventListener('click', () => {
      editorDraft.vibrateEnabled = !editorDraft.vibrateEnabled;
      renderEditorState();
    });
    document.getElementById('edSnoozeToggle').addEventListener('click', () => {
      editorDraft.snoozeEnabled = !editorDraft.snoozeEnabled;
      renderEditorState();
    });
    document.getElementById('edPreviewToneBtn').addEventListener('click', async () => {
      const toneId = document.getElementById('inputRingtone').value;
      const blob = await getToneBlob(toneId);
      A.previewTone(toneId, blob);
    });
    document.getElementById('edPickMusicBtn').addEventListener('click', () => {
      musicPickerContext = 'editor';
      if (isNativeAndroid() && typeof window.WakeSpeakNative.pickMusicFile === 'function') {
        window.WakeSpeakNative.pickMusicFile('editor');
        return;
      }
      document.getElementById('deviceMusicInput').click();
    });
    document.getElementById('settingsPickMusicBtn').addEventListener('click', () => {
      musicPickerContext = 'settings';
      if (isNativeAndroid() && typeof window.WakeSpeakNative.pickMusicFile === 'function') {
        window.WakeSpeakNative.pickMusicFile('settings');
        return;
      }
      document.getElementById('deviceMusicInput').click();
    });
    document.getElementById('deviceMusicInput').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const meta = await MDB.saveTrack(file);
        const toneValue = `custom:${meta.id}`;
        await refreshDeviceTracks();
        if (musicPickerContext === 'editor') {
          populateRingtoneSelect(toneValue);
          showToast(`"${meta.name}" 음악을 알람음으로 선택했습니다.`);
        } else {
          state.settings.defaultRingtone = toneValue;
          saveState();
          renderSettings();
          showToast(`"${meta.name}" 음악을 기본 알람음으로 추가했습니다.`);
        }
      } catch (_err) {
        showToast('음악 파일을 저장하지 못했습니다. 다른 파일(MP3/M4A/WAV)을 시도하세요.');
      }
    });
    document.getElementById('deviceMusicList').addEventListener('click', async (e) => {
      const useBtn = e.target.closest('[data-music-use]');
      if (useBtn) {
        const id = useBtn.dataset.musicUse;
        const toneVal = `custom:${id}`;
        state.settings.defaultRingtone = toneVal;
        saveState();
        renderSettings();
        const blob = await getToneBlob(toneVal);
        A.previewTone(toneVal, blob);
        return;
      }
      const delBtn = e.target.closest('[data-music-del]');
      if (delBtn) {
        const id = delBtn.dataset.musicDel;
        const toneVal = `custom:${id}`;
        if (Array.isArray(state.nativeTracks)) {
          state.nativeTracks = state.nativeTracks.filter((t) => t.id !== id);
        }
        try { await MDB.deleteTrack(id); } catch (_e) { /* ignore if native-only track */ }
        if (state.settings.defaultRingtone === toneVal) {
          state.settings.defaultRingtone = 'galaxy-morning';
        }
        state.alarms.forEach((a) => {
          if (a.ringtone === toneVal) a.ringtone = 'galaxy-morning';
        });
        saveState();
        await refreshDeviceTracks();
        renderSettings();
        showToast('저장된 음악을 삭제했습니다.');
      }
    });

    document.getElementById('alarmForm').addEventListener('submit', (e) => {
      e.preventDefault();
      A.unlockAudio();
      requestNotificationPermissionOnGesture();
      requestScreenWakeLock();
      const hour24 = resolveEditorHour24();
      const minute = Math.max(0, Math.min(59, parseInt(document.getElementById('inputMinute').value, 10) || 0));

      const payload = {
        id: editingAlarmId || `alarm-${Date.now()}`,
        hour: hour24,
        minute,
        days: editorDraft.days.slice().sort((a, b) => a - b),
        onceDate: editorDraft.days.length === 0 ? document.getElementById('inputOnceDate').value : '',
        label: document.getElementById('inputLabel').value.trim() || '영어 퀴즈 알람',
        category: document.getElementById('inputCategory').value,
        difficulty: document.getElementById('inputDifficulty').value,
        quizCount: Number(document.getElementById('inputQuizCount').value) || 1,
        soundEnabled: editorDraft.soundEnabled,
        ringtone: document.getElementById('inputRingtone').value,
        volume: 100,
        forceMaxVolume: true,
        readAloud: editorDraft.readAloud,
        vibrateEnabled: editorDraft.vibrateEnabled,
        vibratePattern: document.getElementById('inputVibePattern').value,
        snoozeEnabled: editorDraft.snoozeEnabled,
        snoozeInterval: Number(document.getElementById('inputSnoozeInterval').value) || 5,
        snoozeRepeats: Number(document.getElementById('inputSnoozeRepeats').value) || 3,
        skipHolidays: editorDraft.skipHolidays,
        enabled: true
      };

      // Clear previous trigger mark for this alarm ID so edited/re-saved alarms fire cleanly
      triggeredAlarmKeys.forEach((k) => {
        if (k.endsWith(`:${payload.id}`)) triggeredAlarmKeys.delete(k);
      });

      // Keep actual firing behavior aligned with editorNextPreview/toast when saved during the same minute
      const now = new Date();
      const savedDuringSameMinute = payload.hour === now.getHours() && payload.minute === now.getMinutes();
      if (savedDuringSameMinute) {
        triggeredAlarmKeys.add(`${getMinuteKey(now)}:${payload.id}`);
      }

      if (editingAlarmId) {
        state.alarms = state.alarms.map((a) => (a.id === editingAlarmId ? payload : a));
      } else {
        state.alarms.push(payload);
      }
      saveState();
      renderAlarms();
      closeAlarmSheet();

      const diffMs = getNextAlarmDiffMs(payload);
      const fmt = formatClockTime(hour24, minute);
      const tLabel = fmt.ampm ? `${fmt.ampm === 'AM' ? '오전' : '오후'} ${fmt.time}` : fmt.time;
      if (diffMs === null) {
        showToast(`⚠️ ${tLabel} 저장됨 (지정 날짜·공휴일 조건을 확인하세요)`);
      } else {
        const minLeft = Math.max(1, Math.ceil(diffMs / 60000));
        const dLeft = Math.floor(minLeft / 1440);
        const hLeft = Math.floor((minLeft % 1440) / 60);
        const mLeft = minLeft % 60;
        const parts = [];
        if (dLeft > 0) parts.push(`${dLeft}일`);
        if (hLeft > 0) parts.push(`${hLeft}시간`);
        if (mLeft > 0 || parts.length === 0) parts.push(`${mLeft}분`);
        const leftStr = `${parts.join(' ')} 후`;
        showToast(
          savedDuringSameMinute
            ? `${tLabel} 저장됨 (이미 지난 시각 → ${leftStr} 울림)`
            : `${tLabel} 알람 저장 (${leftStr} 울림)`
        );
      }
    });

    // World Clock events
    document.getElementById('worldAddCityBtn').addEventListener('click', () => {
      document.getElementById('citySearchInput').value = '';
      renderCityPicker('');
      document.getElementById('citySheetBackdrop').classList.add('open');
    });
    document.getElementById('closeCitySheetBtn').addEventListener('click', () => {
      document.getElementById('citySheetBackdrop').classList.remove('open');
    });
    document.getElementById('citySheetBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'citySheetBackdrop') document.getElementById('citySheetBackdrop').classList.remove('open');
    });
    document.getElementById('citySearchInput').addEventListener('input', (e) => renderCityPicker(e.target.value));
    document.getElementById('cityPickerList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-city]');
      if (!btn || btn.disabled) return;
      const cid = btn.dataset.pickCity;
      if (!state.worldCities.includes(cid)) {
        state.worldCities.push(cid);
        saveState();
        renderWorldClock();
        renderCityPicker(document.getElementById('citySearchInput').value);
        showToast(`${WC.getCityById(cid).nameKo} 시각을 추가했습니다.`);
      }
    });
    document.getElementById('worldCityList').addEventListener('click', (e) => {
      const del = e.target.closest('[data-city-del]');
      if (del) {
        state.worldCities = state.worldCities.filter((id) => id !== del.dataset.cityDel);
        saveState();
        renderWorldClock();
        return;
      }
      const mv = e.target.closest('[data-city-move]');
      if (mv) {
        const i = Number(mv.dataset.cityIdx);
        const target = mv.dataset.cityMove === 'up' ? i - 1 : i + 1;
        if (target >= 0 && target < state.worldCities.length) {
          const tmp = state.worldCities[i];
          state.worldCities[i] = state.worldCities[target];
          state.worldCities[target] = tmp;
          saveState();
          renderWorldClock();
        }
      }
    });
    document.getElementById('timeConverterSlider').addEventListener('input', (e) => {
      converterOffsetMin = Number(e.target.value) || 0;
      renderWorldClock();
    });
    document.getElementById('resetConverterBtn').addEventListener('click', () => {
      converterOffsetMin = 0;
      document.getElementById('timeConverterSlider').value = '0';
      renderWorldClock();
    });

    // Stopwatch events (delegated)
    document.getElementById('swControls').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.id === 'swStartBtn' || btn.id === 'swResumeBtn') swStart();
      else if (btn.id === 'swStopBtn') swStop();
      else if (btn.id === 'swLapBtn') swLap();
      else if (btn.id === 'swResetBtn') swReset();
    });
    document.getElementById('swCopyLapsBtn').addEventListener('click', () => {
      const text = sw.laps
        .map((l) => `구간 ${pad2(l.index)} | ${formatStopwatch(l.splitMs)} | 누적 ${formatStopwatch(l.totalMs)}`)
        .join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast('구간 기록을 클립보드에 복사했습니다.')).catch(() => showToast('복사에 실패했습니다.'));
      } else {
        showToast('클립보드 복사를 지원하지 않는 환경입니다.');
      }
    });

    // Timer events
    document.querySelectorAll('[data-tstep]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const unit = btn.dataset.tstep;
        const delta = Number(btn.dataset.delta);
        const input = document.getElementById(unit === 'h' ? 'timerInputH' : unit === 'm' ? 'timerInputM' : 'timerInputS');
        const max = unit === 'h' ? 24 : 60;
        const val = (parseInt(input.value, 10) || 0) + delta;
        input.value = pad2(((val % max) + max) % max);
      });
    });
    document.querySelectorAll('[data-add-sec]').forEach((btn) => {
      btn.addEventListener('click', () => writePickerSeconds(readPickerSeconds() + Number(btn.dataset.addSec)));
    });
    document.getElementById('timerClearPickerBtn').addEventListener('click', () => {
      writePickerSeconds(0);
      document.getElementById('timerLabelInput').value = '';
    });
    document.getElementById('timerStartBtn').addEventListener('click', () => {
      const sec = readPickerSeconds();
      if (sec <= 0) {
        showToast('타이머 시간을 1초 이상 설정하세요.');
        return;
      }
      startNewTimer(sec, document.getElementById('timerLabelInput').value);
      document.getElementById('timerLabelInput').value = '';
    });
    document.getElementById('timerPauseResumeBtn').addEventListener('click', () => {
      const t = getSelectedTimer();
      if (!t) return;
      if (t.running) {
        t.remainingMs = Math.max(0, t.endAt - Date.now());
        t.running = false;
      } else {
        t.endAt = Date.now() + t.remainingMs;
        t.running = true;
      }
      renderTimerUI();
    });
    document.getElementById('timerPlus1mBtn').addEventListener('click', () => {
      const t = getSelectedTimer();
      if (!t) return;
      t.totalSec += 60;
      if (t.running) t.endAt += 60000;
      else t.remainingMs += 60000;
      renderTimerUI();
      showToast('타이머에 1분을 추가했습니다.');
    });
    document.getElementById('timerCancelActiveBtn').addEventListener('click', () => {
      const t = getSelectedTimer();
      if (!t) return;
      timers = timers.filter((item) => item.id !== t.id);
      selectedTimerId = timers[0] ? timers[0].id : null;
      if (timers.length === 0) showTimerPickerForce = true;
      renderTimerUI();
    });
    document.getElementById('timerAddAnotherBtn').addEventListener('click', () => {
      showTimerPickerForce = !showTimerPickerForce;
      renderTimerUI();
    });
    document.getElementById('activeTimerList').addEventListener('click', (e) => {
      const card = e.target.closest('[data-select-timer]');
      if (!card) return;
      selectedTimerId = card.dataset.selectTimer;
      showTimerPickerForce = false;
      renderTimerUI();
    });

    // Timer presets
    document.getElementById('timerAddPresetBtn').addEventListener('click', () => {
      document.getElementById('presetSheetBackdrop').classList.add('open');
    });
    ['closePresetSheetBtn', 'cancelPresetBtn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', () => {
        document.getElementById('presetSheetBackdrop').classList.remove('open');
      });
    });
    document.getElementById('presetForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('presetNameInput').value.trim();
      const sec =
        (parseInt(document.getElementById('presetH').value, 10) || 0) * 3600 +
        (parseInt(document.getElementById('presetM').value, 10) || 0) * 60 +
        (parseInt(document.getElementById('presetS').value, 10) || 0);
      if (!name || sec <= 0) {
        showToast('이름과 1초 이상의 시간을 입력하세요.');
        return;
      }
      state.timerPresets.push({ id: `tp-${Date.now()}`, name, seconds: sec });
      saveState();
      renderTimerPresets();
      document.getElementById('presetSheetBackdrop').classList.remove('open');
      e.target.reset();
      showToast(`"${name}" 프리셋을 저장했습니다.`);
    });
    document.getElementById('timerPresetGrid').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-preset]');
      if (del) {
        e.stopPropagation();
        state.timerPresets = state.timerPresets.filter((p) => p.id !== del.dataset.delPreset);
        saveState();
        renderTimerPresets();
        showToast('프리셋을 삭제했습니다.');
        return;
      }
      const card = e.target.closest('[data-start-preset]');
      if (card) {
        const preset = state.timerPresets.find((p) => p.id === card.dataset.startPreset);
        if (preset) startNewTimer(preset.seconds, preset.name);
      }
    });

    // Timer done overlay
    document.getElementById('timerDoneDismissBtn').addEventListener('click', () => {
      A.stopTimerRing();
      document.getElementById('timerDoneOverlay').classList.remove('open');
      if (finishedTimerId) {
        timers = timers.filter((t) => t.id !== finishedTimerId);
        finishedTimerId = null;
      }
      selectedTimerId = timers[0] ? timers[0].id : null;
      if (timers.length === 0) showTimerPickerForce = true;
      renderTimerUI();
    });
    document.getElementById('timerDoneAdd1mBtn').addEventListener('click', () => {
      A.stopTimerRing();
      document.getElementById('timerDoneOverlay').classList.remove('open');
      const prev = timers.find((t) => t.id === finishedTimerId);
      if (prev) {
        prev.totalSec = 60;
        prev.remainingMs = 60000;
        prev.endAt = Date.now() + 60000;
        prev.running = true;
        selectedTimerId = prev.id;
        showTimerPickerForce = false;
      } else {
        startNewTimer(60, '1분 연장 타이머');
      }
      finishedTimerId = null;
      renderTimerUI();
    });

    // Quiz category practice & custom quiz CRUD
    document.getElementById('categoryGrid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-practice-cat]');
      if (!card) return;
      const meta = Q.getCategoryMeta(card.dataset.practiceCat);
      startAlarmMission({ label: `${meta.label} 체험`, category: card.dataset.practiceCat, difficulty: 'all', quizCount: 1 }, false);
    });
    document.getElementById('customQuizForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const question = document.getElementById('cqQuestion').value.trim();
      const rawAnswers = document.getElementById('cqAnswer').value.split(',').map((s) => s.trim()).filter(Boolean);
      if (!question || rawAnswers.length === 0) return;
      state.customQuizzes.unshift({
        id: `cq-${Date.now()}`,
        category: document.getElementById('cqCategory').value,
        difficulty: document.getElementById('cqDifficulty').value,
        question,
        answers: rawAnswers,
        displayAnswer: rawAnswers[0],
        hintKo: document.getElementById('cqHint').value.trim() || '직접 등록한 나만의 영어 퀴즈입니다.',
        hintEn: `Starts with '${rawAnswers[0][0]}'`,
        example: `Your custom answer: "${rawAnswers[0]}"`
      });
      saveState();
      renderQuizTab();
      e.target.reset();
      showToast('나만의 영어 퀴즈를 등록했습니다!');
    });
    document.getElementById('customQuizList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-delete-cq]');
      if (!btn) return;
      state.customQuizzes = state.customQuizzes.filter((q) => q.id !== btn.dataset.deleteCq);
      saveState();
      renderQuizTab();
      showToast('커스텀 퀴즈를 삭제했습니다.');
    });

    // Settings
    document.getElementById('toggle24h').addEventListener('click', () => {
      state.settings.use24h = !state.settings.use24h;
      saveState();
      renderSettings();
      renderAlarms();
      renderWorldClock();
      renderTimerUI();
      showToast(state.settings.use24h ? '24시간 형식을 사용합니다.' : '12시간(오전/오후) 형식을 사용합니다.');
    });
    document.getElementById('toggleSilentAlarm').addEventListener('click', () => {
      state.settings.silentModeAlarm = !state.settings.silentModeAlarm;
      saveState();
      renderSettings();
    });
    document.getElementById('toggleUpcomingNotif').addEventListener('click', () => {
      state.settings.upcomingNotification = !state.settings.upcomingNotification;
      saveState();
      renderSettings();
    });
    document.getElementById('sensitivitySegmented').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sens]');
      if (!btn) return;
      state.settings.sensitivity = btn.dataset.sens;
      saveState();
      renderSettings();
    });
    document.getElementById('toggleAutoSpeak').addEventListener('click', () => {
      state.settings.autoSpeak = !state.settings.autoSpeak;
      saveState();
      renderSettings();
    });
    document.getElementById('toggleAutoHint').addEventListener('click', () => {
      state.settings.autoHintOnFail = !state.settings.autoHintOnFail;
      saveState();
      renderSettings();
    });
    document.getElementById('ringtoneList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tone-id]');
      if (!btn) return;
      state.settings.defaultRingtone = btn.dataset.toneId;
      saveState();
      renderSettings();
      A.previewTone(btn.dataset.toneId);
    });
    document.getElementById('toggleSimHoliday').addEventListener('click', () => {
      state.settings.simulateHolidayToday = !state.settings.simulateHolidayToday;
      saveState();
      renderAlarms();
      renderHolidaysAndSecurity();
      showToast(
        state.settings.simulateHolidayToday
          ? '오늘을 공휴일로 시뮬레이션합니다. (공휴일 제외 알람 건너뜀)'
          : '공휴일 시뮬레이션을 껐습니다.'
      );
    });
    document.getElementById('customHolidayForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const date = document.getElementById('customHolidayDate').value;
      const name = document.getElementById('customHolidayName').value.trim();
      if (!date || !name) return;
      state.customHolidays = state.customHolidays.filter((h) => h.date !== date);
      state.customHolidays.push({ date, name });
      saveState();
      renderAlarms();
      renderHolidaysAndSecurity();
      e.target.reset();
      showToast(`${date} "${name}" 휴일을 추가했습니다.`);
    });
    document.getElementById('upcomingHolidayList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-holiday]');
      if (!btn) return;
      const targetDate = btn.dataset.delHoliday;
      state.customHolidays = state.customHolidays.filter((h) => h.date !== targetDate);
      saveState();
      renderAlarms();
      renderHolidaysAndSecurity();
      showToast('사용자 휴일을 삭제했습니다.');
    });

    // Security / app-uninstall-only fixed password protection events
    document.getElementById('securityActionsArea').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn.id !== 'btnTestUninstall') return;
      runWithAppUninstallAuth(() => {
        showToast('비밀번호 확인 완료! 실제 앱에서는 여기서 어플 삭제가 허용됩니다.');
      });
    });

    document.getElementById('pwPromptCancelBtn').addEventListener('click', closePasswordPrompt);
    document.getElementById('passwordPromptBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'passwordPromptBackdrop') closePasswordPrompt();
    });
    document.getElementById('pwPromptForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!pendingUninstallAction) return;
      const input = document.getElementById('pwPromptInput').value;
      const ok = await SEC.verifyPassword(input);
      if (ok) {
        const fn = pendingUninstallAction;
        closePasswordPrompt();
        fn();
      } else {
        const box = document.getElementById('pwPromptBox');
        box.classList.remove('shake');
        void box.offsetWidth;
        box.classList.add('shake');
        document.getElementById('pwPromptError').textContent = '비밀번호가 일치하지 않습니다.';
        document.getElementById('pwPromptInput').select();
      }
    });

    document.getElementById('resetDemoBtn').addEventListener('click', () => {
      state = createDefaultState();
      converterOffsetMin = 0;
      document.getElementById('timeConverterSlider').value = '0';
      saveState();
      renderAlarms();
      renderWorldClock();
      renderQuizTab();
      renderSettings();
      renderTimerUI();
      showToast('데모 데이터를 초기 상태로 복원했습니다.');
    });

    // Design lightbox
    document.querySelectorAll('[data-design-index]').forEach((btn) => {
      btn.addEventListener('click', () => openDesignLightbox(btn.dataset.designIndex));
    });
    document.getElementById('lightboxTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lb-idx]');
      if (btn) selectDesignSlide(Number(btn.dataset.lbIdx));
    });
    document.getElementById('closeLightboxBtn').addEventListener('click', closeDesignLightbox);
    document.getElementById('designLightbox').addEventListener('click', (e) => {
      if (e.target.id === 'designLightbox') closeDesignLightbox();
    });

    // Ringing screen controls
    document.getElementById('unlockAudioBanner').addEventListener('click', () => {
      A.unlockAudio();
      A.setMuted(false);
      updateMuteButton();
      if (mission.active && mission.alarm) {
        A.startAlarm(
          mission.chosenTone || state.settings.defaultRingtone,
          true,
          mission.alarm.vibrateEnabled ? mission.alarm.vibratePattern || 'basic' : 'off',
          mission.customBlob || null
        );
      }
      document.getElementById('unlockAudioBanner').style.display = 'none';
    });
    document.getElementById('muteAlarmBtn').addEventListener('click', () => {
      A.setMuted(!A.getMuted());
      updateMuteButton();
    });
    document.getElementById('ringSnoozeBtn').addEventListener('click', snoozeCurrentAlarm);
    document.getElementById('listenQuestionBtn').addEventListener('click', speakCurrentQuestion);
    document.getElementById('showHintBtn').addEventListener('click', showHint);
    document.getElementById('skipQuestionBtn').addEventListener('click', () => {
      if (!mission.active) return;
      const current = mission.questions[mission.currentIndex];
      mission.questions[mission.currentIndex] = Q.pickQuestions(
        state.customQuizzes,
        mission.alarm.category,
        mission.alarm.difficulty,
        1,
        [current ? current.id : '']
      )[0];
      renderCurrentMissionQuestion();
      showToast('새 영어 문제로 교체했습니다.');
    });
    document.getElementById('micOrbBtn').addEventListener('click', toggleListening);
    document.getElementById('typedAnswerForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('typedAnswerInput').value.trim();
      if (!val) return;
      evaluateSpokenSubmission([val], 'text');
    });
    document.getElementById('simCorrectBtn').addEventListener('click', () => {
      const q = mission.questions[mission.currentIndex];
      if (q) evaluateSpokenSubmission([q.displayAnswer], 'voice');
    });
    document.getElementById('simWrongBtn').addEventListener('click', () => {
      evaluateSpokenSubmission(['I am still sleepy'], 'voice');
    });

    const holdBtn = document.getElementById('holdDismissBtn');
    ['pointerdown', 'touchstart'].forEach((evt) => {
      holdBtn.addEventListener(evt, (e) => {
        if (evt === 'touchstart') e.preventDefault();
        startEmergencyHold();
      });
    });
    ['pointerup', 'pointerleave', 'pointercancel', 'touchend', 'touchcancel'].forEach((evt) => {
      holdBtn.addEventListener(evt, cancelEmergencyHold);
    });

    document.getElementById('closeSuccessBtn').addEventListener('click', () => {
      document.getElementById('successOverlay').classList.remove('open');
      switchTab('alarms');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDesignLightbox();
        closeAlarmSheet();
        closeOverflowMenu();
        closePasswordPrompt();
        document.getElementById('citySheetBackdrop').classList.remove('open');
        document.getElementById('presetSheetBackdrop').classList.remove('open');
      }
    });
  }

  function startBackgroundTickWorker() {
    if (tickWorker || typeof Worker === 'undefined' || typeof Blob === 'undefined') return;
    try {
      const code = 'setInterval(function(){ postMessage("tick"); }, 1000);';
      const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
      tickWorker = new Worker(url);
      tickWorker.onmessage = () => tickGlobalClock(false);
      tickWorker.onerror = () => {
        try { tickWorker.terminate(); } catch (_e) { /* ignore */ }
        tickWorker = null;
      };
      setTimeout(() => {
        try { URL.revokeObjectURL(url); } catch (_e) { /* ignore */ }
      }, 1000);
    } catch (_e) {
      tickWorker = null;
    }
  }

  function registerServiceWorker() {
    if (isNativeAndroid()) return;
    if (
      'serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return;
        const sheetOpen = document.getElementById('alarmSheetBackdrop').classList.contains('open');
        if (mission.active || sheetOpen) return;
        reloading = true;
        location.reload();
      });
      navigator.serviceWorker.register('sw.js').then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
    }
  }

  function init() {
    populateRingtoneSelect(state.settings.defaultRingtone);
    renderAlarms();
    renderWorldClock();
    renderStopwatchButtons();
    renderTimerUI();
    renderQuizTab();
    renderSettings();
    updateEngineBadges();
    bindEvents();
    refreshDeviceTracks();
    tickGlobalClock(true);
    setInterval(() => tickGlobalClock(false), 1000);
    startBackgroundTickWorker();

    // Keep audio unlocked and wake lock active whenever the user interacts again
    const unlockOnInteraction = () => {
      if (A.getAudioState() !== 'running') {
        A.unlockAudio();
      }
      if (state.alarms.some((a) => a.enabled)) {
        requestScreenWakeLock();
      }
    };
    document.addEventListener('pointerdown', unlockOnInteraction, { passive: true });
    document.addEventListener('keydown', unlockOnInteraction, { passive: true });

    window.addEventListener('storage', (e) => {
      if (e.key !== STORAGE_KEY) return;
      state = loadState();
      renderAlarms();
      renderWorldClock();
      renderSettings();
      tickGlobalClock(true);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        tickGlobalClock(true);
        if (state.alarms.some((a) => a.enabled)) requestScreenWakeLock();
      }
    });
    window.addEventListener('focus', () => tickGlobalClock(true));
    window.onWakeSpeakNativeSyncDisabled = (ids) => {
      if (!Array.isArray(ids) || ids.length === 0) return;
      let changed = false;
      state.alarms.forEach((a) => {
        if (ids.includes(a.id) && a.enabled) {
          a.enabled = false;
          changed = true;
        }
      });
      if (changed) {
        saveState();
        renderAlarms();
      }
    };
    window.onWakeSpeakNativeMusicPicked = (trackKey, fileName, ctx) => {
      if (!trackKey) return;
      const cleanName = String(fileName || '내 스마트폰 음악').replace(/\.[^/.]+$/, '').trim() || '내 스마트폰 음악';
      if (!Array.isArray(state.nativeTracks)) state.nativeTracks = [];
      state.nativeTracks = state.nativeTracks.filter((t) => t.id !== trackKey);
      state.nativeTracks.unshift({
        id: trackKey,
        name: cleanName,
        sizeLabel: '기기 파일 (네이티브)'
      });
      const toneValue = `custom:${trackKey}`;
      if (ctx !== 'editor') {
        state.settings.defaultRingtone = toneValue;
      }
      saveState();
      refreshDeviceTracks();
      if (ctx === 'editor') {
        populateRingtoneSelect(toneValue);
        showToast(`"${cleanName}" 음악을 알람음으로 선택했습니다.`);
      } else {
        renderSettings();
        showToast(`"${cleanName}" 음악을 기본 알람음으로 추가했습니다.`);
      }
    };
    window.onWakeSpeakNativePermissionsChanged = () => {
      renderNativePermissionBanner();
    };

    registerServiceWorker();
    syncNativeAlarms();
    renderNativePermissionBanner();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
