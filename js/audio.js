(function (global) {
  'use strict';

  const RINGTONES = [
    { id: 'galaxy-morning', label: 'Galaxy Morning', desc: '맑고 선명하게 깨우는 모닝 차임' },
    { id: 'sharp-pulse', label: 'Sharp Pulse', desc: '즉각 깨워주는 리드미컬 전자 펄스' },
    { id: 'urgent-siren', label: 'Urgent Siren', desc: '절대 못 무시하는 긴급 듀얼 톤' },
    { id: 'soft-chime', label: 'Soft Chime', desc: '풍부한 화음과 상승 멜로디' }
  ];

  const VIBRATION_PATTERNS = {
    off: [],
    basic: [400, 300],
    heartbeat: [180, 120, 260, 500],
    ticktock: [100, 160, 100, 160, 100, 400],
    zigzag: [240, 100, 120, 100, 360, 260]
  };

  let audioCtx = null;
  let masterChain = null; // DynamicsCompressor + GainNode for safe max loudness
  let activeGain = null;
  let alarmInterval = null;
  let timerInterval = null;
  let vibrateTimer = null;
  let previewTimer = null;

  // Custom local music playback state
  let customAudioEl = null;
  let customAudioUrl = null;
  let customSourceNode = null;
  let customBoostGain = null;

  let isPlaying = false;
  let isTimerPlaying = false;
  let isMuted = false;
  let stepIndex = 0;
  let startTimeMs = 0;
  let currentToneId = 'galaxy-morning';
  let forceMaxVolume = true;
  let currentVolume = 1.0;

  function isContextBlockedState(ctx) {
    return Boolean(ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted'));
  }

  function ensureContext() {
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (isContextBlockedState(audioCtx)) {
      audioCtx.resume().catch(() => {});
    }
    if (!masterChain) {
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-10, audioCtx.currentTime);
      compressor.knee.setValueAtTime(16, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(8, audioCtx.currentTime);
      compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
      compressor.release.setValueAtTime(0.18, audioCtx.currentTime);

      const masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(1.0, audioCtx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(audioCtx.destination);
      masterChain = { input: compressor, output: masterGain };
    }
    return audioCtx;
  }

  function playNote(freq, duration, type, volume, delaySec) {
    const ctx = ensureContext();
    if (!ctx || isMuted || isContextBlockedState(ctx)) return;

    const now = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const targetVol = Math.max(0.001, Math.min(0.85, volume || 0.45));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(targetVol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.06, duration));

    osc.connect(gain);
    gain.connect(activeGain || (masterChain ? masterChain.input : ctx.destination));

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  function unlockAudio() {
    const ctx = ensureContext();
    if (!ctx) return;
    if (isContextBlockedState(ctx)) {
      ctx.resume().catch(() => {});
    }
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (_e) {
      // Ignore
    }
    if (isPlaying && !isMuted && customAudioEl && customAudioEl.paused) {
      customAudioEl.play().catch(() => {});
    }
  }

  function getAudioState() {
    if (!audioCtx) return 'uninitialized';
    return audioCtx.state || 'unknown';
  }

  function isAudioBlocked() {
    return isContextBlockedState(audioCtx);
  }

  function getOutputGainLevel() {
    if (forceMaxVolume) return 1.0;
    return Math.max(0.1, Math.min(1.0, currentVolume));
  }

  function tickPattern() {
    if (!isPlaying) return;
    const mult = getOutputGainLevel();

    if (currentToneId === 'galaxy-morning') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25];
      const f = notes[stepIndex % notes.length];
      playNote(f, 0.36, 'triangle', 0.42 * mult, 0);
      if (stepIndex % 2 === 0) {
        playNote(f / 2, 0.45, 'sine', 0.24 * mult, 0);
      }
      if (stepIndex % 6 === 3) {
        playNote(1318.5, 0.35, 'sine', 0.32 * mult, 0.14);
      }
    } else if (currentToneId === 'sharp-pulse') {
      const pulseFreq = stepIndex % 2 === 0 ? 880 : 1174.66;
      playNote(pulseFreq, 0.14, 'square', 0.24 * mult, 0);
      playNote(pulseFreq, 0.14, 'square', 0.24 * mult, 0.22);
    } else if (currentToneId === 'urgent-siren') {
      const high = stepIndex % 2 === 0;
      playNote(high ? 980 : 720, 0.34, 'sawtooth', 0.24 * mult, 0);
      playNote(high ? 1470 : 1080, 0.3, 'triangle', 0.2 * mult, 0.06);
    } else {
      const chord = [
        [440, 554.37, 659.25],
        [392, 493.88, 587.33],
        [523.25, 659.25, 783.99]
      ][stepIndex % 3];
      chord.forEach((f, idx) => {
        playNote(f, 0.58, 'sine', 0.24 * mult, idx * 0.09);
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

  function cleanupCustomAudio() {
    if (customAudioEl) {
      try {
        customAudioEl.pause();
        customAudioEl.currentTime = 0;
        customAudioEl.src = '';
      } catch (_e) {
        // Ignore
      }
      customAudioEl = null;
    }
    if (customSourceNode) {
      try {
        customSourceNode.disconnect();
      } catch (_e) {
        // Ignore
      }
      customSourceNode = null;
    }
    if (customBoostGain) {
      try {
        customBoostGain.disconnect();
      } catch (_e) {
        // Ignore
      }
      customBoostGain = null;
    }
    if (customAudioUrl) {
      try {
        URL.revokeObjectURL(customAudioUrl);
      } catch (_e) {
        // Ignore
      }
      customAudioUrl = null;
    }
  }

  function startCustomBlobLoop(blob, maxVol) {
    cleanupCustomAudio();
    const ctx = ensureContext();
    customAudioUrl = URL.createObjectURL(blob);
    const el = new Audio(customAudioUrl);
    el.loop = true;
    el.volume = 1.0; // Always full HTMLMediaElement output
    el.muted = isMuted;
    customAudioEl = el;

    // Only route through Web Audio boost graph when AudioContext is actively running;
    // routing through a suspended/interrupted context silences HTMLAudio even when play() resolves.
    if (ctx && ctx.state === 'running' && masterChain) {
      try {
        const srcNode = ctx.createMediaElementSource(el);
        const boost = ctx.createGain();
        // Push through dynamics compressor for clear maximum loudness
        boost.gain.setValueAtTime(maxVol ? 1.35 : 1.0, ctx.currentTime);
        srcNode.connect(boost);
        boost.connect(masterChain.input);
        customSourceNode = srcNode;
        customBoostGain = boost;
      } catch (_e) {
        // Fallback direct Audio playback if createMediaElementSource fails
      }
    }

    return el.play();
  }

  function startSynthLoop(toneId) {
    const ctx = ensureContext();
    if (!ctx) return;

    currentToneId = toneId || 'galaxy-morning';
    activeGain = ctx.createGain();
    activeGain.gain.setValueAtTime(1.0, ctx.currentTime);
    activeGain.connect(masterChain ? masterChain.input : ctx.destination);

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
  }

  function startAlarm(toneId, forceMax, vibratePattern, customBlob, onBlocked) {
    stopAlarm();
    forceMaxVolume = forceMax !== false;
    currentVolume = 1.0;
    isPlaying = true;
    stepIndex = 0;
    startTimeMs = Date.now();

    const scheduleBlockedCheck = () => {
      if (isContextBlockedState(audioCtx)) {
        audioCtx.resume().catch(() => {});
        global.setTimeout(() => {
          if (isPlaying && !isMuted && isContextBlockedState(audioCtx) && typeof onBlocked === 'function') {
            onBlocked('autoplay-blocked');
          }
        }, 350);
      }
    };

    if (customBlob) {
      startCustomBlobLoop(customBlob, forceMaxVolume).catch((err) => {
        if (!isPlaying) return;
        if (err && err.name === 'NotAllowedError') {
          if (typeof onBlocked === 'function') onBlocked('autoplay-blocked');
          return;
        }
        cleanupCustomAudio();
        startSynthLoop(toneId || 'galaxy-morning');
        scheduleBlockedCheck();
      });
    } else {
      startSynthLoop(toneId || 'galaxy-morning');
      scheduleBlockedCheck();
    }

    if (vibratePattern && vibratePattern !== 'off') {
      startVibration(vibratePattern);
    }
  }

  function stopAlarm() {
    isPlaying = false;
    if (previewTimer) {
      global.clearTimeout(previewTimer);
      previewTimer = null;
    }
    if (alarmInterval) {
      global.clearInterval(alarmInterval);
      alarmInterval = null;
    }
    cleanupCustomAudio();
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
        playNote(1046.5, 0.14, 'square', 0.25, 0);
        playNote(1318.5, 0.14, 'square', 0.25, 0.18);
      } else if (toneId === 'urgent-siren') {
        playNote(tStep % 2 === 0 ? 960 : 760, 0.28, 'triangle', 0.34, 0);
      } else {
        playNote(783.99, 0.2, 'sine', 0.38, 0);
        playNote(1046.5, 0.24, 'sine', 0.4, 0.16);
        playNote(1318.5, 0.36, 'triangle', 0.38, 0.32);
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

  function previewTone(toneId, customBlob) {
    const prevMuted = isMuted;
    isMuted = false;
    const prevTone = currentToneId;
    startAlarm(toneId, true, 'off', customBlob);
    previewTimer = global.setTimeout(() => {
      previewTimer = null;
      stopAlarm();
      currentToneId = prevTone;
      isMuted = prevMuted;
    }, customBlob ? 3000 : 1500);
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    if (customAudioEl) {
      customAudioEl.muted = isMuted;
    }
  }

  function getMuted() {
    return isMuted;
  }

  function getVolumeLevel() {
    if (!isPlaying) return 0;
    return isMuted ? 0 : 100;
  }

  function playSuccessChime() {
    const prevMuted = isMuted;
    isMuted = false;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      playNote(f, 0.36, 'triangle', 0.28, idx * 0.085);
    });
    isMuted = prevMuted;
  }

  function playRetryBeep() {
    if (isMuted) return;
    playNote(310, 0.16, 'sawtooth', 0.16, 0);
    playNote(245, 0.22, 'sawtooth', 0.16, 0.14);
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
      utter.volume = 1.0; // Max TTS loudness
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
    unlockAudio,
    getAudioState,
    isAudioBlocked,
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
