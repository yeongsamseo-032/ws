package com.wakespeak.alarm

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

object AlarmStorage {
    private const val PREFS_NAME = "wakespeak_native_prefs"
    private const val KEY_SYNC_JSON = "sync_json"
    private const val KEY_MUSIC_URIS = "music_uris"
    private const val KEY_DISABLED_ONCE_IDS = "disabled_once_ids"
    private const val KEY_PREV_ALARM_VOL = "prev_alarm_vol"
    private const val KEY_HAS_PREV_VOL = "has_prev_vol"

    private fun prefs(context: Context) =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveSyncJson(context: Context, json: String) {
        prefs(context).edit().putString(KEY_SYNC_JSON, json).apply()
    }

    fun getRawSyncJson(context: Context): String? {
        return prefs(context).getString(KEY_SYNC_JSON, null)
    }

    fun saveMusicUri(context: Context, trackKey: String, uriString: String) {
        val map = loadMusicUris(context).toMutableMap()
        map[trackKey] = uriString
        val obj = JSONObject()
        for ((k, v) in map) {
            obj.put(k, v)
        }
        prefs(context).edit().putString(KEY_MUSIC_URIS, obj.toString()).apply()
    }

    fun getMusicUri(context: Context, trackKey: String): String? {
        return loadMusicUris(context)[trackKey]
    }

    fun loadMusicUris(context: Context): Map<String, String> {
        val raw = prefs(context).getString(KEY_MUSIC_URIS, null) ?: return emptyMap()
        return try {
            val obj = JSONObject(raw)
            val result = mutableMapOf<String, String>()
            val iter = obj.keys()
            while (iter.hasNext()) {
                val key = iter.next()
                val value = obj.optString(key, "")
                if (value.isNotEmpty()) result[key] = value
            }
            result
        } catch (_e: Exception) {
            emptyMap()
        }
    }

    fun markOneTimeAlarmDisabled(context: Context, alarmId: String) {
        val p = prefs(context)
        val rawSet = p.getStringSet(KEY_DISABLED_ONCE_IDS, emptySet()) ?: emptySet()
        val updated = rawSet.toMutableSet()
        updated.add(alarmId)
        p.edit().putStringSet(KEY_DISABLED_ONCE_IDS, updated).apply()

        val syncRaw = p.getString(KEY_SYNC_JSON, null) ?: return
        try {
            val root = JSONObject(syncRaw)
            val alarms = root.optJSONArray("alarms") ?: return
            for (i in 0 until alarms.length()) {
                val a = alarms.optJSONObject(i) ?: continue
                if (a.optString("id") == alarmId) {
                    a.put("enabled", false)
                }
            }
            p.edit().putString(KEY_SYNC_JSON, root.toString()).apply()
        } catch (_e: Exception) {
            // Ignore malformed JSON
        }
    }

    fun consumeDisabledOnceIds(context: Context): List<String> {
        val p = prefs(context)
        val rawSet = p.getStringSet(KEY_DISABLED_ONCE_IDS, emptySet()) ?: emptySet()
        if (rawSet.isEmpty()) return emptyList()
        val list = rawSet.toList()
        p.edit().remove(KEY_DISABLED_ONCE_IDS).apply()
        return list
    }

    fun savePreviousAlarmVolume(context: Context, vol: Int) {
        val p = prefs(context)
        if (!p.getBoolean(KEY_HAS_PREV_VOL, false)) {
            p.edit()
                .putInt(KEY_PREV_ALARM_VOL, vol)
                .putBoolean(KEY_HAS_PREV_VOL, true)
                .apply()
        }
    }

    fun consumePreviousAlarmVolume(context: Context): Int? {
        val p = prefs(context)
        if (!p.getBoolean(KEY_HAS_PREV_VOL, false)) return null
        val vol = p.getInt(KEY_PREV_ALARM_VOL, -1)
        p.edit().remove(KEY_PREV_ALARM_VOL).putBoolean(KEY_HAS_PREV_VOL, false).apply()
        return if (vol >= 0) vol else null
    }

