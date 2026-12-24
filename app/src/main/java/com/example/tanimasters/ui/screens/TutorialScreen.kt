package com.example.tanimasters.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.ui.components.AnimatedLavenderBackdrop
import com.example.tanimasters.ui.components.GlossyCircleIconButton
import com.example.tanimasters.ui.components.ShinyGradientButton
import com.example.tanimasters.ui.theme.GoldenAmber
import com.example.tanimasters.ui.theme.GoldenYellow
import com.example.tanimasters.ui.theme.Lavender
import com.example.tanimasters.ui.theme.LavenderLight
import com.example.tanimasters.ui.theme.P1Core
import com.example.tanimasters.ui.theme.P1Dark
import com.example.tanimasters.ui.theme.P1Light
import com.example.tanimasters.ui.theme.P2Core
import com.example.tanimasters.ui.theme.P2Dark
import com.example.tanimasters.ui.theme.P2Light
import com.example.tanimasters.ui.theme.PinkAccent
import com.example.tanimasters.ui.theme.PureWhite
import com.example.tanimasters.ui.theme.RoyalPurple
import com.example.tanimasters.ui.theme.RoyalPurpleDarkText
import com.example.tanimasters.ui.theme.RoyalPurpleDeep
import com.example.tanimasters.ui.theme.RoyalPurpleMutedText
import com.example.tanimasters.ui.theme.SkyBlue

private data class TutorialStep(
    val title: String,
    val description: String,
    val visualType: Int
)

