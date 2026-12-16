(function (global) {
  'use strict';

  const RINGTONES = [
    { id: 'galaxy-morning', label: 'Galaxy Morning', desc: '맑고 점진적으로 커지는 모닝 차임' },
    { id: 'sharp-pulse', label: 'Sharp Pulse', desc: '즉각 깨워주는 리드미컬 전자 펄스' },
    { id: 'urgent-siren', label: 'Urgent Siren', desc: '절대 못 무시하는 긴급 듀얼 톤' },
    { id: 'soft-chime', label: 'Soft Chime', desc: '부드러운 화음과 은은한 상승 멜로디' }
  ];

  const VIBRATION_PATTERNS = {
    off: [],
    basic: [400, 300],
    heartbeat: [180, 120, 260, 500],
    ticktock: [100, 160, 100, 160, 100, 400],
    zigzag: [240, 100, 120, 100, 360, 260]
  };

  let audioCtx = null;
  let alarmInterval = null;
  let timerInterval = null;
  let activeGain = null;
  let isPlaying = false;
  let isTimerPlaying = false;
  let isMuted = false;
  let stepIndex = 0;
  let startTimeMs = 0;
  let currentToneId = 'galaxy-morning';
  let currentEscalation = true;
  let currentVolume = 0.85;
  let vibrateTimer = null;

  function ensureContext() {
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playNote(freq, duration, type, volume, delaySec) {
    const ctx = ensureContext();
    if (!ctx || isMuted) return;

    const now = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const targetVol = Math.max(0.001, Math.min(0.45, volume || 0.14));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(targetVol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.06, duration));

    osc.connect(gain);
    gain.connect(activeGain || ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  function getEscalatedMultiplier() {
    const base = Math.max(0.1, Math.min(1.0, currentVolume));
    if (!currentEscalation) return base;
    const elapsedSec = Math.max(0, (Date.now() - startTimeMs) / 1000);
    return base * Math.min(1.65, 0.55 + elapsedSec * 0.032);
  }

  function tickPattern() {
    if (!isPlaying) return;
    const mult = getEscalatedMultiplier();

    if (currentToneId === 'galaxy-morning') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25];
      const f = notes[stepIndex % notes.length];
      playNote(f, 0.36, 'triangle', 0.12 * mult, 0);
      if (stepIndex % 2 === 0) {
        playNote(f / 2, 0.45, 'sine', 0.07 * mult, 0);
      }
      if (stepIndex % 6 === 3) {
        playNote(1318.5, 0.35, 'sine', 0.09 * mult, 0.14);
      }
    } else if (currentToneId === 'sharp-pulse') {
      const pulseFreq = stepIndex % 2 === 0 ? 880 : 1174.66;
      playNote(pulseFreq, 0.14, 'square', 0.065 * mult, 0);
      playNote(pulseFreq, 0.14, 'square', 0.065 * mult, 0.22);
    } else if (currentToneId === 'urgent-siren') {
      const high = stepIndex % 2 === 0;
      playNote(high ? 980 : 720, 0.34, 'sawtooth', 0.07 * mult, 0);
      playNote(high ? 1470 : 1080, 0.3, 'triangle', 0.055 * mult, 0.06);
    } else {
      const chord = [
        [440, 554.37, 659.25],
        [392, 493.88, 587.33],
        [523.25, 659.25, 783.99]
      ][stepIndex % 3];
      chord.forEach((f, idx) => {
        playNote(f, 0.58, 'sine', 0.065 * mult, idx * 0.09);
      });
    }

    stepIndex += 1;
  }

  function startVibration(patternId) {
    stopVibration();
    if (!patternId || patternId === 'off' || typeof navigator === 'undefined' || !navigator.vibrate) return;
    const seq = VIBRATION_PATTERNS[patternId] || VIBRATION_PATTERNS.basic;
    if (!seq.length) return;
    try {
      navigator.vibrate(seq);
      const totalMs = seq.reduce((s, n) => s + n, 0) + 120;
      vibrateTimer = global.setInterval(() => {
        try {
          navigator.vibrate(seq);
        } catch (_e) {
          // Ignore
        }
      }, totalMs);
    } catch (_e) {
      // Ignore unsupported vibration
    }
  }

  function stopVibration() {
    if (vibrateTimer) {
      global.clearInterval(vibrateTimer);
      vibrateTimer = null;
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(0);
      } catch (_e) {
        // Ignore
      }
    }
  }

  function startAlarm(toneId, escalate, volumePct, vibratePattern) {
    stopAlarm();
    const ctx = ensureContext();
    if (!ctx) return;

    currentToneId = toneId || 'galaxy-morning';
    currentEscalation = escalate !== false;
    currentVolume = typeof volumePct === 'number' ? Math.max(0.05, Math.min(1, volumePct / 100)) : 0.85;
    isPlaying = true;
    stepIndex = 0;
    startTimeMs = Date.now();

    activeGain = ctx.createGain();
    activeGain.gain.setValueAtTime(1, ctx.currentTime);
    activeGain.connect(ctx.destination);

    const intervalMs =
      currentToneId === 'sharp-pulse'
        ? 560
        : currentToneId === 'urgent-siren'
          ? 420
          : currentToneId === 'soft-chime'
            ? 900
            : 460;

    tickPattern();
    alarmInterval = global.setInterval(tickPattern, intervalMs);
    if (vibratePattern && vibratePattern !== 'off') {
      startVibration(vibratePattern);
    }
  }

  function stopAlarm() {
    isPlaying = false;
    if (alarmInterval) {
      global.clearInterval(alarmInterval);
      alarmInterval = null;
    }
    stopVibration();
    if (activeGain && audioCtx) {
      try {
        activeGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.04);
      } catch (_e) {
        // Ignore teardown race
      }
      activeGain = null;
    }
  }

  function startTimerRing(toneId) {
    stopTimerRing();
    const ctx = ensureContext();
    if (!ctx) return;
    isTimerPlaying = true;
    let tStep = 0;

    const ringBurst = () => {
      if (!isTimerPlaying) return;
      const savedMuted = isMuted;
      isMuted = false;
      if (toneId === 'sharp-pulse') {
        playNote(1046.5, 0.14, 'square', 0.07, 0);
        playNote(1318.5, 0.14, 'square', 0.07, 0.18);
      } else if (toneId === 'urgent-siren') {
        playNote(tStep % 2 === 0 ? 960 : 760, 0.28, 'triangle', 0.11, 0);
      } else {
        playNote(783.99, 0.2, 'sine', 0.13, 0);
        playNote(1046.5, 0.24, 'sine', 0.13, 0.16);
        playNote(1318.5, 0.36, 'triangle', 0.12, 0.32);
      }
      isMuted = savedMuted;
      tStep += 1;
    };

    ringBurst();
    timerInterval = global.setInterval(ringBurst, 1250);
    startVibration('basic');
  }

  function stopTimerRing() {
    isTimerPlaying = false;
    if (timerInterval) {
      global.clearInterval(timerInterval);
      timerInterval = null;
    }
    stopVibration();
  }

  function previewTone(toneId) {
    const prevMuted = isMuted;
    isMuted = false;
    const prevTone = currentToneId;
    const prevEsc = currentEscalation;
    startAlarm(toneId, false);
    global.setTimeout(() => {
      stopAlarm();
      currentToneId = prevTone;
      currentEscalation = prevEsc;
      isMuted = prevMuted;
    }, 1500);
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
  }

  function getMuted() {
    return isMuted;
  }

  function getVolumeLevel() {
    if (!isPlaying) return 0;
    return Math.min(100, Math.round((getEscalatedMultiplier() / 1.65) * 100));
  }

  function playSuccessChime() {
    const prevMuted = isMuted;
    isMuted = false;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      playNote(f, 0.36, 'triangle', 0.14, idx * 0.085);
    });
    isMuted = prevMuted;
  }

  function playRetryBeep() {
    if (isMuted) return;
    playNote(310, 0.16, 'sawtooth', 0.075, 0);
    playNote(245, 0.22, 'sawtooth', 0.075, 0.14);
  }

  function speakQuestion(text, onState) {
    if (!('speechSynthesis' in global)) {
      if (onState) onState('unsupported');
      return false;
    }
    try {
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.94;
      utter.pitch = 1.0;

      const voices = global.speechSynthesis.getVoices() || [];
      const enVoice =
        voices.find((v) => v.lang === 'en-US' && /Google|Natural|Samantha|Aria/i.test(v.name)) ||
        voices.find((v) => v.lang && v.lang.startsWith('en'));
      if (enVoice) utter.voice = enVoice;

      if (onState) onState('speaking');
      utter.onend = () => {
        if (onState) onState('idle');
      };
      utter.onerror = () => {
        if (onState) onState('idle');
      };
      global.speechSynthesis.speak(utter);
      return true;
    } catch (_e) {
      if (onState) onState('idle');
      return false;
    }
  }

  function stopSpeaking() {
    if ('speechSynthesis' in global) {
      try {
        global.speechSynthesis.cancel();
      } catch (_e) {
        // Ignore
      }
    }
  }

  global.WakeSpeakAudio = {
    RINGTONES,
    VIBRATION_PATTERNS,
    startAlarm,
    stopAlarm,
    startTimerRing,
    stopTimerRing,
    startVibration,
    stopVibration,
    previewTone,
    setMuted,
    getMuted,
    getVolumeLevel,
    playSuccessChime,
    playRetryBeep,
    speakQuestion,
    stopSpeaking,
    ensureContext
  };
})(window);
