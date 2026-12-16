package com.wakespeak.alarm

data class AlarmItem(
    val id: String,
    val hour: Int,
    val minute: Int,
    val days: List<Int>,
    val onceDate: String,
    val label: String,
    val category: String,
    val difficulty: String,
    val quizCount: Int,
    val soundEnabled: Boolean,
    val ringtone: String,
    val readAloud: Boolean,
    val vibrateEnabled: Boolean,
    val vibratePattern: String,
    val snoozeEnabled: Boolean,
    val snoozeInterval: Int,
    val snoozeRepeats: Int,
    val skipHolidays: Boolean,
    val enabled: Boolean
)

data class QuizItem(
    val id: String,
    val category: String,
    val difficulty: String,
    val question: String,
    val answers: List<String>,
    val displayAnswer: String,
    val hintKo: String,
    val hintEn: String,
    val example: String
)

data class CustomHoliday(
    val date: String,
    val name: String
)

data class NativeSyncState(
    val alarms: List<AlarmItem>,
    val customHolidays: List<CustomHoliday>,
    val simulateHolidayToday: Boolean,
    val sensitivity: String,
    val autoSpeak: Boolean,
    val autoHintOnFail: Boolean,
    val defaultRingtone: String,
    val quizzes: List<QuizItem>,
    val musicUris: Map<String, String>
)
