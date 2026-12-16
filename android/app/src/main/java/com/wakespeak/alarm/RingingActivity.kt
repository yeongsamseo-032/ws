package com.wakespeak.alarm

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class RingingActivity : AppCompatActivity(), TextToSpeech.OnInitListener {
    private val mainHandler = Handler(Looper.getMainLooper())
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var speechRecognizer: SpeechRecognizer? = null
    private var isListening = false

    private lateinit var syncState: NativeSyncState
    private lateinit var currentAlarm: AlarmItem
    private var questions: List<QuizItem> = emptyList()
    private var currentIndex = 0
    private var attempts = 0
    private var snoozeCount = 0
    private var hintShown = false
    private var holdStartMs = 0L
    private var holdActive = false
    private var answered = false

    private lateinit var badgeView: TextView
    private lateinit var muteBtn: Button
    private lateinit var clockView: TextView
    private lateinit var alarmLabelView: TextView
    private lateinit var questionView: TextView
    private lateinit var attemptView: TextView
    private lateinit var hintView: TextView
    private lateinit var transcriptView: TextView
    private lateinit var micBtn: Button
    private lateinit var answerInput: EditText
    private lateinit var snoozeBtn: Button
    private lateinit var holdBtn: Button

    private val clockRunnable = object : Runnable {
        override fun run() {
            val fmt = SimpleDateFormat("HH:mm", Locale.getDefault())
            clockView.text = fmt.format(Date())
            mainHandler.postDelayed(this, 1000L)
        }
    }

    private val holdRunnable = object : Runnable {
        override fun run() {
            if (!holdActive) return
            val elapsed = System.currentTimeMillis() - holdStartMs
            val left = ((3000L - elapsed).coerceAtLeast(0L) / 1000.0)
            holdBtn.text = String.format(Locale.KOREA, "계속 누르세요... %.1f초", left)
            if (elapsed >= 3000L) {
                holdActive = false
                dismissAlarm("비상 해제로 알람을 종료했습니다.")
                return
            }
            mainHandler.postDelayed(this, 100L)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableLockScreenDisplay()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                Toast.makeText(
                    this@RingingActivity,
                    "영어 퀴즈를 풀거나 비상 해제 버튼을 3초간 누르세요.",
                    Toast.LENGTH_SHORT
                ).show()
            }
        })

        syncState = AlarmStorage.loadState(this)
        val testJson = intent.getStringExtra(AlarmForegroundService.EXTRA_TEST_ALARM_JSON)
            ?: AlarmForegroundService.activeTestAlarmJson
        val alarmId = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID)
            ?: AlarmForegroundService.activeAlarmId
        snoozeCount = intent.getIntExtra(
            AlarmScheduler.EXTRA_SNOOZE_COUNT,
            AlarmForegroundService.activeSnoozeCount
        )

        currentAlarm = AlarmStorage.parseAlarmJson(testJson)
            ?: syncState.alarms.find { it.id == alarmId }
            ?: AlarmItem(
                id = alarmId ?: "alarm-fallback",
                hour = 7,
                minute = 0,
                days = emptyList(),
                onceDate = "",
                label = "영어 퀴즈 알람",
                category = "daily",
                difficulty = "medium",
                quizCount = 1,
                soundEnabled = true,
                ringtone = syncState.defaultRingtone,
                readAloud = syncState.autoSpeak,
                vibrateEnabled = true,
                vibratePattern = "basic",
                snoozeEnabled = true,
                snoozeInterval = 5,
                snoozeRepeats = 3,
                skipHolidays = false,
                enabled = true
            )

        questions = pickQuestions(syncState.quizzes, currentAlarm.category, currentAlarm.difficulty, currentAlarm.quizCount)
        buildUi()
        renderCurrentQuestion()

        tts = TextToSpeech(this, this)
        mainHandler.post(clockRunnable)
    }

    private fun enableLockScreenDisplay() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                    WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
            )
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }

    private fun dp(value: Int): Int {
        return TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            resources.displayMetrics
        ).toInt()
    }

    private fun roundedBg(fillHex: String, strokeHex: String? = null, radiusDp: Int = 18): GradientDrawable {
        return GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = dp(radiusDp).toFloat()
            setColor(Color.parseColor(fillHex))
            if (strokeHex != null) setStroke(dp(1), Color.parseColor(strokeHex))
        }
    }

    private fun buildUi() {
        val scroll = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#050814"))
            isFillViewport = true
        }

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(36), dp(20), dp(28))
            gravity = Gravity.CENTER_HORIZONTAL
        }

        // Top bar
        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }
        badgeView = TextView(this).apply {
            text = "ALARM · 1/1"
            setTextColor(Color.parseColor("#FFD8C7"))
            textSize = 12f
            setTypeface(null, Typeface.BOLD)
            setPadding(dp(12), dp(6), dp(12), dp(6))
            background = roundedBg("#33FF8A5B", "#66FF8A5B", 99)
        }
        val spacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(0, 1, 1f)
        }
        muteBtn = Button(this).apply {
            text = if (AlarmForegroundService.isMuted) "소리 켜기" else "음소거"
            setTextColor(Color.WHITE)
            textSize = 12f
            isAllCaps = false
            background = roundedBg("#22FFFFFF", "#44FFFFFF", 99)
            setPadding(dp(14), dp(6), dp(14), dp(6))
            setOnClickListener {
                startService(Intent(this@RingingActivity, AlarmForegroundService::class.java).apply {
                    action = AlarmForegroundService.ACTION_TOGGLE_MUTE
                })
                val nextMuted = !AlarmForegroundService.isMuted
                text = if (nextMuted) "소리 켜기" else "음소거"
            }
        }
        topBar.addView(badgeView)
        topBar.addView(spacer)
        topBar.addView(muteBtn)
        root.addView(topBar)

        // Clock & alarm title
        clockView = TextView(this).apply {
            text = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date())
            setTextColor(Color.WHITE)
            textSize = 62f
            setTypeface(null, Typeface.BOLD)
            gravity = Gravity.CENTER
            setPadding(0, dp(20), 0, dp(2))
        }
        root.addView(clockView)

        alarmLabelView = TextView(this).apply {
            text = "WakeSpeak · ${currentAlarm.label} (최대 음량 100%)"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 14f
            setTypeface(null, Typeface.BOLD)
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, dp(20))
        }
        root.addView(alarmLabelView)

        // Quiz card
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(18), dp(18), dp(18))
            background = roundedBg("#11182E", "#335B6CFF", 22)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }
        attemptView = TextView(this).apply {
            text = "시도 0회"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12f
        }
        questionView = TextView(this).apply {
            text = ""
            setTextColor(Color.WHITE)
            textSize = 20f
            setTypeface(null, Typeface.BOLD)
            setPadding(0, dp(8), 0, dp(14))
        }
        val utilRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val listenBtn = Button(this).apply {
            text = "문제 듣기"
            textSize = 12f
            isAllCaps = false
            setTextColor(Color.parseColor("#BAE6FD"))
            background = roundedBg("#1F38BDF8", "#4438BDF8", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(38), 1f).apply { marginEnd = dp(6) }
            setOnClickListener { speakCurrentQuestion() }
        }
        val hintBtn = Button(this).apply {
            text = "힌트 보기"
            textSize = 12f
            isAllCaps = false
            setTextColor(Color.parseColor("#FDE68A"))
            background = roundedBg("#1FFDE047", "#44FDE047", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(38), 1f).apply { marginEnd = dp(6) }
            setOnClickListener { showHint() }
        }
        val skipBtn = Button(this).apply {
            text = "다른 문제"
            textSize = 12f
            isAllCaps = false
            setTextColor(Color.parseColor("#E2E8F0"))
            background = roundedBg("#1FFFFFFF", "#33FFFFFF", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(38), 1f)
            setOnClickListener { replaceCurrentQuestion() }
        }
        utilRow.addView(listenBtn)
        utilRow.addView(hintBtn)
        utilRow.addView(skipBtn)

        hintView = TextView(this).apply {
            visibility = View.GONE
            setTextColor(Color.parseColor("#FDE68A"))
            textSize = 13f
            setPadding(dp(12), dp(10), dp(12), dp(10))
            background = roundedBg("#1FFDE047", "#33FDE047", 12)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(12) }
        }
        card.addView(attemptView)
        card.addView(questionView)
        card.addView(utilRow)
        card.addView(hintView)
        root.addView(card)

        // Voice button
        micBtn = Button(this).apply {
            text = "🎙 영어로 정답 말하기"
            textSize = 16f
            setTypeface(null, Typeface.BOLD)
            isAllCaps = false
            setTextColor(Color.WHITE)
            background = roundedBg("#5B6CFF", "#8838BDF8", 99)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(56)
            ).apply { topMargin = dp(20) }
            setOnClickListener { toggleVoiceRecognition() }
        }
        root.addView(micBtn)

        transcriptView = TextView(this).apply {
            text = "마이크 버튼을 눌러 영어로 정답을 말하세요"
            setTextColor(Color.parseColor("#CBD5E1"))
            textSize = 13f
            gravity = Gravity.CENTER
            setPadding(dp(12), dp(10), dp(12), dp(10))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(8) }
        }
        root.addView(transcriptView)

        // Typed answer fallback
        val formRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(10) }
        }
        answerInput = EditText(this).apply {
            hint = "직접 영어 입력 (마이크 없는 환경용)"
            setHintTextColor(Color.parseColor("#64748B"))
            setTextColor(Color.WHITE)
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
            background = roundedBg("#0F172A", "#3394A3B8", 14)
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginEnd = dp(8)
            }
        }
        val submitBtn = Button(this).apply {
            text = "제출"
            isAllCaps = false
            setTextColor(Color.WHITE)
            setTypeface(null, Typeface.BOLD)
            background = roundedBg("#22C55E", null, 14)
            setOnClickListener {
                val txt = answerInput.text.toString().trim()
                if (txt.isNotEmpty()) evaluateSubmission(listOf(txt))
            }
        }
        formRow.addView(answerInput)
        formRow.addView(submitBtn)
        root.addView(formRow)

        val bottomSpacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(1, 0, 1f)
        }
        root.addView(bottomSpacer)

        // Snooze button
        snoozeBtn = Button(this).apply {
            text = "${currentAlarm.snoozeInterval}분 후 다시 울림"
            isAllCaps = false
            setTextColor(Color.parseColor("#BAE6FD"))
            setTypeface(null, Typeface.BOLD)
            background = roundedBg("#1E38BDF8", "#5538BDF8", 16)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(48)
            ).apply { topMargin = dp(18) }
            visibility = if (currentAlarm.snoozeEnabled && snoozeCount < currentAlarm.snoozeRepeats) {
                View.VISIBLE
            } else {
                View.GONE
            }
            setOnClickListener { snoozeAlarm() }
        }
        root.addView(snoozeBtn)

        // Emergency hold 3s
        holdBtn = Button(this).apply {
            text = "비상 해제: 3초간 길게 누르기"
            isAllCaps = false
            setTextColor(Color.parseColor("#FCA5A5"))
            background = roundedBg("#22EF4444", "#55EF4444", 16)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(48)
            ).apply { topMargin = dp(10) }
            setOnTouchListener { _, event ->
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> {
                        holdActive = true
                        holdStartMs = System.currentTimeMillis()
                        mainHandler.post(holdRunnable)
                        true
                    }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                        holdActive = false
                        mainHandler.removeCallbacks(holdRunnable)
                        text = "비상 해제: 3초간 길게 누르기"
                        true
                    }
                    else -> false
                }
            }
        }
        root.addView(holdBtn)

        scroll.addView(root)
        setContentView(scroll)
    }

    private fun pickQuestions(pool: List<QuizItem>, category: String, difficulty: String, count: Int): List<QuizItem> {
        val safePool = if (pool.isNotEmpty()) pool else AlarmStorage.defaultFallbackQuizzes()
        var filtered = if (category != "all") safePool.filter { it.category == category } else safePool
        if (filtered.isEmpty()) filtered = safePool
        if (difficulty != "all") {
            val byDiff = filtered.filter { it.difficulty == difficulty }
            if (byDiff.isNotEmpty()) filtered = byDiff
        }
        val shuffled = filtered.shuffled()
        val target = count.coerceIn(1, 3)
        return List(target) { idx -> shuffled[idx % shuffled.size] }
    }

    private fun renderCurrentQuestion() {
        val q = questions.getOrNull(currentIndex) ?: return
        hintShown = false
        badgeView.text = "ALARM · ${currentIndex + 1}/${questions.size}"
        attemptView.text = "${q.category.uppercase(Locale.US)} · ${q.difficulty.uppercase(Locale.US)} · 시도 ${attempts}회"
        questionView.text = q.question
        hintView.visibility = View.GONE
        hintView.text = ""
        transcriptView.setTextColor(Color.parseColor("#CBD5E1"))
        transcriptView.text = "마이크 버튼을 눌러 영어로 정답을 말하세요"
        answerInput.setText("")
    }

    private fun showHint() {
        val q = questions.getOrNull(currentIndex) ?: return
        hintShown = true
        val parts = mutableListOf<String>()
        if (q.hintKo.isNotBlank()) parts.add("💡 ${q.hintKo}")
        if (q.hintEn.isNotBlank()) parts.add("(${q.hintEn})")
        hintView.text = parts.joinToString(" ")
        hintView.visibility = View.VISIBLE
    }

    private fun replaceCurrentQuestion() {
        val cur = questions.getOrNull(currentIndex)
        val candidates = syncState.quizzes.filter { it.id != cur?.id }
        val replacement = pickQuestions(
            if (candidates.isNotEmpty()) candidates else syncState.quizzes,
            currentAlarm.category,
            currentAlarm.difficulty,
            1
        ).firstOrNull() ?: return
        questions = questions.toMutableList().apply { set(currentIndex, replacement) }
        renderCurrentQuestion()
    }

    private fun evaluateSubmission(candidates: List<String>) {
        if (answered) return
        val q = questions.getOrNull(currentIndex) ?: return
        attempts += 1
        attemptView.text = "${q.category.uppercase(Locale.US)} · ${q.difficulty.uppercase(Locale.US)} · 시도 ${attempts}회"

        val result = AnswerEvaluator.evaluate(candidates, q.answers, syncState.sensitivity)
        if (result.isCorrect) {
            transcriptView.setTextColor(Color.parseColor("#4ADE80"))
            transcriptView.text = "정답! \"${result.matchedText}\" (${result.score}%)"
            stopListening()
            answered = true
            mainHandler.postDelayed({
                answered = false
                if (currentIndex + 1 < questions.size) {
                    currentIndex += 1
                    renderCurrentQuestion()
                    if (syncState.autoSpeak && currentAlarm.readAloud) speakCurrentQuestion()
                } else {
                    dismissAlarm("Good Morning! 정답으로 알람을 해제했습니다.")
                }
            }, 650L)
        } else {
            transcriptView.setTextColor(Color.parseColor("#FCA5A5"))
            transcriptView.text = "오답: \"${result.matchedText}\" (${result.score}% / 기준 ${result.threshold}%)"
            if (syncState.autoHintOnFail && attempts >= 2 && !hintShown) {
                showHint()
            }
        }
    }

    private fun toggleVoiceRecognition() {
        if (isListening) {
            stopListening()
            return
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            transcriptView.setTextColor(Color.parseColor("#FCA5A5"))
            transcriptView.text = "마이크 권한이 없습니다. 아래 직접 입력창을 사용하세요."
            return
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            transcriptView.setTextColor(Color.parseColor("#FCA5A5"))
            transcriptView.text = "이 기기에서 음성인식을 사용할 수 없습니다. 아래 직접 입력창을 사용하세요."
            return
        }

        tts?.stop()
        if (speechRecognizer == null) {
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this).apply {
                setRecognitionListener(object : RecognitionListener {
                    override fun onReadyForSpeech(params: Bundle?) {
                        isListening = true
                        micBtn.text = "🛑 듣는 중... 영어로 크게 말하세요"
                        transcriptView.setTextColor(Color.parseColor("#38BDF8"))
                        transcriptView.text = "듣고 있어요..."
                    }
                    override fun onBeginningOfSpeech() {}
                    override fun onRmsChanged(rmsdB: Float) {}
                    override fun onBufferReceived(buffer: ByteArray?) {}
                    override fun onEndOfSpeech() {}
                    override fun onError(error: Int) {
                        isListening = false
                        micBtn.text = "🎙 영어로 정답 말하기"
                        transcriptView.setTextColor(Color.parseColor("#FCA5A5"))
                        transcriptView.text = "음성인식 오류($error) — 다시 눌러 말씀하거나 아래에 입력하세요."
                    }
                    override fun onResults(results: Bundle?) {
                        isListening = false
                        micBtn.text = "🎙 영어로 정답 말하기"
                        val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        if (!matches.isNullOrEmpty()) {
                            evaluateSubmission(matches)
                        }
                    }
                    override fun onPartialResults(partialResults: Bundle?) {
                        val partial = partialResults
                            ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            ?.firstOrNull()
                        if (!partial.isNullOrBlank()) {
                            transcriptView.text = "인식 중: \"$partial\""
                        }
                    }
                    override fun onEvent(eventType: Int, params: Bundle?) {}
                })
            }
        }

        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US")
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "en-US")
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
        }
        try {
            speechRecognizer?.startListening(intent)
        } catch (_e: Exception) {
            isListening = false
            transcriptView.text = "음성인식을 시작하지 못했습니다. 아래에 직접 입력하세요."
        }
    }

    private fun stopListening() {
        isListening = false
        micBtn.text = "🎙 영어로 정답 말하기"
        try {
            speechRecognizer?.cancel()
        } catch (_e: Exception) {
            // Ignore
        }
    }

    private fun speakCurrentQuestion() {
        if (!ttsReady) return
        val q = questions.getOrNull(currentIndex) ?: return
        val params = Bundle().apply {
            putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f)
        }
        tts?.speak(q.question, TextToSpeech.QUEUE_FLUSH, params, "ws_q_${System.currentTimeMillis()}")
    }

    private fun snoozeAlarm() {
        stopListening()
        tts?.stop()
        startService(Intent(this, AlarmForegroundService::class.java).apply {
            action = AlarmForegroundService.ACTION_SNOOZE_ALARM
        })
        Toast.makeText(this, "${currentAlarm.snoozeInterval}분 후에 알람이 다시 울립니다.", Toast.LENGTH_SHORT).show()
        finish()
    }

    private fun dismissAlarm(message: String) {
        stopListening()
        tts?.stop()
        startService(Intent(this, AlarmForegroundService::class.java).apply {
            action = AlarmForegroundService.ACTION_STOP_ALARM
        })
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
        finish()
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = Locale.US
            tts?.setSpeechRate(0.94f)
            ttsReady = true
            if (currentAlarm.readAloud && syncState.autoSpeak) {
                mainHandler.postDelayed({ speakCurrentQuestion() }, 500L)
            }
        }
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        stopListening()
        try {
            speechRecognizer?.destroy()
        } catch (_e: Exception) {
            // Ignore
        }
        speechRecognizer = null
        try {
            tts?.stop()
            tts?.shutdown()
        } catch (_e: Exception) {
            // Ignore
        }
        tts = null
        super.onDestroy()
    }
}
