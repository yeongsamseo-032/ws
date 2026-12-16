package com.wakespeak.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import androidx.core.content.ContextCompat

class AlarmReceiver : BroadcastReceiver() {
    companion object {
        const val ACTION_ALARM_FIRE = "com.wakespeak.alarm.ACTION_ALARM_FIRE"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val alarmId = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID) ?: return
        val fromSnooze = intent.getBooleanExtra(AlarmScheduler.EXTRA_FROM_SNOOZE, false)
        val snoozeCount = intent.getIntExtra(AlarmScheduler.EXTRA_SNOOZE_COUNT, 0)

        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val wakeLock = pm.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "WakeSpeak::AlarmReceiverLock"
        )
        try {
            wakeLock.acquire(10_000L)
        } catch (_e: Exception) {
            // Continue even if wake lock acquisition fails
        }

        val serviceIntent = Intent(context, AlarmForegroundService::class.java).apply {
            action = AlarmForegroundService.ACTION_START_ALARM
            putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarmId)
            putExtra(AlarmScheduler.EXTRA_FROM_SNOOZE, fromSnooze)
            putExtra(AlarmScheduler.EXTRA_SNOOZE_COUNT, snoozeCount)
        }

        try {
            ContextCompat.startForegroundService(context, serviceIntent)
        } catch (_e: Exception) {
            // Fallback: release wake lock safely
            try {
                if (wakeLock.isHeld) wakeLock.release()
            } catch (_e2: Exception) {
                // Ignore
            }
        }
    }
}
