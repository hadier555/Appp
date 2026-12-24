package com.example.tanimasters.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.VolumeOff
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.tanimasters.game.common.GameMode
import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.MatchResultSummary
import com.example.tanimasters.ui.i18n.LocalizedLabels
import com.example.tanimasters.ui.theme.GoldenAmber
import com.example.tanimasters.ui.theme.GoldenDeep
import com.example.tanimasters.ui.theme.GoldenSoft
import com.example.tanimasters.ui.theme.GoldenYellow
import com.example.tanimasters.ui.theme.HardPink
import com.example.tanimasters.ui.theme.Lavender
import com.example.tanimasters.ui.theme.LavenderLight
import com.example.tanimasters.ui.theme.LightPurple
import com.example.tanimasters.ui.theme.NeonPurple
import com.example.tanimasters.ui.theme.PinkAccent
import com.example.tanimasters.ui.theme.PureWhite
import com.example.tanimasters.ui.theme.RoyalPurple
import com.example.tanimasters.ui.theme.RoyalPurpleDarkText
import com.example.tanimasters.ui.theme.RoyalPurpleDeep
import com.example.tanimasters.ui.theme.RoyalPurpleMutedText
import com.example.tanimasters.ui.theme.SkyBlue
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

private data class ConfettiPiece(
    val xFrac: Float,
    val startOffset: Float,
    val speed: Float,
    val sizeDp: Float,
    val color: Color,
    val wobble: Float
)

/**
 * Full-screen Victory fireworks & golden confetti celebration layer.
 */
@Composable
fun FireworksConfettiOverlay(modifier: Modifier = Modifier) {
    val palette = remember {
        listOf(GoldenYellow, PinkAccent, NeonPurple, SkyBlue, PureWhite, GoldenAmber)
    }
    val confetti = remember {
        val rng = Random(42)
        List(56) { i ->
            ConfettiPiece(
                xFrac = rng.nextFloat(),
                startOffset = rng.nextFloat(),
                speed = 0.65f + rng.nextFloat() * 0.7f,
                sizeDp = 7f + rng.nextFloat() * 8f,
                color = palette[i % palette.size],
                wobble = rng.nextFloat() * 40f
            )
        }
    }
    val infinite = rememberInfiniteTransition(label = "victory_fx")
    val progress by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(3800, easing = LinearEasing), RepeatMode.Restart),
        label = "confetti_fall"
    )
    val burst by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1900, easing = LinearEasing), RepeatMode.Restart),
        label = "firework_burst"
    )

    Canvas(modifier = modifier.fillMaxSize()) {
        val w = size.width
        val h = size.height

        // Two shimmering firework bursts at top left & top right
        val bursts = listOf(
            Offset(w * 0.22f, h * 0.22f),
            Offset(w * 0.78f, h * 0.19f),
            Offset(w * 0.50f, h * 0.14f)
        )
        bursts.forEachIndexed { idx, center ->
            val t = (burst + idx * 0.33f) % 1f
            val alpha = (1f - t).coerceIn(0f, 1f)
            val maxR = w * 0.22f
            val r = maxR * t
            for (k in 0 until 12) {
                val angle = k * (2.0 * PI / 12.0)
                val p = center + Offset((cos(angle) * r).toFloat(), (sin(angle) * r).toFloat())
                drawCircle(
                    color = palette[(k + idx) % palette.size].copy(alpha = alpha * 0.85f),
                    radius = (6f - t * 3f).coerceAtLeast(2f),
                    center = p
                )
            }
        }

        // Falling golden & purple confetti ribbons
        confetti.forEach { piece ->
            val yFrac = (piece.startOffset + progress * piece.speed) % 1.15f - 0.1f
            val x = piece.xFrac * w + sin(progress * 2 * PI + piece.wobble).toFloat() * 18f
            val y = yFrac * h
            drawRect(
                color = piece.color.copy(alpha = 0.9f),
                topLeft = Offset(x, y),
                size = Size(piece.sizeDp * 1.4f, piece.sizeDp * 0.8f)
            )
        }
    }
}

/**
 * Victory / Draw / Game Over celebration popup.
 */
