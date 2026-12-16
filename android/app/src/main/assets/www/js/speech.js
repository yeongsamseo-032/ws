(function (global) {
  'use strict';

  const SpeechRecognitionCtor = global.SpeechRecognition || global.webkitSpeechRecognition || null;

  const NUMBER_WORDS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90
  };

  function isSupported() {
    return Boolean(SpeechRecognitionCtor);
  }

  function isSecureOriginForMic() {
    return (
      global.location.protocol === 'https:' ||
      global.location.hostname === 'localhost' ||
      global.location.hostname === '127.0.0.1'
    );
  }

  function wordsToNumberString(text) {
    const tokens = text.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return null;
    let total = 0;
    let current = 0;
    let matchedAny = false;

    for (const token of tokens) {
      if (token === 'and' || token === 'a') {
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, token)) {
        current += NUMBER_WORDS[token];
        matchedAny = true;
      } else if (token === 'hundred') {
        current = (current === 0 ? 1 : current) * 100;
        matchedAny = true;
      } else if (token === 'thousand') {
        current = (current === 0 ? 1 : current) * 1000;
        total += current;
        current = 0;
        matchedAny = true;
      } else {
        return null;
      }
    }
    return matchedAny ? String(total + current) : null;
  }

  function normalizeText(input) {
    let text = String(input || '')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/-/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    text = text
      .replace(/^(um+|uh+|ah+|well|so|it is|its|that is|thats|the answer is|answer is|my answer is|i think|i say|say)\s+/g, '')
      .trim();

    const numStr = wordsToNumberString(text);
    if (numStr !== null) {
      return numStr;
    }

    text = text.replace(/^(a|an|the)\s+/, '').trim();
    return text;
  }

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function similarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    return Math.max(0, 1 - levenshtein(a, b) / maxLen);
  }

  function evaluateAnswer(spokenCandidates, acceptedAnswers, sensitivity) {
    const thresholds = {
      lenient: 0.66,
      normal: 0.78,
      strict: 0.90
    };
    const threshold = thresholds[sensitivity] || thresholds.normal;
    const candidates = Array.isArray(spokenCandidates) ? spokenCandidates : [spokenCandidates];
    const normalizedAccepted = (acceptedAnswers || []).map((a) => ({
      raw: a,
      norm: normalizeText(a)
    }));

    let bestScore = 0;
    let bestSpoken = String(candidates[0] || '');
    let bestExpected = normalizedAccepted[0] ? normalizedAccepted[0].raw : '';

    for (const rawCandidate of candidates) {
      const candNorm = normalizeText(rawCandidate);
      if (!candNorm) continue;

      // Also check number extraction within sentence (e.g., "the answer is 15")
      const digitsOnly = candNorm.match(/\b\d+\b/);

      for (const acc of normalizedAccepted) {
        if (!acc.norm) continue;
        let score = similarity(candNorm, acc.norm);

        // Exact word or phrase match inside a slightly longer spoken sentence
        const candWords = candNorm.split(' ');
        if (score < 0.95 && candWords.length > 1 && candWords.includes(acc.norm)) {
          score = 0.96;
        } else if (score < 0.95 && acc.norm.includes(' ') && candNorm.includes(acc.norm)) {
          score = 0.96;
        }
        if (digitsOnly && digitsOnly[0] === acc.norm) {
          score = 1;
        }

        if (score > bestScore) {
          bestScore = score;
          bestSpoken = String(rawCandidate);
          bestExpected = acc.raw;
        }
      }
    }

    return {
      isCorrect: bestScore >= threshold,
      score: Math.round(bestScore * 100),
      threshold: Math.round(threshold * 100),
      matchedText: bestSpoken,
      expected: bestExpected
    };
  }

  function createRecognizer(handlers) {
    if (!SpeechRecognitionCtor) return null;

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;
    recognition.continuous = false;

    let active = false;

    recognition.onstart = () => {
      active = true;
      if (handlers.onStart) handlers.onStart();
    };

    recognition.onresult = (event) => {
      let interim = '';
      const finals = [];

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          for (let j = 0; j < result.length; j++) {
            finals.push(result[j].transcript);
          }
        } else {
          interim += result[0].transcript;
        }
      }

      if (interim && handlers.onInterim) {
        handlers.onInterim(interim.trim());
      }
      if (finals.length > 0 && handlers.onFinal) {
        handlers.onFinal(finals);
      }
    };

    recognition.onerror = (event) => {
      active = false;
      if (handlers.onError) handlers.onError(event.error || 'unknown');
    };

    recognition.onend = () => {
      active = false;
      if (handlers.onEnd) handlers.onEnd();
    };

    return {
      start() {
        if (active) return;
        try {
          recognition.start();
        } catch (_e) {
          if (handlers.onError) handlers.onError('start-failed');
        }
      },
      stop() {
        if (!active) return;
        try {
          recognition.stop();
        } catch (_e) {
          // Ignore
        }
      },
      abort() {
        try {
          recognition.abort();
        } catch (_e) {
          // Ignore
        }
        active = false;
      },
      isActive() {
        return active;
      }
    };
  }

  global.WakeSpeakSpeech = {
    isSupported,
    isSecureOriginForMic,
    normalizeText,
    evaluateAnswer,
    createRecognizer
  };
})(window);
