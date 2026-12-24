package com.example.tanimasters.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

enum class SoundEffect {
    BUTTON_CLICK,
    GAME_SELECT,
    PIECE_SELECT,
    PIECE_PLACE,
    PIECE_MOVE,
    PIECE_CAPTURE,
    TURN_CHANGE,
    BOT_THINK,
    WINNING_MOVE,
    VICTORY,
    GAME_OVER,
    DRAW,
    REMATCH
}

/**
 * Original procedural audio engine synthesizing crisp musical sound effects and
 * a relaxing pentatonic background music loop directly with AudioTrack.
 */
class SoundEngine(context: Context) {

    private val appContext = context.applicationContext
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val sampleRate = 22_050

    @Volatile private var soundEnabled: Boolean = true
    @Volatile private var musicEnabled: Boolean = true
    @Volatile private var vibrationEnabled: Boolean = true
    @Volatile private var soundVolume: Float = 0.85f
    @Volatile private var musicVolume: Float = 0.35f

    private var musicJob: Job? = null
    private var musicTrack: AudioTrack? = null
    private var appInForeground: Boolean = true

    fun updateSettings(
        soundEnabled: Boolean,
        musicEnabled: Boolean,
        vibrationEnabled: Boolean,
        soundVolume: Float,
        musicVolume: Float
    ) {
        this.soundEnabled = soundEnabled
        this.musicEnabled = musicEnabled
        this.vibrationEnabled = vibrationEnabled
        this.soundVolume = soundVolume.coerceIn(0f, 1f)
        this.musicVolume = musicVolume.coerceIn(0f, 1f)

        if (musicEnabled && appInForeground && this.musicVolume > 0.01f) {
            startMusicIfNeeded()
        } else {
            stopMusic()
        }
    }

    fun onResume() {
        appInForeground = true
        if (musicEnabled && musicVolume > 0.01f) {
            startMusicIfNeeded()
        }
    }

    fun onPause() {
        appInForeground = false
        stopMusic()
    }

    fun release() {
        stopMusic()
        scope.cancel()
    }

    fun play(effect: SoundEffect) {
        if (vibrationEnabled) {
            when (effect) {
                SoundEffect.PIECE_CAPTURE, SoundEffect.WINNING_MOVE, SoundEffect.VICTORY -> vibrate(45L)
                SoundEffect.PIECE_PLACE, SoundEffect.PIECE_MOVE -> vibrate(18L)
                SoundEffect.PIECE_SELECT, SoundEffect.BUTTON_CLICK, SoundEffect.GAME_SELECT -> vibrate(10L)
                SoundEffect.GAME_OVER -> vibrate(70L)
                else -> Unit
            }
        }
        if (!soundEnabled || soundVolume <= 0.01f) return

        scope.launch {
            try {
                val pcm = buildEffectPcm(effect)
                playStaticPcm(pcm, soundVolume)
            } catch (_: Throwable) {
                // Gracefully ignore audio errors on headless/restricted devices
            }
        }
    }