    fun loadState(context: Context): NativeSyncState {
        val raw = getRawSyncJson(context)
        val musicUris = loadMusicUris(context)
        if (raw.isNullOrBlank()) {
            return NativeSyncState(
                alarms = emptyList(),
                customHolidays = emptyList(),
                simulateHolidayToday = false,
                sensitivity = "normal",
                autoSpeak = true,
                autoHintOnFail = true,
                defaultRingtone = "galaxy-morning",
                quizzes = defaultFallbackQuizzes(),
                musicUris = musicUris
            )
        }

        return try {
            val root = JSONObject(raw)
            val alarmsArr = root.optJSONArray("alarms") ?: JSONArray()
            val alarms = mutableListOf<AlarmItem>()
            for (i in 0 until alarmsArr.length()) {
                val obj = alarmsArr.optJSONObject(i) ?: continue
                alarms.add(parseAlarm(obj))
            }

            val holArr = root.optJSONArray("customHolidays") ?: JSONArray()
            val holidays = mutableListOf<CustomHoliday>()
            for (i in 0 until holArr.length()) {
                val obj = holArr.optJSONObject(i) ?: continue
                val date = obj.optString("date", "")
                if (date.isNotEmpty()) {
                    holidays.add(CustomHoliday(date, obj.optString("name", "사용자 휴일")))
                }
            }

            val quizArr = root.optJSONArray("quizzes") ?: JSONArray()
            val quizzes = mutableListOf<QuizItem>()
            for (i in 0 until quizArr.length()) {
                val obj = quizArr.optJSONObject(i) ?: continue
                val qText = obj.optString("question", "")
                val ansArr = obj.optJSONArray("answers") ?: JSONArray()
                val ansList = mutableListOf<String>()
                for (j in 0 until ansArr.length()) {
                    val a = ansArr.optString(j, "").trim()
                    if (a.isNotEmpty()) ansList.add(a)
                }
                if (qText.isNotEmpty() && ansList.isNotEmpty()) {
                    quizzes.add(
                        QuizItem(
                            id = obj.optString("id", "q-$i"),
                            category = obj.optString("category", "daily"),
                            difficulty = obj.optString("difficulty", "medium"),
                            question = qText,
                            answers = ansList,
                            displayAnswer = obj.optString("displayAnswer", ansList[0]),
                            hintKo = obj.optString("hintKo", ""),
                            hintEn = obj.optString("hintEn", ""),
                            example = obj.optString("example", "")
                        )
                    )
                }
            }

            val settings = root.optJSONObject("settings") ?: JSONObject()
            NativeSyncState(
                alarms = alarms,
                customHolidays = holidays,
                simulateHolidayToday = settings.optBoolean("simulateHolidayToday", false),
                sensitivity = settings.optString("sensitivity", "normal"),
                autoSpeak = settings.optBoolean("autoSpeak", true),
                autoHintOnFail = settings.optBoolean("autoHintOnFail", true),
                defaultRingtone = settings.optString("defaultRingtone", "galaxy-morning"),
                quizzes = if (quizzes.isNotEmpty()) quizzes else defaultFallbackQuizzes(),
                musicUris = musicUris
            )
        } catch (_e: Exception) {
            NativeSyncState(
                alarms = emptyList(),
                customHolidays = emptyList(),
                simulateHolidayToday = false,
                sensitivity = "normal",
                autoSpeak = true,
                autoHintOnFail = true,
                defaultRingtone = "galaxy-morning",
                quizzes = defaultFallbackQuizzes(),
                musicUris = musicUris
            )
        }
    }

    fun parseAlarmJson(json: String?): AlarmItem? {
        if (json.isNullOrBlank()) return null
        return try {
            parseAlarm(JSONObject(json))
        } catch (_e: Exception) {
            null
        }
    }

    fun parseAlarm(obj: JSONObject): AlarmItem {
        val daysArr = obj.optJSONArray("days") ?: JSONArray()
        val days = mutableListOf<Int>()
        for (j in 0 until daysArr.length()) {
            val d = daysArr.optInt(j, -1)
            if (d in 0..6) days.add(d)
        }
        val hour = ((obj.optInt("hour", 7) % 24) + 24) % 24
        val minute = ((obj.optInt("minute", 0) % 60) + 60) % 60
        return AlarmItem(
            id = obj.optString("id", "alarm-default"),
            hour = hour,
            minute = minute,
            days = days.distinct().sorted(),
            onceDate = obj.optString("onceDate", ""),
            label = obj.optString("label", "영어 퀴즈 알람").ifBlank { "영어 퀴즈 알람" },
            category = obj.optString("category", "daily"),
            difficulty = obj.optString("difficulty", "medium"),
            quizCount = obj.optInt("quizCount", 1).coerceIn(1, 3),
            soundEnabled = obj.optBoolean("soundEnabled", true),
            ringtone = obj.optString("ringtone", "galaxy-morning"),
            readAloud = obj.optBoolean("readAloud", true),
            vibrateEnabled = obj.optBoolean("vibrateEnabled", true),
            vibratePattern = obj.optString("vibratePattern", "basic"),
            snoozeEnabled = obj.optBoolean("snoozeEnabled", true),
            snoozeInterval = obj.optInt("snoozeInterval", 5).coerceAtLeast(1),
            snoozeRepeats = obj.optInt("snoozeRepeats", 3).coerceAtLeast(1),
            skipHolidays = obj.optBoolean("skipHolidays", true),
            enabled = obj.optBoolean("enabled", true)
        )
    }

    fun defaultFallbackQuizzes(): List<QuizItem> {
        return listOf(
            QuizItem(
                id = "fb-1",
                category = "daily",
                difficulty = "easy",
                question = "What is the opposite of 'hot'?",
                answers = listOf("cold", "chilly", "cool", "freezing"),
                displayAnswer = "cold",
                hintKo = "'뜨거운'의 반대말입니다.",
                hintEn = "Starts with 'c' (4 letters)",
                example = "It's a cold morning, so grab your jacket."
            ),
            QuizItem(
                id = "fb-2",
                category = "daily",
                difficulty = "medium",
                question = "What is the opposite of 'ancient'?",
                answers = listOf("modern", "new", "contemporary", "recent"),
                displayAnswer = "modern",
                hintKo = "'고대의, 오래된'의 반대말 (현대의).",
                hintEn = "Starts with 'm' (6 letters)",
                example = "Seoul blends ancient palaces with modern skyscrapers."
            ),
            QuizItem(
                id = "fb-3",
                category = "math",
                difficulty = "easy",
                question = "What is seven plus eight?",
                answers = listOf("15", "fifteen"),
                displayAnswer = "fifteen",
                hintKo = "7 + 8 의 값을 영어로 말하세요.",
                hintEn = "Number word starting with 'f'",
                example = "Seven plus eight equals fifteen."
            )
        )
    }
}
