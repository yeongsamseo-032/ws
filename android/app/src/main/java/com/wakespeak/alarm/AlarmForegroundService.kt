package com.wakespeak.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat

class AlarmForegroundService : Service() {
    companion object {
        const val CHANNEL_ID = "wakespeak_alarm_channel_v1"
        const val NOTIFICATION_ID = 41001

        const val ACTION_START_ALARM = "com.wakespeak.alarm.ACTION_START_ALARM"
        const val ACTION_TEST_ALARM = "com.wakespeak.alarm.ACTION_TEST_ALARM"
        const val ACTION_STOP_ALARM = "com.wakespeak.alarm.ACTION_STOP_ALARM"
        const val ACTION_SNOOZE_ALARM = "com.wakespeak.alarm.ACTION_SNOOZE_ALARM"
        const val ACTION_TOGGLE_MUTE = "com.wakespeak.alarm.ACTION_TOGGLE_MUTE"
        const val EXTRA_TEST_ALARM_JSON = "extra_test_alarm_json"

        @Volatile
        var isMuted: Boolean = false
            private set

        @Volatile
        var activeAlarmId: String? = null
            private set

        @Volatile
        var activeAlarmFromSnooze: Boolean = false
            private set

        @Volatile
        var activeSnoozeCount: Int = 0
            private set

        @Volatile
        var activeTestAlarmJson: String? = null
            private set
    }

    private var mediaPlayer: MediaPlayer? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var vibrator: Vibrator? = null
    private var currentAlarm: AlarmItem? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        ensureChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action ?: ACTION_START_ALARM

