(function (global) {
  'use strict';

  const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

  // 2026–2027 대한민국 법정 공휴일 및 대체공휴일 (노동절·제헌절 재지정·2026 지방선거 포함)
  const KOREAN_HOLIDAYS = {
    // 2026
    '2026-01-01': '신정',
    '2026-02-16': '설날 연휴',
    '2026-02-17': '설날',
    '2026-02-18': '설날 연휴',
    '2026-03-01': '삼일절',
    '2026-03-02': '대체공휴일 (삼일절)',
    '2026-05-01': '노동절',
    '2026-05-05': '어린이날',
    '2026-05-24': '부처님오신날',
    '2026-05-25': '대체공휴일 (부처님오신날)',
    '2026-06-03': '제9회 전국동시지방선거',
    '2026-06-06': '현충일',
    '2026-07-17': '제헌절',
    '2026-08-15': '광복절',
    '2026-08-17': '대체공휴일 (광복절)',
    '2026-09-24': '추석 연휴',
    '2026-09-25': '추석',
    '2026-09-26': '추석 연휴',
    '2026-10-03': '개천절',
    '2026-10-05': '대체공휴일 (개천절)',
    '2026-10-09': '한글날',
    '2026-12-25': '성탄절',

    // 2027
    '2027-01-01': '신정',
    '2027-02-06': '설날 연휴',
    '2027-02-07': '설날',
    '2027-02-08': '설날 연휴',
    '2027-02-09': '대체공휴일 (설날)',
    '2027-03-01': '삼일절',
    '2027-05-01': '노동절',
    '2027-05-03': '대체공휴일 (노동절)',
    '2027-05-05': '어린이날',
    '2027-05-13': '부처님오신날',
    '2027-06-06': '현충일',
    '2027-07-17': '제헌절',
    '2027-07-19': '대체공휴일 (제헌절)',
    '2027-08-15': '광복절',
    '2027-08-16': '대체공휴일 (광복절)',
    '2027-09-14': '추석 연휴',
    '2027-09-15': '추석',
    '2027-09-16': '추석 연휴',
    '2027-10-03': '개천절',
    '2027-10-04': '대체공휴일 (개천절)',
    '2027-10-09': '한글날',
    '2027-10-11': '대체공휴일 (한글날)',
    '2027-12-25': '성탄절',
    '2027-12-27': '대체공휴일 (성탄절)'
  };

  // Fallback fixed annual holidays for years outside explicit table (e.g. 2028+)
  const FIXED_ANNUAL = {
    '01-01': '신정',
    '03-01': '삼일절',
    '05-01': '노동절',
    '05-05': '어린이날',
    '06-06': '현충일',
    '07-17': '제헌절',
    '08-15': '광복절',
    '10-03': '개천절',
    '10-09': '한글날',
    '12-25': '성탄절'
  };

  function pad2(n) {
    return String(Math.max(0, Number(n) || 0)).padStart(2, '0');
  }

  function toIsoDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function isSameCalendarDay(a, b) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  function getHolidayInfo(date, customHolidays, simulateToday) {
    const today = new Date();
    if (simulateToday && isSameCalendarDay(date, today)) {
      return {
        isHoliday: true,
        dateStr: toIsoDate(date),
        name: '시뮬레이션 공휴일',
        isSimulated: true,
        isCustom: false
      };
    }

    const iso = toIsoDate(date);
    if (Array.isArray(customHolidays)) {
      const custom = customHolidays.find((h) => h.date === iso);
      if (custom) {
        return {
          isHoliday: true,
          dateStr: iso,
          name: custom.name || '사용자 휴일',
          isSimulated: false,
          isCustom: true
        };
      }
    }

    if (Object.prototype.hasOwnProperty.call(KOREAN_HOLIDAYS, iso)) {
      return {
        isHoliday: true,
        dateStr: iso,
        name: KOREAN_HOLIDAYS[iso],
        isSimulated: false,
        isCustom: false
      };
    }

    const year = date.getFullYear();
    if (year < 2026 || year > 2027) {
      const mmdd = `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
      if (Object.prototype.hasOwnProperty.call(FIXED_ANNUAL, mmdd)) {
        return {
          isHoliday: true,
          dateStr: iso,
          name: FIXED_ANNUAL[mmdd],
          isSimulated: false,
          isCustom: false
        };
      }
    }

    return {
      isHoliday: false,
      dateStr: iso,
      name: '',
      isSimulated: false,
      isCustom: false
    };
  }

  function getUpcomingHolidays(fromDate, customHolidays, limit) {
    const base = new Date(fromDate || Date.now());
    base.setHours(0, 0, 0, 0);
    const maxItems = Math.max(1, limit || 10);
    const entries = new Map();

    Object.keys(KOREAN_HOLIDAYS).forEach((iso) => {
      entries.set(iso, { date: iso, name: KOREAN_HOLIDAYS[iso], isCustom: false });
    });
    if (Array.isArray(customHolidays)) {
      customHolidays.forEach((h) => {
        if (h && h.date) {
          entries.set(h.date, { date: h.date, name: h.name || '사용자 휴일', isCustom: true });
        }
      });
    }

    const result = [];
    Array.from(entries.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach((item) => {
        if (result.length >= maxItems) return;
        const p = item.date.split('-').map(Number);
        if (p.length !== 3) return;
        const d = new Date(p[0], p[1] - 1, p[2]);
        const diffDays = Math.round((d.getTime() - base.getTime()) / 86400000);
        if (diffDays < 0) return;
        result.push({
          date: item.date,
          name: item.name,
          isCustom: item.isCustom,
          weekday: WEEKDAYS_KO[d.getDay()],
          displayDate: `${p[0]}년 ${p[1]}월 ${p[2]}일 (${WEEKDAYS_KO[d.getDay()]})`,
          shortDate: `${p[1]}월 ${p[2]}일 (${WEEKDAYS_KO[d.getDay()]})`,
          dDay: diffDays === 0 ? '오늘' : `D-${diffDays}`
        });
      });

    return result;
  }

  function getNextHoliday(fromDate, customHolidays) {
    return getUpcomingHolidays(fromDate, customHolidays, 1)[0] || null;
  }

  global.WakeSpeakHolidays = {
    KOREAN_HOLIDAYS,
    toIsoDate,
    getHolidayInfo,
    getUpcomingHolidays,
    getNextHoliday
  };
})(window);
