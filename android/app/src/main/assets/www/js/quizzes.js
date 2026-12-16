(function (global) {
  'use strict';

  const CATEGORIES = [
    {
      id: 'all',
      label: '전체 랜덤',
      labelEn: 'Mixed',
      color: '#5B6CFF',
      description: '모든 카테고리의 영어 퀴즈를 무작위로 출제합니다.'
    },
    {
      id: 'daily',
      label: '일상 회화',
      labelEn: 'Daily English',
      color: '#38BDF8',
      description: '자연스러운 생활 영어 표현과 반의어·응답 퀴즈'
    },
    {
      id: 'vocab',
      label: '필수 영단어',
      labelEn: 'Essential Vocab',
      color: '#5B6CFF',
      description: '핵심 영단어 뜻·유의어·반의어를 말로 맞히기'
    },
    {
      id: 'toeic',
      label: '비즈니스·토익',
      labelEn: 'TOEIC & Biz',
      color: '#FF8A5B',
      description: '출근 전 두뇌를 깨우는 실무·토익 필수 어휘'
    },
    {
      id: 'math',
      label: '영어 수학',
      labelEn: 'Math English',
      color: '#22C55E',
      description: '영어로 출제되는 암산 문제를 영어로 답하기'
    },
    {
      id: 'trivia',
      label: '상식 퀴즈',
      labelEn: 'Quick Trivia',
      color: '#A78BFA',
      description: '재미있게 잠을 깨는 글로벌 기본 상식'
    }
  ];

  const DIFFICULTIES = {
    easy: { id: 'easy', label: '초급', labelEn: 'Easy', color: '#22C55E' },
    medium: { id: 'medium', label: '중급', labelEn: 'Medium', color: '#38BDF8' },
    hard: { id: 'hard', label: '고급', labelEn: 'Hard', color: '#FF8A5B' }
  };

  const BUILTIN_QUIZZES = [
    // Daily English
    {
      id: 'd1',
      category: 'daily',
      difficulty: 'easy',
      question: "What is the opposite of 'hot'?",
      answers: ['cold', 'chilly', 'cool', 'freezing'],
      displayAnswer: 'cold',
      hintKo: "'뜨거운'의 반대말입니다.",
      hintEn: "Starts with 'c' (4 letters)",
      example: "It's a cold morning, so grab your jacket."
    },
    {
      id: 'd2',
      category: 'daily',
      difficulty: 'easy',
      question: "What do you say when someone says 'Thank you'?",
      answers: ["you're welcome", 'you are welcome', 'no problem', 'my pleasure', 'anytime'],
      displayAnswer: "you're welcome",
      hintKo: "'천만에요'를 영어로 말해보세요.",
      hintEn: "Starts with 'y' (2 words)",
      example: "Thanks for waking me up! — You're welcome."
    },
    {
      id: 'd3',
      category: 'daily',
      difficulty: 'easy',
      question: 'Which meal do you eat in the morning?',
      answers: ['breakfast'],
      displayAnswer: 'breakfast',
      hintKo: "아침 식사를 뜻하는 영어 단어입니다.",
      hintEn: "Starts with 'b' (9 letters)",
      example: 'A quick breakfast helps boost your morning energy.'
    },
    {
      id: 'd4',
      category: 'daily',
      difficulty: 'medium',
      question: "What is the opposite of 'ancient'?",
      answers: ['modern', 'new', 'contemporary', 'recent'],
      displayAnswer: 'modern',
      hintKo: "'고대의, 오래된'의 반대말 (현대의).",
      hintEn: "Starts with 'm' (6 letters)",
      example: 'Seoul blends ancient palaces with modern skyscrapers.'
    },
    {
      id: 'd5',
      category: 'daily',
      difficulty: 'medium',
      question: 'What do you call a person who cuts your hair?',
      answers: ['hairdresser', 'barber', 'hairstylist', 'stylist'],
      displayAnswer: 'barber',
      hintKo: "미용사 또는 이발사.",
      hintEn: "Starts with 'b' or 'h'",
      example: 'I booked an appointment with the barber after work.'
    },
    {
      id: 'd6',
      category: 'daily',
      difficulty: 'hard',
      question: "Complete the idiom: 'Break a ____' means good luck.",
      answers: ['leg'],
      displayAnswer: 'leg',
      hintKo: "공연 전 행운을 빌 때 쓰는 관용구의 신체 부위.",
      hintEn: "Starts with 'l' (3 letters)",
      example: 'Break a leg on your presentation today!'
    },
    {
      id: 'd7',
      category: 'daily',
      difficulty: 'medium',
      question: "What is the past tense of 'go'?",
      answers: ['went'],
      displayAnswer: 'went',
      hintKo: "go의 과거형입니다.",
      hintEn: "Starts with 'w' (4 letters)",
      example: 'I went to bed early last night.'
    },
    {
      id: 'd8',
      category: 'daily',
      difficulty: 'hard',
      question: "Complete the idiom: 'Once in a ____ moon.'",
      answers: ['blue'],
      displayAnswer: 'blue',
      hintKo: "'아주 드물게'를 뜻하는 색깔 단어.",
      hintEn: "Starts with 'b' (4 letters)",
      example: 'He oversleeps once in a blue moon.'
    },

    // Essential Vocab
    {
      id: 'v1',
      category: 'vocab',
      difficulty: 'easy',
      question: "What is the synonym of 'happy'?",
      answers: ['glad', 'joyful', 'cheerful', 'delighted', 'pleased'],
      displayAnswer: 'glad',
      hintKo: "'기쁜, 행복한'과 비슷한 뜻의 단어.",
      hintEn: "Starts with 'g' or 'j'",
      example: "I'm glad to see the sun shining today."
    },
    {
      id: 'v2',
      category: 'vocab',
      difficulty: 'easy',
      question: "What is the opposite of 'early'?",
      answers: ['late', 'tardy', 'delayed'],
      displayAnswer: 'late',
      hintKo: "'이른'의 반대말 (늦은).",
      hintEn: "Starts with 'l' (4 letters)",
      example: 'Wake up now so you are not late!'
    },
    {
      id: 'v3',
      category: 'vocab',
      difficulty: 'easy',
      question: "How do you say '약속' or '예약' starting with A?",
      answers: ['appointment'],
      displayAnswer: 'appointment',
      hintKo: "병원·미팅 등의 예약.",
      hintEn: "Starts with 'a' (11 letters)",
      example: 'I have a dental appointment at ten.'
    },
    {
      id: 'v4',
      category: 'vocab',
      difficulty: 'medium',
      question: "Which word means 'easy to remember' or 'hard to forget'?",
      answers: ['memorable', 'unforgettable', 'catchy'],
      displayAnswer: 'memorable',
      hintKo: "기억에 남는, 잊지 못할.",
      hintEn: "Starts with 'm' or 'u'",
      example: 'It was a truly memorable trip to Busan.'
    },
    {
      id: 'v5',
      category: 'vocab',
      difficulty: 'medium',
      question: "What is the opposite of 'borrow'?",
      answers: ['lend', 'loan'],
      displayAnswer: 'lend',
      hintKo: "'빌리다'의 반대말 ('빌려주다').",
      hintEn: "Starts with 'l' (4 letters)",
      example: 'Could you lend me your charger for a minute?'
    },
    {
      id: 'v6',
      category: 'vocab',
      difficulty: 'hard',
      question: "What adjective means 'present everywhere at the same time'?",
      answers: ['ubiquitous'],
      displayAnswer: 'ubiquitous',
      hintKo: "어디에나 존재하는 (유비쿼터스).",
      hintEn: "Starts with 'u' (10 letters)",
      example: 'Smartphones have become ubiquitous in daily life.'
    },
    {
      id: 'v7',
      category: 'vocab',
      difficulty: 'hard',
      question: "What is a synonym for 'essential' or 'very important'?",
      answers: ['crucial', 'vital', 'necessary', 'critical', 'essential'],
      displayAnswer: 'crucial',
      hintKo: "결정적인, 매우 중요한.",
      hintEn: "Starts with 'c' or 'v'",
      example: 'Consistent sleep is crucial for sharp focus.'
    },
    {
      id: 'v8',
      category: 'vocab',
      difficulty: 'medium',
      question: "What is the noun form of the verb 'decide'?",
      answers: ['decision'],
      displayAnswer: 'decision',
      hintKo: "'결정하다'의 명사형 ('결정').",
      hintEn: "Starts with 'd' (8 letters)",
      example: 'Waking up on time is a great daily decision.'
    },

    // TOEIC & Business
    {
      id: 't1',
      category: 'toeic',
      difficulty: 'easy',
      question: "What word means the final date to finish a task?",
      answers: ['deadline', 'due date'],
      displayAnswer: 'deadline',
      hintKo: "마감 기한.",
      hintEn: "Starts with 'd' (8 letters)",
      example: 'The project deadline is this Friday at 5 PM.'
    },
    {
      id: 't2',
      category: 'toeic',
      difficulty: 'easy',
      question: "What do you call a list of topics for a meeting?",
      answers: ['agenda', 'schedule'],
      displayAnswer: 'agenda',
      hintKo: "회의 안건, 의제.",
      hintEn: "Starts with 'a' (6 letters)",
      example: 'Let us review the first item on the agenda.'
    },
    {
      id: 't3',
      category: 'toeic',
      difficulty: 'medium',
      question: "Which verb means 'to delay a meeting to a later time'?",
      answers: ['postpone', 'reschedule', 'delay', 'defer'],
      displayAnswer: 'postpone',
      hintKo: "연기하다, 미루다.",
      hintEn: "Starts with 'p' or 'r'",
      example: 'We had to postpone the launch until next week.'
    },
    {
      id: 't4',
      category: 'toeic',
      difficulty: 'medium',
      question: "What noun means 'money paid back after returning an item'?",
      answers: ['refund', 'reimbursement'],
      displayAnswer: 'refund',
      hintKo: "환불.",
      hintEn: "Starts with 'r' (6 letters)",
      example: 'Customers can request a full refund within 14 days.'
    },
    {
      id: 't5',
      category: 'toeic',
      difficulty: 'medium',
      question: "What word means 'working together with others'?",
      answers: ['collaboration', 'teamwork', 'cooperation'],
      displayAnswer: 'collaboration',
      hintKo: "협업, 공동 작업.",
      hintEn: "Starts with 'c' or 't'",
      example: 'Strong collaboration made this demo possible.'
    },
    {
      id: 't6',
      category: 'toeic',
      difficulty: 'hard',
      question: "Which verb means 'to pay back an employee for work expenses'?",
      answers: ['reimburse', 'compensate'],
      displayAnswer: 'reimburse',
      hintKo: "비용을 변제/환급해 주다.",
      hintEn: "Starts with 'r' (9 letters)",
      example: 'The company will reimburse your travel costs.'
    },
    {
      id: 't7',
      category: 'toeic',
      difficulty: 'hard',
      question: "What adjective describes a contract that is 'legally required'?",
      answers: ['mandatory', 'binding', 'compulsory', 'obligatory'],
      displayAnswer: 'mandatory',
      hintKo: "의무적인, 필수적인.",
      hintEn: "Starts with 'm' (9 letters)",
      example: 'Security training is mandatory for every member.'
    },

    // Math English
    {
      id: 'm1',
      category: 'math',
      difficulty: 'easy',
      question: 'What is seven plus eight?',
      answers: ['15', 'fifteen'],
      displayAnswer: 'fifteen',
      hintKo: '7 + 8 의 값을 영어로 말하세요.',
      hintEn: "Number word starting with 'f'",
      example: 'Seven plus eight equals fifteen.'
    },
    {
      id: 'm2',
      category: 'math',
      difficulty: 'easy',
      question: 'What is twenty minus six?',
      answers: ['14', 'fourteen'],
      displayAnswer: 'fourteen',
      hintKo: '20 - 6 의 값을 영어로 말하세요.',
      hintEn: "Number word starting with 'f'",
      example: 'Twenty minus six is fourteen.'
    },
    {
      id: 'm3',
      category: 'math',
      difficulty: 'medium',
      question: 'What is nine times six?',
      answers: ['54', 'fifty four', 'fifty-four'],
      displayAnswer: 'fifty-four',
      hintKo: '9 × 6 의 값을 영어로 말하세요.',
      hintEn: "Number in the fifties",
      example: 'Nine times six equals fifty-four.'
    },
    {
      id: 'm4',
      category: 'math',
      difficulty: 'medium',
      question: 'What is half of eighty-four?',
      answers: ['42', 'forty two', 'forty-two'],
      displayAnswer: 'forty-two',
      hintKo: '84의 절반을 영어로 말하세요.',
      hintEn: "Number in the forties",
      example: 'Half of eighty-four is forty-two.'
    },
    {
      id: 'm5',
      category: 'math',
      difficulty: 'hard',
      question: 'What is twelve times twelve?',
      answers: ['144', 'one hundred forty four', 'one hundred and forty four', 'a hundred forty four'],
      displayAnswer: '144',
      hintKo: '12 × 12 의 값을 영어로 말하세요.',
      hintEn: "Three-digit number starting with 'o'",
      example: 'Twelve squared is one hundred forty-four.'
    },
    {
      id: 'm6',
      category: 'math',
      difficulty: 'hard',
      question: 'What is the square root of eighty-one?',
      answers: ['9', 'nine'],
      displayAnswer: 'nine',
      hintKo: '√81 의 값을 영어로 말하세요.',
      hintEn: "Single-digit number starting with 'n'",
      example: 'The square root of eighty-one is nine.'
    },
    {
      id: 'm7',
      category: 'math',
      difficulty: 'easy',
      question: 'How many minutes are in one hour?',
      answers: ['60', 'sixty'],
      displayAnswer: 'sixty',
      hintKo: '1시간은 몇 분일까요?',
      hintEn: "Starts with 's'",
      example: 'There are sixty minutes in one hour.'
    },

    // Quick Trivia
    {
      id: 'q1',
      category: 'trivia',
      difficulty: 'easy',
      question: 'What is the capital city of South Korea?',
      answers: ['seoul'],
      displayAnswer: 'Seoul',
      hintKo: '대한민국의 수도입니다.',
      hintEn: "Starts with 'S' (5 letters)",
      example: 'Seoul is known for tech, food, and vibrant culture.'
    },
    {
      id: 'q2',
      category: 'trivia',
      difficulty: 'easy',
      question: 'Which planet is known as the Red Planet?',
      answers: ['mars'],
      displayAnswer: 'Mars',
      hintKo: '붉은 행성이라고 불리는 태양계 행성 (화성).',
      hintEn: "Starts with 'M' (4 letters)",
      example: 'Mars gets its color from iron oxide dust.'
    },
    {
      id: 'q3',
      category: 'trivia',
      difficulty: 'medium',
      question: 'What is the largest ocean on Earth?',
      answers: ['pacific', 'pacific ocean', 'the pacific', 'the pacific ocean'],
      displayAnswer: 'Pacific Ocean',
      hintKo: '지구에서 가장 큰 바다 (태평양).',
      hintEn: "Starts with 'P'",
      example: 'The Pacific Ocean covers nearly a third of Earth.'
    },
    {
      id: 'q4',
      category: 'trivia',
      difficulty: 'medium',
      question: 'What gas do humans breathe in to survive?',
      answers: ['oxygen'],
      displayAnswer: 'oxygen',
      hintKo: '호흡에 필요한 기체 (산소).',
      hintEn: "Starts with 'o' (6 letters)",
      example: 'Deep breaths bring fresh oxygen to your brain.'
    },
    {
      id: 'q5',
      category: 'trivia',
      difficulty: 'hard',
      question: 'What is the chemical symbol for gold?',
      answers: ['au'],
      displayAnswer: 'Au',
      hintKo: '금의 원소기호 (라틴어 aurum 유래).',
      hintEn: 'Two letters starting with A',
      example: 'Au stands for gold on the periodic table.'
    },
    {
      id: 'q6',
      category: 'trivia',
      difficulty: 'easy',
      question: 'How many continents are there on Earth?',
      answers: ['7', 'seven'],
      displayAnswer: 'seven',
      hintKo: '지구의 대륙 수입니다.',
      hintEn: "Starts with 's'",
      example: 'There are seven continents across the globe.'
    }
  ];

  function getCategoryMeta(id) {
    return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
  }

  function getDifficultyMeta(id) {
    return DIFFICULTIES[id] || DIFFICULTIES.medium;
  }

  function getPool(customQuizzes, category, difficulty) {
    const all = BUILTIN_QUIZZES.concat(Array.isArray(customQuizzes) ? customQuizzes : []);
    let filtered = all;
    if (category && category !== 'all') {
      filtered = filtered.filter((q) => q.category === category);
    }
    if (difficulty && difficulty !== 'all') {
      const byDiff = filtered.filter((q) => q.difficulty === difficulty);
      if (byDiff.length > 0) {
        filtered = byDiff;
      }
    }
    return filtered.length > 0 ? filtered : all;
  }

  function pickQuestions(customQuizzes, category, difficulty, count, excludeIds) {
    const pool = getPool(customQuizzes, category, difficulty);
    const excluded = new Set(excludeIds || []);
    const candidates = pool.filter((q) => !excluded.has(q.id));
    const source = candidates.length >= count ? candidates.slice() : pool.slice();

    for (let i = source.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = source[i];
      source[i] = source[j];
      source[j] = tmp;
    }

    const chosen = [];
    const target = Math.max(1, Math.min(count || 1, 5));
    for (let i = 0; i < target; i++) {
      chosen.push(source[i % source.length]);
    }
    return chosen;
  }

  global.WakeSpeakQuizzes = {
    CATEGORIES,
    DIFFICULTIES,
    BUILTIN_QUIZZES,
    getCategoryMeta,
    getDifficultyMeta,
    getPool,
    pickQuestions
  };
})(window);