        when (action) {
            ACTION_STOP_ALARM -> {
                handleDismissAndStop()
                return START_NOT_STICKY
            }
            ACTION_SNOOZE_ALARM -> {
                handleSnoozeAndStop()
                return START_NOT_STICKY
            }
            ACTION_TOGGLE_MUTE -> {
                isMuted = !isMuted
                applyMuteState()
                return START_STICKY
            }
            ACTION_TEST_ALARM -> {
                val json = intent?.getStringExtra(EXTRA_TEST_ALARM_JSON)
                val alarm = AlarmStorage.parseAlarmJson(json) ?: fallbackAlarm()
                activeTestAlarmJson = json
                startRinging(alarm, fromSnooze = false, snoozeCount = 0, isTest = true)
                return START_STICKY
            }
            else -> {
                val alarmId = intent?.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID)
                val fromSnooze = intent?.getBooleanExtra(AlarmScheduler.EXTRA_FROM_SNOOZE, false) ?: false
                val snoozeCount = intent?.getIntExtra(AlarmScheduler.EXTRA_SNOOZE_COUNT, 0) ?: 0
                val state = AlarmStorage.loadState(this)
                val alarm = state.alarms.find { it.id == alarmId } ?: fallbackAlarm(alarmId)
                activeTestAlarmJson = null
                startRinging(alarm, fromSnooze, snoozeCount, isTest = false)
                return START_STICKY
            }
        }
    }

    private fun startRinging(alarm: AlarmItem, fromSnooze: Boolean, snoozeCount: Int, isTest: Boolean) {
        stopPlaybackAndVibration()
        isMuted = false
        currentAlarm = alarm
        activeAlarmId = alarm.id
        activeAlarmFromSnooze = fromSnooze
        activeSnoozeCount = snoozeCount

        acquireWakeLock()

        val fullScreenIntent = Intent(this, RingingActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_SINGLE_TOP or
                Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarm.id)
            putExtra(AlarmScheduler.EXTRA_FROM_SNOOZE, fromSnooze)
            putExtra(AlarmScheduler.EXTRA_SNOOZE_COUNT, snoozeCount)
            if (isTest && activeTestAlarmJson != null) {
                putExtra(EXTRA_TEST_ALARM_JSON, activeTestAlarmJson)
            }
        }

        val fullScreenPi = PendingIntent.getActivity(
            this,
            51001,
            fullScreenIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = buildAlarmNotification(alarm, fullScreenPi)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        // Launch lock-screen full-screen ringing UI immediately
        try {
            startActivity(fullScreenIntent)
        } catch (_e: Exception) {
            // Full-screen intent notification remains active if background launch is restricted
        }

        // Force maximum alarm stream volume regardless of current ringer/silent mode
        if (alarm.soundEnabled) {
            forceMaxAlarmVolume()
            startAlarmAudio(alarm)
        }

        if (alarm.vibrateEnabled) {
            startVibration(alarm.vibratePattern)
        }

        // If repeating alarm (and not a test/snooze), schedule the next occurrence right away
        if (!isTest) {
            if (alarm.days.isEmpty()) {
                AlarmStorage.markOneTimeAlarmDisabled(this, alarm.id)
            }
            AlarmScheduler.rescheduleAll(this)
        }
    }

    private fun handleDismissAndStop() {
        stopPlaybackAndVibration()
        restoreAlarmVolume()
        releaseWakeLock()
        activeAlarmId = null
        activeAlarmFromSnooze = false
        activeSnoozeCount = 0
        activeTestAlarmJson = null
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun handleSnoozeAndStop() {
        val alarm = currentAlarm
        val nextCount = activeSnoozeCount + 1
        stopPlaybackAndVibration()
        restoreAlarmVolume()
        releaseWakeLock()
        if (alarm != null && alarm.snoozeEnabled) {
            AlarmScheduler.scheduleSnooze(this, alarm.id, alarm.snoozeInterval, nextCount)
        }
        activeAlarmId = null
        activeAlarmFromSnooze = false
        activeSnoozeCount = 0
        activeTestAlarmJson = null
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun forceMaxAlarmVolume() {
        try {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val prev = am.getStreamVolume(AudioManager.STREAM_ALARM)
            val max = am.getStreamMaxVolume(AudioManager.STREAM_ALARM)
            AlarmStorage.savePreviousAlarmVolume(this, prev)
            am.setStreamVolume(AudioManager.STREAM_ALARM, max, 0)
        } catch (_e: Exception) {
            // Ignore volume restriction on locked policies
        }
    }

    private fun restoreAlarmVolume() {
        val prev = AlarmStorage.consumePreviousAlarmVolume(this) ?: return
        try {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            am.setStreamVolume(AudioManager.STREAM_ALARM, prev, 0)
        } catch (_e: Exception) {
            // Ignore
        }
    }

    private fun startAlarmAudio(alarm: AlarmItem) {
        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build()

        // 1) Try user-selected custom music URI if configured
        if (alarm.ringtone.startsWith("custom:")) {
            val key = alarm.ringtone.removePrefix("custom:")
            val uriStr = AlarmStorage.getMusicUri(this, key)
            if (!uriStr.isNullOrBlank()) {
                try {
                    val mp = MediaPlayer()
                    mp.setAudioAttributes(attrs)
                    mp.setDataSource(this, Uri.parse(uriStr))
                    mp.isLooping = true
                    mp.setVolume(1.0f, 1.0f)
                    mp.prepare()
                    mp.start()
                    mediaPlayer = mp
                    return
                } catch (_e: Exception) {
                    // Fallback to synthesized alarm tone below
                }
            }
        }

        // 2) Synthesized alarm WAV tone (always reliable, offline, loud)
        try {
            val wavFile = AlarmSoundGenerator.getOrCreateToneFile(this, alarm.ringtone)
            val mp = MediaPlayer()
            mp.setAudioAttributes(attrs)
            mp.setDataSource(wavFile.absolutePath)
            mp.isLooping = true
            mp.setVolume(1.0f, 1.0f)
            mp.prepare()
            mp.start()
            mediaPlayer = mp
        } catch (_e: Exception) {
            // Keep vibration and UI active even if audio hardware fails
        }
    }

    private fun applyMuteState() {
        val mp = mediaPlayer ?: return
        val vol = if (isMuted) 0.0f else 1.0f
        try {
            mp.setVolume(vol, vol)
        } catch (_e: Exception) {
            // Ignore
        }
    }

    private fun startVibration(patternId: String) {
        val timings = when (patternId) {
            "heartbeat" -> longArrayOf(0, 180, 120, 260, 500)
            "ticktock" -> longArrayOf(0, 100, 160, 100, 160, 100, 400)
            "zigzag" -> longArrayOf(0, 240, 100, 120, 100, 360, 260)
            "off" -> return
            else -> longArrayOf(0, 400, 300)
        }

        try {
            val vib = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                vm.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }
            vibrator = vib
            val effect = VibrationEffect.createWaveform(timings, 0)
            vib.vibrate(effect)
        } catch (_e: Exception) {
            // Ignore unsupported vibration
        }
    }

    private fun stopPlaybackAndVibration() {
        try {
            mediaPlayer?.stop()
        } catch (_e: Exception) {
            // Ignore
        }
        try {
            mediaPlayer?.release()
        } catch (_e: Exception) {
            // Ignore
        }
        mediaPlayer = null

        try {
            vibrator?.cancel()
        } catch (_e: Exception) {
            // Ignore
        }
        vibrator = null
    }

    private fun acquireWakeLock() {
        releaseWakeLock()
        try {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            wakeLock = pm.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "WakeSpeak::AlarmServiceLock"
            ).apply {
                acquire(15 * 60_000L) // Safety cap 15 min
            }
        } catch (_e: Exception) {
            // Ignore
        }
    }

    private fun releaseWakeLock() {
        try {
            wakeLock?.let {
                if (it.isHeld) it.release()
            }
        } catch (_e: Exception) {
            // Ignore
        }
        wakeLock = null
    }

    private fun ensureChannel() {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel = NotificationChannel(
            CHANNEL_ID,
            "WakeSpeak 알람",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "잠금화면 위 알람 표시 및 최대 음량 알람 재생"
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            setSound(null, null)
            enableVibration(false)
            setBypassDnd(true)
        }
        nm.createNotificationChannel(channel)
    }

    private fun buildAlarmNotification(alarm: AlarmItem, fullScreenPi: PendingIntent): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("WakeSpeak 알람 · ${alarm.label}")
            .setContentText("영어로 퀴즈 정답을 말해 알람을 해제하세요")
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setContentIntent(fullScreenPi)
            .setFullScreenIntent(fullScreenPi, true)
            .build()
    }

    private fun fallbackAlarm(id: String? = null): AlarmItem {
        return AlarmItem(
            id = id ?: "alarm-fallback",
            hour = 7,
            minute = 0,
            days = emptyList(),
            onceDate = "",
            label = "영어 퀴즈 알람",
            category = "daily",
            difficulty = "medium",
            quizCount = 1,
            soundEnabled = true,
            ringtone = "galaxy-morning",
            readAloud = true,
            vibrateEnabled = true,
            vibratePattern = "basic",
            snoozeEnabled = true,
            snoozeInterval = 5,
            snoozeRepeats = 3,
            skipHolidays = false,
            enabled = true
        )
    }

    override fun onDestroy() {
        stopPlaybackAndVibration()
        restoreAlarmVolume()
        releaseWakeLock()
        super.onDestroy()
    }
}
