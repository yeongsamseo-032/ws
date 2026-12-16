package com.wakespeak.alarm

import java.util.Calendar
import java.util.Locale

object HolidayChecker {
    private val KOREAN_HOLIDAYS = mapOf(
        // 2026
        "2026-01-01" to "신정",
        "2026-02-16" to "설날 연휴",
        "2026-02-17" to "설날",
        "2026-02-18" to "설날 연휴",
        "2026-03-01" to "삼일절",
        "2026-03-02" to "대체공휴일 (삼일절)",
        "2026-05-01" to "노동절",
        "2026-05-05" to "어린이날",
        "2026-05-24" to "부처님오신날",
        "2026-05-25" to "대체공휴일 (부처님오신날)",
        "2026-06-03" to "제9회 전국동시지방선거",
        "2026-06-06" to "현충일",
        "2026-07-17" to "제헌절",
        "2026-08-15" to "광복절",
        "2026-08-17" to "대체공휴일 (광복절)",
        "2026-09-24" to "추석 연휴",
        "2026-09-25" to "추석",
        "2026-09-26" to "추석 연휴",
        "2026-10-03" to "개천절",
        "2026-10-05" to "대체공휴일 (개천절)",
        "2026-10-09" to "한글날",
        "2026-12-25" to "성탄절",
        // 2027
        "2027-01-01" to "신정",
        "2027-02-06" to "설날 연휴",
        "2027-02-07" to "설날",
        "2027-02-08" to "설날 연휴",
        "2027-02-09" to "대체공휴일 (설날)",
        "2027-03-01" to "삼일절",
        "2027-05-01" to "노동절",
        "2027-05-03" to "대체공휴일 (노동절)",
        "2027-05-05" to "어린이날",
        "2027-05-13" to "부처님오신날",
        "2027-06-06" to "현충일",
        "2027-07-17" to "제헌절",
        "2027-07-19" to "대체공휴일 (제헌절)",
        "2027-08-15" to "광복절",
        "2027-08-16" to "대체공휴일 (광복절)",
        "2027-09-14" to "추석 연휴",
        "2027-09-15" to "추석",
        "2027-09-16" to "추석 연휴",
        "2027-10-03" to "개천절",
        "2027-10-04" to "대체공휴일 (개천절)",
        "2027-10-09" to "한글날",
        "2027-10-11" to "대체공휴일 (한글날)",
        "2027-12-25" to "성탄절",
        "2027-12-27" to "대체공휴일 (성탄절)"
    )

    private val FIXED_ANNUAL = setOf(
        "01-01", "03-01", "05-01", "05-05", "06-06",
        "07-17", "08-15", "10-03", "10-09", "12-25"
    )

    fun toIsoDate(cal: Calendar): String {
        val y = cal.get(Calendar.YEAR)
        val m = cal.get(Calendar.MONTH) + 1
        val d = cal.get(Calendar.DAY_OF_MONTH)
        return String.format(Locale.US, "%04d-%02d-%02d", y, m, d)
    }

    fun isSameCalendarDay(a: Calendar, b: Calendar): Boolean {
        return a.get(Calendar.YEAR) == b.get(Calendar.YEAR) &&
            a.get(Calendar.MONTH) == b.get(Calendar.MONTH) &&
            a.get(Calendar.DAY_OF_MONTH) == b.get(Calendar.DAY_OF_MONTH)
    }

    fun isHoliday(
        candidate: Calendar,
        customHolidays: List<CustomHoliday>,
        simulateToday: Boolean
    ): Boolean {
        val today = Calendar.getInstance()
        if (simulateToday && isSameCalendarDay(candidate, today)) return true
        val iso = toIsoDate(candidate)
        if (customHolidays.any { it.date == iso }) return true
        if (KOREAN_HOLIDAYS.containsKey(iso)) return true
        val year = candidate.get(Calendar.YEAR)
        if (year < 2026 || year > 2027) {
            val mmdd = iso.substring(5)
            if (FIXED_ANNUAL.contains(mmdd)) return true
        }
        return false
    }
}
