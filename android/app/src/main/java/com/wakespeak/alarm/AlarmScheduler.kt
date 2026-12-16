package com.wakespeak.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.Calendar
import kotlin.math.abs

object AlarmScheduler {
    private const val PREFS_SCHED = "wakespeak_sched_prefs"
    private const val KEY_ACTIVE_IDS = "active_request_codes"
    private const val SNOOZE_REQUEST_CODE = 909999

    const val EXTRA_ALARM_ID = "extra_alarm_id"
    const val EXTRA_FROM_SNOOZE = "extra_from_snooze"
    const val EXTRA_SNOOZE_COUNT = "extra_snooze_count"

    private fun requestCodeFor(alarmId: String): Int {
        return 10000 + (abs(alarmId.hashCode()) % 800000)
    }

    fun canScheduleExact(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return am.canScheduleExactAlarms()
    }

    fun computeNextTriggerMs(
        alarm: AlarmItem,
        customHolidays: List<CustomHoliday>,
        simulateHolidayToday: Boolean,
        nowMs: Long = System.currentTimeMillis()
    ): Long? {
        if (!alarm.enabled) return null

        // One-time with explicit date (YYYY-MM-DD)
        if (alarm.days.isEmpty() && alarm.onceDate.isNotBlank()) {
            val parts = alarm.onceDate.split("-").mapNotNull { it.toIntOrNull() }
            if (parts.size == 3) {
                val cal = Calendar.getInstance().apply {
                    set(parts[0], parts[1] - 1, parts[2], alarm.hour, alarm.minute, 0)
                    set(Calendar.MILLISECOND, 0)
                }
                if (cal.timeInMillis <= nowMs) return null
                if (alarm.skipHolidays && HolidayChecker.isHoliday(cal, customHolidays, simulateHolidayToday)) {
                    return null
                }
                return cal.timeInMillis
            }
        }

        // Next matching day within 366 days
        val base = Calendar.getInstance().apply { timeInMillis = nowMs }
        for (offset in 0..366) {
            val candidate = (base.clone() as Calendar).apply {
                add(Calendar.DAY_OF_YEAR, offset)
                set(Calendar.HOUR_OF_DAY, alarm.hour)
                set(Calendar.MINUTE, alarm.minute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            if (candidate.timeInMillis <= nowMs) continue
            val jsDay = candidate.get(Calendar.DAY_OF_WEEK) - 1 // Calendar: Sun=1..Sat=7 -> JS: Sun=0..Sat=6
            if (alarm.days.isNotEmpty() && !alarm.days.contains(jsDay)) continue
            if (alarm.skipHolidays && HolidayChecker.isHoliday(candidate, customHolidays, simulateHolidayToday)) {
                continue
            }
            return candidate.timeInMillis
        }
        return null
    }

    fun rescheduleAll(context: Context) {
        val appCtx = context.applicationContext
        val am = appCtx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val prefs = appCtx.getSharedPreferences(PREFS_SCHED, Context.MODE_PRIVATE)
        val oldCodes = prefs.getStringSet(KEY_ACTIVE_IDS, emptySet()) ?: emptySet()

        // Cancel previously scheduled alarms
        for (codeStr in oldCodes) {
            val code = codeStr.toIntOrNull() ?: continue
            val cancelIntent = Intent(appCtx, AlarmReceiver::class.java)
            val pi = PendingIntent.getBroadcast(
                appCtx,
                code,
                cancelIntent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (pi != null) {
                am.cancel(pi)
                pi.cancel()
            }
        }

        val state = AlarmStorage.loadState(appCtx)
        val nowMs = System.currentTimeMillis()
        val newCodes = mutableSetOf<String>()

        for (alarm in state.alarms) {
            if (!alarm.enabled) continue
            val triggerMs = computeNextTriggerMs(
                alarm,
                state.customHolidays,
                state.simulateHolidayToday,
                nowMs
            ) ?: continue

            val reqCode = requestCodeFor(alarm.id)
            val broadcastIntent = Intent(appCtx, AlarmReceiver::class.java).apply {
                action = AlarmReceiver.ACTION_ALARM_FIRE
                putExtra(EXTRA_ALARM_ID, alarm.id)
                putExtra(EXTRA_FROM_SNOOZE, false)
                putExtra(EXTRA_SNOOZE_COUNT, 0)
            }
            val pi = PendingIntent.getBroadcast(
                appCtx,
                reqCode,
                broadcastIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            scheduleExactClock(appCtx, am, triggerMs, pi)
            newCodes.add(reqCode.toString())
        }

        prefs.edit().putStringSet(KEY_ACTIVE_IDS, newCodes).apply()
    }

    fun scheduleSnooze(context: Context, alarmId: String, intervalMinutes: Int, nextSnoozeCount: Int) {
        val appCtx = context.applicationContext
        val am = appCtx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val triggerMs = System.currentTimeMillis() + intervalMinutes.coerceAtLeast(1) * 60_000L
        val broadcastIntent = Intent(appCtx, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_ALARM_FIRE
            putExtra(EXTRA_ALARM_ID, alarmId)
            putExtra(EXTRA_FROM_SNOOZE, true)
            putExtra(EXTRA_SNOOZE_COUNT, nextSnoozeCount)
        }
        val pi = PendingIntent.getBroadcast(
            appCtx,
            SNOOZE_REQUEST_CODE,
            broadcastIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        scheduleExactClock(appCtx, am, triggerMs, pi)
    }

    fun cancelSnooze(context: Context) {
        val appCtx = context.applicationContext
        val am = appCtx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pi = PendingIntent.getBroadcast(
            appCtx,
            SNOOZE_REQUEST_CODE,
            Intent(appCtx, AlarmReceiver::class.java),
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pi != null) {
            am.cancel(pi)
            pi.cancel()
        }
    }

    private fun scheduleExactClock(
        context: Context,
        am: AlarmManager,
        triggerAtMs: Long,
        operation: PendingIntent
    ) {
        val showIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val showPi = PendingIntent.getActivity(
            context,
            0,
            showIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        try {
            // setAlarmClock gives Galaxy Clock-level priority even in Doze/screen-off mode
            am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAtMs, showPi), operation)
        } catch (_e: SecurityException) {
            try {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, operation)
            } catch (_e2: Exception) {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, operation)
            }
        }
    }
}
