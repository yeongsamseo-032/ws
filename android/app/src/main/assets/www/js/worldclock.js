(function (global) {
  'use strict';

  const CITY_CATALOG = [
    { id: 'seoul', nameKo: '서울', nameEn: 'Seoul', country: '대한민국', tz: 'Asia/Seoul' },
    { id: 'tokyo', nameKo: '도쿄', nameEn: 'Tokyo', country: '일본', tz: 'Asia/Tokyo' },
    { id: 'osaka', nameKo: '오사카', nameEn: 'Osaka', country: '일본', tz: 'Asia/Tokyo' },
    { id: 'taipei', nameKo: '타이베이', nameEn: 'Taipei', country: '대만', tz: 'Asia/Taipei' },
    { id: 'hongkong', nameKo: '홍콩', nameEn: 'Hong Kong', country: '홍콩', tz: 'Asia/Hong_Kong' },
    { id: 'shanghai', nameKo: '상하이', nameEn: 'Shanghai', country: '중국', tz: 'Asia/Shanghai' },
    { id: 'beijing', nameKo: '베이징', nameEn: 'Beijing', country: '중국', tz: 'Asia/Shanghai' },
    { id: 'singapore', nameKo: '싱가포르', nameEn: 'Singapore', country: '싱가포르', tz: 'Asia/Singapore' },
    { id: 'bangkok', nameKo: '방콕', nameEn: 'Bangkok', country: '태국', tz: 'Asia/Bangkok' },
    { id: 'hanoi', nameKo: '하노이', nameEn: 'Hanoi', country: '베트남', tz: 'Asia/Ho_Chi_Minh' },
    { id: 'manila', nameKo: '마닐라', nameEn: 'Manila', country: '필리핀', tz: 'Asia/Manila' },
    { id: 'mumbai', nameKo: '뭄바이', nameEn: 'Mumbai', country: '인도', tz: 'Asia/Kolkata' },
    { id: 'dubai', nameKo: '두바이', nameEn: 'Dubai', country: '아랍에미리트', tz: 'Asia/Dubai' },
    { id: 'cairo', nameKo: '카이로', nameEn: 'Cairo', country: '이집트', tz: 'Africa/Cairo' },
    { id: 'london', nameKo: '런던', nameEn: 'London', country: '영국', tz: 'Europe/London' },
    { id: 'paris', nameKo: '파리', nameEn: 'Paris', country: '프랑스', tz: 'Europe/Paris' },
    { id: 'berlin', nameKo: '베를린', nameEn: 'Berlin', country: '독일', tz: 'Europe/Berlin' },
    { id: 'rome', nameKo: '로마', nameEn: 'Rome', country: '이탈리아', tz: 'Europe/Rome' },
    { id: 'madrid', nameKo: '마드리드', nameEn: 'Madrid', country: '스페인', tz: 'Europe/Madrid' },
    { id: 'zurich', nameKo: '취리히', nameEn: 'Zurich', country: '스위스', tz: 'Europe/Zurich' },
    { id: 'amsterdam', nameKo: '암스테르담', nameEn: 'Amsterdam', country: '네덜란드', tz: 'Europe/Amsterdam' },
    { id: 'newyork', nameKo: '뉴욕', nameEn: 'New York', country: '미국', tz: 'America/New_York' },
    { id: 'chicago', nameKo: '시카고', nameEn: 'Chicago', country: '미국', tz: 'America/Chicago' },
    { id: 'denver', nameKo: '덴버', nameEn: 'Denver', country: '미국', tz: 'America/Denver' },
    { id: 'la', nameKo: '로스앤젤레스', nameEn: 'Los Angeles', country: '미국', tz: 'America/Los_Angeles' },
    { id: 'sf', nameKo: '샌프란시스코', nameEn: 'San Francisco', country: '미국', tz: 'America/Los_Angeles' },
    { id: 'honolulu', nameKo: '호놀룰루', nameEn: 'Honolulu', country: '미국', tz: 'Pacific/Honolulu' },
    { id: 'toronto', nameKo: '토론토', nameEn: 'Toronto', country: '캐나다', tz: 'America/Toronto' },
    { id: 'vancouver', nameKo: '밴쿠버', nameEn: 'Vancouver', country: '캐나다', tz: 'America/Vancouver' },
    { id: 'saopaulo', nameKo: '상파울루', nameEn: 'São Paulo', country: '브라질', tz: 'America/Sao_Paulo' },
    { id: 'sydney', nameKo: '시드니', nameEn: 'Sydney', country: '호주', tz: 'Australia/Sydney' },
    { id: 'auckland', nameKo: '오클랜드', nameEn: 'Auckland', country: '뉴질랜드', tz: 'Pacific/Auckland' }
  ];

  const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

  function getCityById(id) {
    return CITY_CATALOG.find((c) => c.id === id) || null;
  }

  function searchCities(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return CITY_CATALOG;
    return CITY_CATALOG.filter(
      (c) =>
        c.nameKo.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.tz.toLowerCase().includes(q)
    );
  }

  function getZonedParts(date, timeZone) {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false
    });
    const map = {};
    dtf.formatToParts(date).forEach((part) => {
      if (part.type !== 'literal') map[part.type] = part.value;
    });
    const hour = Number(map.hour) === 24 ? 0 : Number(map.hour);
    const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      weekday: weekdayMap[map.weekday] ?? 0,
      hour,
      minute: Number(map.minute),
      second: Number(map.second)
    };
  }

  function getOffsetMinutes(date, timeZone) {
    const p = getZonedParts(date, timeZone);
    const utcFromParts = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return Math.round((utcFromParts - date.getTime()) / 60000);
  }

  function formatGmtOffset(offsetMin) {
    const sign = offsetMin >= 0 ? '+' : '-';
    const abs = Math.abs(offsetMin);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return m === 0 ? `GMT${sign}${h}` : `GMT${sign}${h}:${String(m).padStart(2, '0')}`;
  }

  function getCitySnapshot(city, baseDate, use24h) {
    const localParts = getZonedParts(baseDate, Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul');
    const localOffset = -baseDate.getTimezoneOffset();
    const cityParts = getZonedParts(baseDate, city.tz);
    const cityOffset = getOffsetMinutes(baseDate, city.tz);

    const diffMin = cityOffset - localOffset;
    const diffHours = diffMin / 60;

    let diffLabel = '현재 시각과 동일';
    if (diffMin !== 0) {
      const absH = Math.abs(diffHours);
      const formatted = Number.isInteger(absH) ? `${absH}시간` : `${Math.floor(absH)}시간 ${Math.abs(diffMin) % 60}분`;
      diffLabel = diffMin > 0 ? `${formatted} 빠름` : `${formatted} 느림`;
    }

    const localDayKey = Date.UTC(localParts.year, localParts.month - 1, localParts.day);
    const cityDayKey = Date.UTC(cityParts.year, cityParts.month - 1, cityParts.day);
    const dayDiff = Math.round((cityDayKey - localDayKey) / 86400000);
    const dayWord = dayDiff === 0 ? '오늘' : dayDiff > 0 ? '내일' : '어제';

    const minStr = String(cityParts.minute).padStart(2, '0');
    const hour24Str = String(cityParts.hour).padStart(2, '0');
    const ampm = cityParts.hour < 12 ? 'AM' : 'PM';
    const hour12 = cityParts.hour % 12 === 0 ? 12 : cityParts.hour % 12;

    const timeText = use24h ? `${hour24Str}:${minStr}` : `${String(hour12).padStart(2, '0')}:${minStr}`;
    const isDaytime = cityParts.hour >= 6 && cityParts.hour < 18;

    return {
      timeText,
      ampm: use24h ? '' : ampm,
      dateLabel: `${dayWord}, ${cityParts.month}월 ${cityParts.day}일 (${WEEKDAYS_KO[cityParts.weekday]})`,
      diffLabel,
      gmtLabel: formatGmtOffset(cityOffset),
      isDaytime,
      hour: cityParts.hour
    };
  }

  global.WakeSpeakWorldClock = {
    CITY_CATALOG,
    getCityById,
    searchCities,
    getCitySnapshot,
    getZonedParts,
    formatGmtOffset
  };
})(window);