@Composable
fun MatchResultOverlay(
    result: MatchResultSummary?,
    labels: LocalizedLabels,
    onRematch: () -> Unit,
    onChangeGame: () -> Unit,
    onHome: () -> Unit
) {
    AnimatedVisibility(
        visible = result != null,
        enter = fadeIn(tween(240)) + scaleIn(spring(dampingRatio = 0.7f, stiffness = 360f), initialScale = 0.82f),
        exit = fadeOut(tween(180))
    ) {
        if (result == null) return@AnimatedVisibility
        val isDraw = result.outcome == GameOutcome.DRAW
        val isLoss = result.gameMode == GameMode.VS_BOT && result.outcome == GameOutcome.PLAYER_TWO_WIN
        val isVictory = !isDraw && !isLoss

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(RoyalPurpleDeep.copy(alpha = 0.42f)),
            contentAlignment = Alignment.Center
        ) {
            if (isVictory) {
                FireworksConfettiOverlay()
            }

            Surface(
                shape = RoundedCornerShape(32.dp),
                color = PureWhite,
                shadowElevation = 24.dp,
                modifier = Modifier
                    .padding(20.dp)
                    .widthIn(max = 420.dp)
                    .fillMaxWidth()
                    .border(
                        width = 3.dp,
                        brush = Brush.linearGradient(
                            if (isVictory) listOf(GoldenYellow, PinkAccent, RoyalPurple)
                            else if (isDraw) listOf(SkyBlue, LightPurple, GoldenYellow)
                            else listOf(HardPink, LightPurple, RoyalPurple)
                        ),
                        shape = RoundedCornerShape(32.dp)
                    )
            ) {
                Column(
                    modifier = Modifier
                        .background(
                            Brush.verticalGradient(
                                if (isVictory) listOf(Color(0xFFFFFBE6), PureWhite, LavenderLight)
                                else listOf(LavenderLight, PureWhite)
                            )
                        )
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    if (isVictory) {
                        Box(
                            modifier = Modifier
                                .size(116.dp)
                                .clip(CircleShape)
                                .background(GoldenSoft)
                                .border(3.dp, GoldenYellow, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Image(
                                painter = painterResource(id = R.drawable.img_victory_crown),
                                contentDescription = "Victory Trophy Crown",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .clip(CircleShape)
                            )
                        }
                    } else {
                        Box(
                            modifier = Modifier
                                .size(86.dp)
                                .clip(CircleShape)
                                .background(if (isDraw) Color(0xFFDFF4FF) else Color(0xFFFFE5F0))
                                .border(2.5.dp, if (isDraw) SkyBlue else HardPink, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = if (isDraw) Icons.Rounded.Refresh else Icons.Rounded.SportsEsports,
                                contentDescription = null,
                                tint = if (isDraw) SkyBlue else HardPink,
                                modifier = Modifier.size(44.dp)
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(14.dp))
                    Text(
                        text = when {
                            isVictory -> labels.victoryTitle
                            isDraw -> labels.drawTitle
                            else -> labels.gameOverTitle
                        },
                        style = MaterialTheme.typography.displayMedium,
                        color = if (isVictory) RoyalPurpleDeep else RoyalPurpleDarkText,
                        textAlign = TextAlign.Center
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = when {
                            isDraw -> "Well played, both masters!"
                            isLoss -> "${result.winnerName} won this round. Try again!"
                            else -> "${result.winnerName} wins ${result.gameType.displayName}!"
                        },
                        style = MaterialTheme.typography.bodyLarge,
                        color = RoyalPurpleMutedText,
                        textAlign = TextAlign.Center
                    )

                    Spacer(modifier = Modifier.height(18.dp))
                    // Match stats row
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(20.dp))
                            .background(LavenderLight)
                            .padding(vertical = 12.dp, horizontal = 8.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly
                    ) {
                        StatMiniCol("Duration", formatDuration(result.durationSeconds))
                        StatMiniCol("Moves", "${result.totalMoves}")
                        StatMiniCol("Pieces", "${result.p1Remaining} - ${result.p2Remaining}")
                    }

                    Spacer(modifier = Modifier.height(20.dp))
                    ShinyGradientButton(
                        text = if (isLoss) "Retry Match" else labels.rematch,
                        icon = Icons.Rounded.Refresh,
                        onClick = onRematch,
                        colors = if (isVictory) listOf(GoldenYellow, GoldenAmber) else listOf(NeonPurple, RoyalPurple, RoyalPurpleDeep),
                        contentColor = if (isVictory) RoyalPurpleDarkText else PureWhite,
                        borderColor = if (isVictory) PureWhite else GoldenYellow,
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "result_rematch_button"
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        ShinyGradientButton(
                            text = labels.home,
                            icon = Icons.Rounded.Home,
                            onClick = onHome,
                            colors = listOf(Lavender, LightPurple),
                            contentColor = RoyalPurpleDarkText,
                            borderColor = PureWhite,
                            height = 48.dp,
                            modifier = Modifier.weight(1f),
                            testTag = "result_home_button"
                        )
                        ShinyGradientButton(
                            text = labels.changeGame,
                            icon = Icons.Rounded.SportsEsports,
                            onClick = onChangeGame,
                            colors = listOf(SkyBlue, Color(0xFF28A4EB)),
                            contentColor = PureWhite,
                            borderColor = PureWhite,
                            height = 48.dp,
                            modifier = Modifier.weight(1f),
                            testTag = "result_change_game_button"
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun StatMiniCol(label: String, value: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = value,
            style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
            color = RoyalPurpleDeep
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = RoyalPurpleMutedText
        )
    }
}

/**
 * Clean glossy Pause popup dialog with quick audio switches & actions.
 */
@Composable
fun PauseOverlayDialog(
    visible: Boolean,
    soundEnabled: Boolean,
    musicEnabled: Boolean,
    labels: LocalizedLabels,
    onResume: () -> Unit,
    onRestart: () -> Unit,
    onHowToPlay: () -> Unit,
    onToggleSound: () -> Unit,
    onToggleMusic: () -> Unit,
    onHome: () -> Unit
) {
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(tween(180)) + scaleIn(spring(dampingRatio = 0.72f), initialScale = 0.9f),
        exit = fadeOut(tween(140))
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(RoyalPurpleDeep.copy(alpha = 0.36f)),
            contentAlignment = Alignment.Center
        ) {
            Surface(
                shape = RoundedCornerShape(30.dp),
                color = PureWhite,
                shadowElevation = 20.dp,
                modifier = Modifier
                    .padding(24.dp)
                    .widthIn(max = 380.dp)
                    .fillMaxWidth()
                    .border(2.5.dp, GoldenYellow, RoundedCornerShape(30.dp))
            ) {
                Column(
                    modifier = Modifier.padding(22.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "Game Paused",
                        style = MaterialTheme.typography.headlineLarge,
                        color = RoyalPurpleDeep
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(18.dp))
                            .background(LavenderLight)
                            .padding(horizontal = 14.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = if (soundEnabled) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                                contentDescription = null,
                                tint = RoyalPurple
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Sound Effects", style = MaterialTheme.typography.bodyLarge, color = RoyalPurpleDarkText)
                        }
                        Switch(
                            checked = soundEnabled,
                            onCheckedChange = { onToggleSound() },
                            colors = SwitchDefaults.colors(checkedTrackColor = RoyalPurple, checkedThumbColor = PureWhite)
                        )
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(18.dp))
                            .background(LavenderLight)
                            .padding(horizontal = 14.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Background Music", style = MaterialTheme.typography.bodyLarge, color = RoyalPurpleDarkText)
                        Switch(
                            checked = musicEnabled,
                            onCheckedChange = { onToggleMusic() },
                            colors = SwitchDefaults.colors(checkedTrackColor = RoyalPurple, checkedThumbColor = PureWhite)
                        )
                    }
                    Spacer(modifier = Modifier.height(16.dp))
                    ShinyGradientButton(
                        text = labels.resume,
                        icon = Icons.Rounded.PlayArrow,
                        onClick = onResume,
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "pause_resume_button"
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        ShinyGradientButton(
                            text = labels.restart,
                            icon = Icons.Rounded.Refresh,
                            onClick = onRestart,
                            colors = listOf(GoldenYellow, GoldenAmber),
                            contentColor = RoyalPurpleDarkText,
                            borderColor = PureWhite,
                            height = 48.dp,
                            modifier = Modifier.weight(1f),
                            testTag = "pause_restart_button"
                        )
                        ShinyGradientButton(
                            text = labels.home,
                            icon = Icons.Rounded.Home,
                            onClick = onHome,
                            colors = listOf(Lavender, LightPurple),
                            contentColor = RoyalPurpleDarkText,
                            borderColor = PureWhite,
                            height = 48.dp,
                            modifier = Modifier.weight(1f),
                            testTag = "pause_home_button"
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    ShinyGradientButton(
                        text = labels.howToPlay,
                        icon = Icons.AutoMirrored.Rounded.HelpOutline,
                        onClick = onHowToPlay,
                        colors = listOf(SkyBlue, Color(0xFF28A4EB)),
                        contentColor = PureWhite,
                        borderColor = PureWhite,
                        height = 46.dp,
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "pause_tutorial_button"
                    )
                }
            }
        }
    }
}
