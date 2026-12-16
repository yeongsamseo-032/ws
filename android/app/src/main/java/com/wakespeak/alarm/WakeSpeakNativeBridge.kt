package com.wakespeak.alarm

import android.webkit.JavascriptInterface
import org.json.JSONObject

class WakeSpeakNativeBridge(private val activity: MainActivity) {
    @JavascriptInterface
    fun isNative(): Boolean = true

    @JavascriptInterface
    fun syncState(json: String) {
        AlarmStorage.saveSyncJson(activity, json)
        AlarmScheduler.rescheduleAll(activity)
    }

    @JavascriptInterface
    fun triggerAlarmNow(alarmJson: String) {
        activity.launchTestAlarm(alarmJson)
    }

    @JavascriptInterface
    fun pickMusicFile(targetContext: String) {
        activity.runOnUiThread {
            activity.openMusicPicker(targetContext)
        }
    }

    @JavascriptInterface
    fun cancelSnooze() {
        AlarmScheduler.cancelSnooze(activity)
    }

    @JavascriptInterface
    fun getPermissionStatus(): String {
        return activity.buildPermissionStatusJson().toString()
    }

    @JavascriptInterface
    fun requestAllPermissions() {
        activity.runOnUiThread {
            activity.requestRuntimePermissions()
        }
    }

    @JavascriptInterface
    fun openExactAlarmSettings() {
        activity.runOnUiThread {
            activity.openExactAlarmSettingsScreen()
        }
    }

    @JavascriptInterface
    fun openFullScreenIntentSettings() {
        activity.runOnUiThread {
            activity.openFullScreenIntentSettingsScreen()
        }
    }

    @JavascriptInterface
    fun openBatteryOptimizationSettings() {
        activity.runOnUiThread {
            activity.openBatteryOptimizationScreen()
        }
    }

    @JavascriptInterface
    fun getStatusSummary(): String {
        val status = activity.buildPermissionStatusJson()
        val obj = JSONObject()
        obj.put("platform", "android-native")
        obj.put("permissions", status)
        return obj.toString()
    }
}