@Composable
fun TutorialScreen(
    gameType: GameType,
    onPlayNow: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler { onBack() }
    val safePadding = WindowInsets.safeDrawing.asPaddingValues()

    val steps = remember(gameType) {
        if (gameType == GameType.BARAH_TANI) {
            listOf(
                TutorialStep(
                    "1. Starting Setup",
                    "Barah Tani is played on a 5×5 crisscross board with 12 purple pieces vs 12 golden pieces and an empty center. Or pick 'Place Then Play' in Setup to place pieces manually!",
                    0
                ),
                TutorialStep(
                    "2. Select & Move",
                    "Tap any of your royal purple pieces to highlight legal destinations. Slide one step along any connected golden line to an empty point.",
                    1
                ),
                TutorialStep(
                    "3. Capture Opponent Pieces",
                    "Jump straight over an adjacent opponent piece into the empty intersection behind it to capture it! Chain multiple jumps in a single turn if available.",
                    2
                ),
                TutorialStep(
                    "4. How to Win",
                    "Capture all opponent pieces or trap them with no legal moves left! Play against Easy, Medium, or Hard AI — or challenge a friend on the same phone.",
                    3
                )
            )
        } else {
            listOf(
                TutorialStep(
                    "1. Place Your 3 Pieces",
                    "Players take turns placing 3 glossy pieces onto empty intersections. With 'Restrict Center' ON, the first move must start outside the center.",
                    0
                ),
                TutorialStep(
                    "2. Slide Along Lines",
                    "Once all 6 pieces are placed, tap a piece to select it, then slide it along any glowing connected line to an empty adjacent spot.",
                    1
                ),
                TutorialStep(
                    "3. Align 3 in a Row to Win",
                    "Form a straight line of all 3 of your pieces horizontally, vertically, or diagonally (in Classic Diagonal mode) to trigger the winning glow!",
                    2
                ),
                TutorialStep(
                    "4. Bot & Local 2-Player",
                    "Practice against Beginner, Balanced, or Expert AI, or pass the device back and forth in Local 2-Player mode for instant classic matches!",
                    3
                )
            )
        }
    }

    var currentStep by remember { mutableIntStateOf(0) }
    val step = steps[currentStep]

    AnimatedLavenderBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(
                    top = safePadding.calculateTopPadding() + 12.dp,
                    bottom = safePadding.calculateBottomPadding() + 26.dp,
                    start = 18.dp,
                    end = 18.dp
                ),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 560.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    GlossyCircleIconButton(
                        icon = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = "Back",
                        onClick = onBack,
                        testTag = "tutorial_back_button"
                    )
                    Text(
                        text = "How to Play ${gameType.displayName}",
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                        color = RoyalPurpleDeep
                    )
                    Spacer(modifier = Modifier.size(48.dp))
                }

                Spacer(modifier = Modifier.height(18.dp))

                // Step Indicator Dots
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    steps.indices.forEach { i ->
                        Box(
                            modifier = Modifier
                                .height(10.dp)
                                .width(if (i == currentStep) 28.dp else 10.dp)
                                .clip(CircleShape)
                                .background(if (i == currentStep) RoyalPurple else Lavender)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(18.dp))

                // Animated Tutorial Illustration Card
                Surface(
                    shape = RoundedCornerShape(30.dp),
                    color = PureWhite,
                    shadowElevation = 12.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(2.5.dp, GoldenYellow, RoundedCornerShape(30.dp))
                ) {
                    Column(
                        modifier = Modifier.padding(22.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        AnimatedMiniBoardDemo(
                            isBarah = gameType == GameType.BARAH_TANI,
                            visualType = step.visualType,
                            modifier = Modifier.size(210.dp)
                        )
                        Spacer(modifier = Modifier.height(18.dp))
                        Text(
                            text = step.title,
                            style = MaterialTheme.typography.headlineMedium,
                            color = RoyalPurpleDeep,
                            textAlign = TextAlign.Center
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = step.description,
                            style = MaterialTheme.typography.bodyLarge,
                            color = RoyalPurpleMutedText,
                            textAlign = TextAlign.Center
                        )
                    }
                }

                Spacer(modifier = Modifier.height(22.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    ShinyGradientButton(
                        text = "Previous",
                        icon = Icons.AutoMirrored.Rounded.ArrowBack,
                        onClick = { if (currentStep > 0) currentStep-- },
                        enabled = currentStep > 0,
                        colors = listOf(Lavender, LavenderLight),
                        contentColor = RoyalPurpleDeep,
                        borderColor = PureWhite,
                        modifier = Modifier.weight(1f),
                        testTag = "tutorial_prev_button"
                    )
                    if (currentStep < steps.lastIndex) {
                        ShinyGradientButton(
                            text = "Next Step",
                            icon = Icons.AutoMirrored.Rounded.ArrowForward,
                            onClick = { currentStep++ },
                            modifier = Modifier.weight(1f),
                            testTag = "tutorial_next_button"
                        )
                    } else {
                        ShinyGradientButton(
                            text = "Play Now",
                            icon = Icons.Rounded.PlayArrow,
                            onClick = onPlayNow,
                            colors = listOf(GoldenYellow, GoldenAmber),
                            contentColor = RoyalPurpleDarkText,
                            borderColor = PureWhite,
                            modifier = Modifier.weight(1f),
                            testTag = "tutorial_play_button"
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AnimatedMiniBoardDemo(
    isBarah: Boolean,
    visualType: Int,
    modifier: Modifier = Modifier
) {
    val inf = rememberInfiniteTransition(label = "tut_demo")
    val t by inf.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1500, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "tut_t"
    )

    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val pad = w * 0.16f
        val span = w - pad * 2f

        // Mini board card
        drawRoundRect(
            brush = Brush.linearGradient(
                if (isBarah) listOf(Color(0xFF9A70FF), RoyalPurpleDeep)
                else listOf(Color(0xFFA782FF), SkyBlue)
            ),
            cornerRadius = CornerRadius(24.dp.toPx())
        )
        drawRoundRect(
            color = if (isBarah) GoldenYellow else PureWhite,
            style = Stroke(width = 3.dp.toPx()),
            cornerRadius = CornerRadius(24.dp.toPx())
        )

        // 3x3 grid lines for clarity in mini illustration
        val step = span / 2f
        val pts = Array(9) { i -> Offset(pad + (i % 3) * step, pad + (i / 3) * step) }
        val edges = listOf(
            0 to 1, 1 to 2, 3 to 4, 4 to 5, 6 to 7, 7 to 8,
            0 to 3, 3 to 6, 1 to 4, 4 to 7, 2 to 5, 5 to 8,
            0 to 4, 4 to 8, 2 to 4, 4 to 6
        )
        for ((a, b) in edges) {
            drawLine(
                color = (if (isBarah) GoldenYellow else PureWhite).copy(alpha = 0.85f),
                start = pts[a],
                end = pts[b],
                strokeWidth = 3.dp.toPx(),
                cap = StrokeCap.Round
            )
        }
        pts.forEach { drawCircle(PureWhite, radius = 6.dp.toPx(), center = it) }

        fun drawMiniPiece(pos: Offset, isP1: Boolean, alpha: Float = 1f) {
            val r = step * 0.27f
            drawCircle(
                brush = Brush.radialGradient(
                    colors = if (isP1) listOf(P1Light, P1Core, P1Dark) else listOf(P2Light, P2Core, P2Dark),
                    center = pos - Offset(r * 0.3f, r * 0.3f),
                    radius = r * 1.3f
                ),
                radius = r,
                center = pos,
                alpha = alpha
            )
            drawCircle(PureWhite.copy(alpha = 0.7f * alpha), radius = r * 0.22f, center = pos - Offset(r * 0.25f, r * 0.28f))
        }

        if (isBarah) {
            when (visualType) {
                0 -> {
                    listOf(0, 1, 2, 3).forEach { drawMiniPiece(pts[it], false) }
                    listOf(5, 6, 7, 8).forEach { drawMiniPiece(pts[it], true) }
                }
                1 -> {
                    val moved = Offset(pts[7].x, pts[7].y + (pts[4].y - pts[7].y) * t)
                    drawCircle(SkyBlue.copy(alpha = 0.45f), radius = step * 0.32f, center = pts[4], style = Stroke(3.dp.toPx()))
                    drawMiniPiece(moved, true)
                }
                2 -> {
                    // Animated jump capture over enemy at center (4)
                    val jumpPos = Offset(pts[6].x + (pts[2].x - pts[6].x) * t, pts[6].y + (pts[2].y - pts[6].y) * t)
                    drawLine(PinkAccent.copy(alpha = 0.75f), pts[6], pts[2], strokeWidth = 5.dp.toPx(), cap = StrokeCap.Round)
                    drawMiniPiece(pts[4], false, alpha = (1f - t * 0.9f).coerceAtLeast(0.1f))
                    drawMiniPiece(jumpPos, true)
                }
                else -> {
                    drawMiniPiece(pts[4], true)
                    drawCircle(GoldenYellow.copy(alpha = 0.5f + 0.4f * t), radius = step * 0.42f, center = pts[4], style = Stroke(4.dp.toPx()))
                }
            }
        } else {
            when (visualType) {
                0 -> {
                    drawMiniPiece(pts[0], true, alpha = 0.3f + 0.7f * t)
                    drawMiniPiece(pts[8], false)
                    drawMiniPiece(pts[4], true)
                }
                1 -> {
                    drawMiniPiece(pts[0], true)
                    drawMiniPiece(pts[6], false)
                    val slide = Offset(pts[3].x + (pts[4].x - pts[3].x) * t, pts[3].y)
                    drawCircle(GoldenYellow.copy(alpha = 0.55f), radius = step * 0.30f, center = pts[4], style = Stroke(3.dp.toPx()))
                    drawMiniPiece(slide, true)
                }
                2 -> {
                    drawLine(GoldenYellow.copy(alpha = 0.6f + 0.4f * t), pts[0], pts[8], strokeWidth = 10.dp.toPx(), cap = StrokeCap.Round)
                    listOf(0, 4, 8).forEach { drawMiniPiece(pts[it], true) }
                    listOf(2, 6).forEach { drawMiniPiece(pts[it], false) }
                }
                else -> {
                    listOf(0, 1, 2).forEach { drawMiniPiece(pts[it], true) }
                    listOf(6, 7, 8).forEach { drawMiniPiece(pts[it], false) }
                }
            }
        }
    }
}
