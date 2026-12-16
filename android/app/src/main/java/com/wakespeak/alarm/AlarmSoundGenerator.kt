package com.wakespeak.alarm

import android.content.Context
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

object AlarmSoundGenerator {
    private const val SAMPLE_RATE = 22050

    fun getOrCreateToneFile(context: Context, toneId: String): File {
        val safeId = when (toneId) {
            "sharp-pulse", "urgent-siren", "soft-chime" -> toneId
            else -> "galaxy-morning"
        }
        val outFile = File(context.cacheDir, "wakespeak_tone_$safeId.wav")
        if (outFile.exists() && outFile.length() > 1024L) {
            return outFile
        }

        val durationSec = 2.4
        val totalSamples = (SAMPLE_RATE * durationSec).toInt()
        val pcm = ShortArray(totalSamples)

        for (i in 0 until totalSamples) {
            val t = i.toDouble() / SAMPLE_RATE
            val sample = when (safeId) {
                "sharp-pulse" -> {
                    val beat = (t * 4.0) % 1.0
                    val freq = if ((t * 2.0).toInt() % 2 == 0) 880.0 else 1174.66
                    val env = if (beat < 0.45) exp(-beat * 3.0) else 0.0
                    val sq = if (sin(2.0 * PI * freq * t) >= 0.0) 0.72 else -0.72
                    sq * env
                }
                "urgent-siren" -> {
                    val high = (t * 2.5).toInt() % 2 == 0
                    val f1 = if (high) 980.0 else 720.0
                    val f2 = if (high) 1470.0 else 1080.0
                    val w1 = 2.0 * ((t * f1) % 1.0) - 1.0
                    val w2 = sin(2.0 * PI * f2 * t)
                    (0.55 * w1 + 0.35 * w2) * 0.92
                }
                "soft-chime" -> {
                    val step = (t / 0.8).toInt() % 3
                    val localT = t % 0.8
                    val env = exp(-localT * 3.2) * (if (localT < 0.015) localT / 0.015 else 1.0)
                    val chord = when (step) {
                        0 -> doubleArrayOf(440.0, 554.37, 659.25)
                        1 -> doubleArrayOf(392.0, 493.88, 587.33)
                        else -> doubleArrayOf(523.25, 659.25, 783.99)
                    }
                    ((sin(2.0 * PI * chord[0] * t) + sin(2.0 * PI * chord[1] * t) + sin(2.0 * PI * chord[2] * t)) / 3.0) * env * 0.95
                }
                else -> { // galaxy-morning
                    val notes = doubleArrayOf(523.25, 659.25, 783.99, 1046.5, 783.99, 659.25)
                    val noteLen = 0.4
                    val idx = (t / noteLen).toInt() % notes.size
                    val localT = t % noteLen
                    val f = notes[idx]
                    val env = exp(-localT * 4.5) * (if (localT < 0.012) localT / 0.012 else 1.0)
                    val main = sin(2.0 * PI * f * t)
                    val overtone = 0.32 * sin(2.0 * PI * (f * 2.0) * t)
                    val bass = if (idx % 2 == 0) 0.28 * sin(2.0 * PI * (f / 2.0) * t) else 0.0
                    ((main + overtone + bass) / 1.4) * env
                }
            }
            val clamped = sample.coerceIn(-1.0, 1.0)
            pcm[i] = (clamped * 32000.0).toInt().toShort()
        }

        writeWav(outFile, pcm)
        return outFile
    }

    private fun writeWav(file: File, pcm: ShortArray) {
        val dataSize = pcm.size * 2
        val header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN)
        header.put("RIFF".toByteArray(Charsets.US_ASCII))
        header.putInt(36 + dataSize)
        header.put("WAVE".toByteArray(Charsets.US_ASCII))
        header.put("fmt ".toByteArray(Charsets.US_ASCII))
        header.putInt(16) // PCM chunk size
        header.putShort(1) // AudioFormat PCM
        header.putShort(1) // Mono
        header.putInt(SAMPLE_RATE)
        header.putInt(SAMPLE_RATE * 2) // ByteRate
        header.putShort(2) // BlockAlign
        header.putShort(16) // BitsPerSample
        header.put("data".toByteArray(Charsets.US_ASCII))
        header.putInt(dataSize)

        val pcmBuf = ByteBuffer.allocate(dataSize).order(ByteOrder.LITTLE_ENDIAN)
        for (s in pcm) pcmBuf.putShort(s)

        FileOutputStream(file).use { fos ->
            fos.write(header.array())
            fos.write(pcmBuf.array())
        }
    }
}