    private fun vibrate(durationMs: Long) {
        try {
            val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                appContext.getSystemService(VibratorManager::class.java)?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                appContext.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
            if (vibrator?.hasVibrator() == true) {
                vibrator.vibrate(
                    VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE)
                )
            }
        } catch (_: Throwable) {
            // Safe no-op
        }
    }

    private fun startMusicIfNeeded() {
        if (musicJob?.isActive == true) return
        musicJob = scope.launch {
            try {
                val loopSamples = buildBackgroundLoop()
                val minBuf = AudioTrack.getMinBufferSize(
                    sampleRate,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT
                ).coerceAtLeast(4096)

                val track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(minBuf * 2)
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .build()

                musicTrack = track
                track.play()

                val chunkSize = 2048
                val scaled = ShortArray(chunkSize)
                var offset = 0
                while (isActive && musicEnabled && appInForeground) {
                    val vol = (musicVolume * 0.42f).coerceIn(0f, 1f)
                    val remaining = loopSamples.size - offset
                    val n = minOf(chunkSize, remaining)
                    for (i in 0 until n) {
                        scaled[i] = (loopSamples[offset + i] * vol).toInt()
                            .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
                    }
                    track.write(scaled, 0, n)
                    offset += n
                    if (offset >= loopSamples.size) offset = 0
                }
            } catch (_: Throwable) {
                // Ignore audio output errors cleanly
            } finally {
                try {
                    musicTrack?.stop()
                    musicTrack?.release()
                } catch (_: Throwable) { }
                musicTrack = null
            }
        }
    }

    private fun stopMusic() {
        musicJob?.cancel()
        musicJob = null
        try {
            musicTrack?.pause()
            musicTrack?.flush()
            musicTrack?.release()
        } catch (_: Throwable) { }
        musicTrack = null
    }

    private fun playStaticPcm(samples: ShortArray, volume: Float) {
        val byteSize = samples.size * 2
        if (byteSize <= 0) return
        val track = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(sampleRate)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build()
            )
            .setBufferSizeInBytes(byteSize)
            .setTransferMode(AudioTrack.MODE_STATIC)
            .build()

        track.write(samples, 0, samples.size)
        track.setVolume(volume.coerceIn(0f, 1f))
        track.play()
        // Wait roughly duration before releasing
        val durationMs = (samples.size * 1000L / sampleRate) + 60L
        Thread.sleep(durationMs)
        track.stop()
        track.release()
    }

    private fun buildEffectPcm(effect: SoundEffect): ShortArray {
        return when (effect) {
            SoundEffect.BUTTON_CLICK -> synthSequence(listOf(Tone(660.0, 0.045, 0.35, 10.0)))
            SoundEffect.GAME_SELECT -> synthSequence(
                listOf(Tone(523.25, 0.07, 0.38, 6.0), Tone(783.99, 0.11, 0.42, 5.0))
            )
            SoundEffect.PIECE_SELECT -> synthSequence(listOf(Tone(880.0, 0.06, 0.30, 12.0)))
            SoundEffect.PIECE_PLACE -> synthSequence(
                listOf(Tone(392.0, 0.055, 0.42, 14.0), Tone(523.25, 0.07, 0.28, 12.0))
            )
            SoundEffect.PIECE_MOVE -> synthGlide(340.0, 560.0, 0.11, 0.32)
            SoundEffect.PIECE_CAPTURE -> synthSequence(
                listOf(
                    Tone(587.33, 0.065, 0.45, 9.0),
                    Tone(880.0, 0.075, 0.48, 8.0),
                    Tone(1174.66, 0.14, 0.45, 6.0)
                )
            )
            SoundEffect.TURN_CHANGE -> synthSequence(listOf(Tone(440.0, 0.06, 0.22, 10.0)))
            SoundEffect.BOT_THINK -> synthSequence(listOf(Tone(330.0, 0.05, 0.16, 12.0)))
            SoundEffect.WINNING_MOVE -> synthSequence(
                listOf(
                    Tone(523.25, 0.09, 0.45, 6.0),
                    Tone(659.25, 0.09, 0.45, 6.0),
                    Tone(783.99, 0.10, 0.48, 5.0),
                    Tone(1046.5, 0.22, 0.50, 4.0)
                )
            )
            SoundEffect.VICTORY -> synthSequence(
                listOf(
                    Tone(523.25, 0.11, 0.48, 5.0),
                    Tone(659.25, 0.11, 0.48, 5.0),
                    Tone(783.99, 0.12, 0.50, 4.0),
                    Tone(1046.50, 0.18, 0.52, 3.5),
                    Tone(783.99, 0.10, 0.44, 5.0),
                    Tone(1046.50, 0.34, 0.55, 2.8)
                )
            )
            SoundEffect.DRAW -> synthSequence(
                listOf(
                    Tone(523.25, 0.14, 0.38, 4.5),
                    Tone(440.0, 0.14, 0.38, 4.5),
                    Tone(493.88, 0.22, 0.35, 3.5)
                )
            )
            SoundEffect.GAME_OVER -> synthSequence(
                listOf(
                    Tone(440.0, 0.14, 0.42, 4.5),
                    Tone(392.0, 0.14, 0.42, 4.5),
                    Tone(329.63, 0.26, 0.40, 3.2)
                )
            )
            SoundEffect.REMATCH -> synthSequence(
                listOf(Tone(493.88, 0.07, 0.36, 7.0), Tone(659.25, 0.09, 0.40, 6.0), Tone(987.77, 0.14, 0.42, 5.0))
            )
        }
    }

    private data class Tone(val freq: Double, val durationSec: Double, val amp: Double, val decay: Double)

    private fun synthSequence(tones: List<Tone>): ShortArray {
        val total = tones.sumOf { (it.durationSec * sampleRate).toInt() }
        val out = ShortArray(total)
        var pos = 0
        for (tone in tones) {
            val n = (tone.durationSec * sampleRate).toInt()
            for (i in 0 until n) {
                val t = i.toDouble() / sampleRate
                val attack = (i / (sampleRate * 0.004)).coerceAtMost(1.0)
                val env = attack * exp(-t * tone.decay)
                val wave = 0.72 * sin(2.0 * PI * tone.freq * t) +
                    0.22 * sin(4.0 * PI * tone.freq * t) +
                    0.06 * sin(6.0 * PI * tone.freq * t)
                out[pos + i] = (wave * env * tone.amp * Short.MAX_VALUE).toInt()
                    .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
            }
            pos += n
        }
        return out
    }

    private fun synthGlide(startFreq: Double, endFreq: Double, durationSec: Double, amp: Double): ShortArray {
        val n = (durationSec * sampleRate).toInt()
        val out = ShortArray(n)
        var phase = 0.0
        for (i in 0 until n) {
            val frac = i.toDouble() / n
            val freq = startFreq + (endFreq - startFreq) * frac
            phase += 2.0 * PI * freq / sampleRate
            val env = sin(PI * frac)
            out[i] = (sin(phase) * env * amp * Short.MAX_VALUE).toInt()
                .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
        }
        return out
    }

    /** Builds a gentle, relaxing 8-second royal pentatonic arpeggio + warm pad loop. */
    private fun buildBackgroundLoop(): ShortArray {
        val loopSeconds = 8.0
        val total = (loopSeconds * sampleRate).toInt()
        val out = ShortArray(total)

        // D major / pentatonic warm royal feel
        val notes = doubleArrayOf(
            293.66, 369.99, 440.00, 587.33,
            329.63, 440.00, 493.88, 659.25,
            246.94, 369.99, 440.00, 587.33,
            220.00, 329.63, 440.00, 554.37
        )
        val noteDur = loopSeconds / notes.size
        val noteSamples = (noteDur * sampleRate).toInt()

        for (i in 0 until total) {
            val t = i.toDouble() / sampleRate
            val chordIdx = (i / (noteSamples * 4)).coerceIn(0, 3)
            val padFreq = when (chordIdx) {
                0 -> 146.83 // D3
                1 -> 164.81 // E3
                2 -> 123.47 // B2
                else -> 110.0 // A2
            }
            val padWave = 0.14 * sin(2.0 * PI * padFreq * t) + 0.08 * sin(2.0 * PI * padFreq * 1.5 * t)

            val noteIdx = (i / noteSamples).coerceIn(0, notes.lastIndex)
            val localIdx = i % noteSamples
            val localT = localIdx.toDouble() / sampleRate
            val pluckAttack = (localIdx / (sampleRate * 0.015)).coerceAtMost(1.0)
            val pluckEnv = pluckAttack * exp(-localT * 4.5)
            val pluckFreq = notes[noteIdx]
            val pluck = 0.22 * pluckEnv * (sin(2.0 * PI * pluckFreq * localT) + 0.25 * sin(4.0 * PI * pluckFreq * localT))

            // Smooth crossfade at loop boundaries
            val fadeSamples = (0.04 * sampleRate).toInt()
            val boundaryEnv = when {
                i < fadeSamples -> i.toDouble() / fadeSamples
                i > total - fadeSamples -> (total - i).toDouble() / fadeSamples
                else -> 1.0
            }

            val sample = (padWave + pluck) * boundaryEnv
            out[i] = (sample * Short.MAX_VALUE * 0.75).toInt()
                .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
        }
        return out
    }
}
