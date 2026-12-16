package com.wakespeak.alarm

import kotlin.math.max
import kotlin.math.min

object AnswerEvaluator {
    data class Result(
        val isCorrect: Boolean,
        val score: Int,
        val threshold: Int,
        val matchedText: String
    )

    private val NUMBER_WORDS = mapOf(
        "zero" to 0, "one" to 1, "two" to 2, "three" to 3, "four" to 4, "five" to 5,
        "six" to 6, "seven" to 7, "eight" to 8, "nine" to 9, "ten" to 10,
        "eleven" to 11, "twelve" to 12, "thirteen" to 13, "fourteen" to 14,
        "fifteen" to 15, "sixteen" to 16, "seventeen" to 17, "eighteen" to 18,
        "nineteen" to 19, "twenty" to 20, "thirty" to 30, "forty" to 40,
        "fifty" to 50, "sixty" to 60, "seventy" to 70, "eighty" to 80, "ninety" to 90
    )

    private fun wordsToNumberString(text: String): String? {
        val tokens = text.split(Regex("\\s+")).filter { it.isNotEmpty() }
        if (tokens.isEmpty()) return null
        var total = 0
        var current = 0
        var matchedAny = false
        for (token in tokens) {
            if (token == "and" || token == "a") continue
            val value = NUMBER_WORDS[token]
            when {
                value != null -> {
                    current += value
                    matchedAny = true
                }
                token == "hundred" -> {
                    current = (if (current == 0) 1 else current) * 100
                    matchedAny = true
                }
                token == "thousand" -> {
                    current = (if (current == 0) 1 else current) * 1000
                    total += current
                    current = 0
                    matchedAny = true
                }
                else -> return null
            }
        }
        return if (matchedAny) (total + current).toString() else null
    }

    fun normalizeText(input: String): String {
        var text = input.lowercase()
            .replace("'", "")
            .replace("’", "")
            .replace(Regex("[^a-z0-9\\s-]"), " ")
            .replace("-", " ")
            .replace(Regex("\\s+"), " ")
            .trim()
        text = text.replace(
            Regex("^(um+|uh+|ah+|well|so|it is|its|that is|thats|the answer is|answer is|my answer is|i think|i say|say)\\s+"),
            ""
        ).trim()
        val numStr = wordsToNumberString(text)
        if (numStr != null) return numStr
        return text.replace(Regex("^(a|an|the)\\s+"), "").trim()
    }

    private fun levenshtein(a: String, b: String): Int {
        val m = a.length
        val n = b.length
        if (m == 0) return n
        if (n == 0) return m
        val dp = Array(m + 1) { IntArray(n + 1) }
        for (i in 0..m) dp[i][0] = i
        for (j in 0..n) dp[0][j] = j
        for (i in 1..m) {
            for (j in 1..n) {
                val cost = if (a[i - 1] == b[j - 1]) 0 else 1
                dp[i][j] = min(min(dp[i - 1][j] + 1, dp[i][j - 1] + 1), dp[i - 1][j - 1] + cost)
            }
        }
        return dp[m][n]
    }

    private fun similarity(a: String, b: String): Double {
        if (a.isEmpty() || b.isEmpty()) return 0.0
        if (a == b) return 1.0
        val maxLen = max(a.length, b.length)
        return max(0.0, 1.0 - levenshtein(a, b).toDouble() / maxLen.toDouble())
    }

    fun evaluate(candidates: List<String>, acceptedAnswers: List<String>, sensitivity: String): Result {
        val threshold = when (sensitivity) {
            "lenient" -> 0.66
            "strict" -> 0.90
            else -> 0.78
        }
        val normAccepted = acceptedAnswers.map { normalizeText(it) }.filter { it.isNotEmpty() }
        var bestScore = 0.0
        var bestSpoken = candidates.firstOrNull() ?: ""
        val digitRegex = Regex("\\b\\d+\\b")

        for (raw in candidates) {
            val candNorm = normalizeText(raw)
            if (candNorm.isEmpty()) continue
            val digitsOnly = digitRegex.find(candNorm)?.value
            val candWords = candNorm.split(" ")

            for (acc in normAccepted) {
                var score = similarity(candNorm, acc)
                if (score < 0.95 && candWords.size > 1 && candWords.contains(acc)) {
                    score = 0.96
                } else if (score < 0.95 && acc.contains(" ") && candNorm.contains(acc)) {
                    score = 0.96
                }
                if (digitsOnly != null && digitsOnly == acc) {
                    score = 1.0
                }
                if (score > bestScore) {
                    bestScore = score
                    bestSpoken = raw
                }
            }
        }

        return Result(
            isCorrect = bestScore >= threshold,
            score = (bestScore * 100.0).toInt().coerceIn(0, 100),
            threshold = (threshold * 100.0).toInt(),
            matchedText = bestSpoken
        )
    }
}
