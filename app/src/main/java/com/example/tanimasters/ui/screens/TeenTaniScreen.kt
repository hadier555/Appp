package com.example.tanimasters.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.VolumeOff
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.tanimasters.game.common.GameMode
import com.example.tanimasters.game.common.MatchResultSummary
import com.example.tanimasters.game.common.Player
import com.example.tanimasters.game.teen.TeenGameState
import com.example.tanimasters.game.teen.TeenPhase
import com.example.tanimasters.game.teen.TeenTaniEngine
import com.example.tanimasters.ui.components.AnimatedLavenderBackdrop
import com.example.tanimasters.ui.components.GlossyCircleIconButton
import com.example.tanimasters.ui.components.MatchResultOverlay
import com.example.tanimasters.ui.components.PauseOverlayDialog
import com.example.tanimasters.ui.components.PlayerHudCard
import com.example.tanimasters.ui.components.ThinkingDotsBadge
import com.example.tanimasters.ui.components.formatDuration
import com.example.tanimasters.ui.i18n.LocalizedLabels
import com.example.tanimasters.ui.theme.GoldenAmber
import com.example.tanimasters.ui.theme.GoldenYellow
import com.example.tanimasters.ui.theme.Lavender
import com.example.tanimasters.ui.theme.P1Core
import com.example.tanimasters.ui.theme.P1Dark
import com.example.tanimasters.ui.theme.P1Light
import com.example.tanimasters.ui.theme.P2Core
import com.example.tanimasters.ui.theme.P2Dark
import com.example.tanimasters.ui.theme.P2Light
import com.example.tanimasters.ui.theme.PinkAccent
import com.example.tanimasters.ui.theme.PureWhite
import com.example.tanimasters.ui.theme.RoyalPurple
import com.example.tanimasters.ui.theme.RoyalPurpleDeep
import com.example.tanimasters.ui.theme.RoyalPurpleMutedText
import com.example.tanimasters.ui.theme.SkyBlue
import com.example.tanimasters.ui.theme.SkyBlueDeep
import com.example.tanimasters.ui.theme.TeenBoardEdge
import com.example.tanimasters.ui.theme.TeenBoardSurfaceBottom
import com.example.tanimasters.ui.theme.TeenBoardSurfaceTop
import com.example.tanimasters.viewmodel.ActiveMatchConfig
import kotlin.math.hypot

@Composable
fun TeenTaniScreen(
    state: TeenGameState,
    selectedIndex: Int?,
    config: ActiveMatchConfig,
    labels: LocalizedLabels,
    isBotThinking: Boolean,
    isPaused: Boolean,
    elapsedSeconds: Long,
    soundEnabled: Boolean,
    musicEnabled: Boolean,
    matchResult: MatchResultSummary?,
    onNodeTapped: (Int) -> Unit,
    onTogglePause: () -> Unit,
    onToggleSound: () -> Unit,
    onToggleMusic: () -> Unit,
    onRestart: () -> Unit,
    onOpenTutorial: () -> Unit,
    onChangeGame: () -> Unit,
    onHome: () -> Unit
) {
    BackHandler {
        if (matchResult != null) onHome() else onTogglePause()
    }

    val safePadding = WindowInsets.safeDrawing.asPaddingValues()

    val legalDestSet = remember(state, selectedIndex) {
        when {
            state.phase == TeenPhase.PLACEMENT -> TeenTaniEngine.legalMoves(state).map { it.to }.toSet()
            selectedIndex != null -> TeenTaniEngine.legalMovesForPiece(state, selectedIndex).map { it.to }.toSet()
            else -> emptySet()
        }
    }

    AnimatedLavenderBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(
                    top = safePadding.calculateTopPadding() + 8.dp,
                    bottom = safePadding.calculateBottomPadding() + 14.dp,
                    start = 16.dp,
                    end = 16.dp
                ),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 540.dp)
                    .weight(1f),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                // Top Control Bar
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        GlossyCircleIconButton(
                            icon = Icons.Rounded.Home,
                            contentDescription = labels.home,
                            onClick = onHome,
                            testTag = "teen_home_button"
                        )
                        GlossyCircleIconButton(
                            icon = Icons.Rounded.Refresh,
                            contentDescription = labels.restart,
                            onClick = onRestart,
                            testTag = "teen_restart_button"
                        )
                    }

                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = labels.teenTitle,
                            style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                            color = RoyalPurpleDeep
                        )
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = PureWhite.copy(alpha = 0.88f),
                            modifier = Modifier.border(1.dp, SkyBlue, RoundedCornerShape(12.dp))
                        ) {
                            Text(
                                text = "${if (state.phase == TeenPhase.PLACEMENT) "Placement" else "Movement"} • ${formatDuration(elapsedSeconds)}",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = SkyBlueDeep,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 2.dp)
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        GlossyCircleIconButton(
                            icon = if (soundEnabled) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                            contentDescription = "Sound",
                            onClick = onToggleSound,
                            testTag = "teen_sound_button"
                        )
                        GlossyCircleIconButton(
                            icon = Icons.Rounded.Pause,
                            contentDescription = "Pause",
                            onClick = onTogglePause,
                            testTag = "teen_pause_button"
                        )
                    }
                }

                // Player 2 / Bot HUD
                PlayerHudCard(
                    name = config.p2Name,
                    player = Player.TWO,
                    countLabel = if (state.phase == TeenPhase.PLACEMENT) "HAND" else "BOARD",
                    countValue = if (state.phase == TeenPhase.PLACEMENT) state.p2InHand else state.p2OnBoard,
                    isActiveTurn = state.currentPlayer == Player.TWO && !state.isGameOver,
                    isThinking = isBotThinking,
                    subtitle = if (config.gameMode == GameMode.VS_BOT) "AI • ${config.difficulty.label}" else "Local Player 2",
                    modifier = Modifier.fillMaxWidth()
                )

                // Status Strip (comfortable height for glowing "Bot is thinking..." pill)
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(44.dp),
                    contentAlignment = Alignment.Center
                ) {
                    if (isBotThinking) {
                        ThinkingDotsBadge(text = labels.thinking)
                    } else {
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = PureWhite.copy(alpha = 0.88f),
                            modifier = Modifier.border(1.dp, Lavender, RoundedCornerShape(14.dp))
                        ) {
                            Text(
                                text = when {
                                    state.winningLine.isNotEmpty() -> "Three in a row! Winning alignment!"
                                    state.phase == TeenPhase.PLACEMENT && state.rules.centerRestrictedFirstTurn && state.totalMoves == 0 ->
                                        "Opening rule: place outside the center"
                                    state.phase == TeenPhase.PLACEMENT -> "Tap any glowing point to place a piece"
                                    selectedIndex != null -> "Tap a connected empty point to slide"
                                    else -> "Move ${state.totalMoves + 1} • Select one of your pieces"
                                },
                                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                color = RoyalPurpleMutedText,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                            )
                        }
                    }
                }

                // Large centered 3D crystalline Teen Tani board
                BoxWithConstraints(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f, fill = false),
                    contentAlignment = Alignment.Center
                ) {
                    val boardSize = minOf(maxWidth, maxHeight).coerceAtLeast(240.dp)
                    TeenTaniBoardCanvas(
                        state = state,
                        selectedIndex = selectedIndex,
                        legalDestinations = legalDestSet,
                        interactionEnabled = !isPaused && !isBotThinking && !state.isGameOver &&
                            (config.gameMode == GameMode.LOCAL_PVP || state.currentPlayer == Player.ONE),
                        onNodeTapped = onNodeTapped,
                        modifier = Modifier
                            .size(boardSize)
                            .testTag("teen_tani_board")
                    )
                }

                // Player 1 HUD
                PlayerHudCard(
                    name = config.p1Name,
                    player = Player.ONE,
                    countLabel = if (state.phase == TeenPhase.PLACEMENT) "HAND" else "BOARD",
                    countValue = if (state.phase == TeenPhase.PLACEMENT) state.p1InHand else state.p1OnBoard,
                    isActiveTurn = state.currentPlayer == Player.ONE && !state.isGameOver,
                    subtitle = "Royal Purple • Align 3 to Win",
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        PauseOverlayDialog(
            visible = isPaused && matchResult == null,
            soundEnabled = soundEnabled,
            musicEnabled = musicEnabled,
            labels = labels,
            onResume = onTogglePause,
            onRestart = onRestart,
            onHowToPlay = onOpenTutorial,
            onToggleSound = onToggleSound,
            onToggleMusic = onToggleMusic,
            onHome = onHome
        )

        MatchResultOverlay(
            result = matchResult,
            labels = labels,
            onRematch = onRestart,
            onChangeGame = onChangeGame,
            onHome = onHome
        )
    }
}

@Composable
private fun TeenTaniBoardCanvas(
    state: TeenGameState,
    selectedIndex: Int?,
    legalDestinations: Set<Int>,
    interactionEnabled: Boolean,
    onNodeTapped: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    val infinite = rememberInfiniteTransition(label = "teen_anim")
    val pulse by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(900, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "teen_pulse"
    )
    val moveAnim = remember { Animatable(1f) }
    val lastMoveDuration = remember(state.totalMoves) {
        val m = state.lastMove
        when {
            m == null -> 300
            m.isPlacement -> 680
            else -> 940
        }
    }
    LaunchedEffect(state.totalMoves) {
        if (state.lastMove == null) {
            moveAnim.snapTo(1f)
            return@LaunchedEffect
        }
        moveAnim.snapTo(0f)
        moveAnim.animateTo(
            targetValue = 1f,
            animationSpec = tween(durationMillis = lastMoveDuration, easing = FastOutSlowInEasing)
        )
    }

    val edges = remember(state.rules.boardVariant) {
        TeenTaniEngine.boardEdges(state.rules.boardVariant)
    }

    Box(
        modifier = modifier
            .aspectRatio(1f)
            .shadow(20.dp, RoundedCornerShape(34.dp), ambientColor = SkyBlue.copy(alpha = 0.5f))
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .pointerInput(interactionEnabled, state) {
                    if (!interactionEnabled) return@pointerInput
                    detectTapGestures { tap ->
                        val pad = size.width * 0.16f
                        val step = (size.width - pad * 2f) / 2f
                        var nearest = -1
                        var bestDist = Float.MAX_VALUE
                        for (i in 0 until TeenTaniEngine.TOTAL_NODES) {
                            val r = i / 3
                            val c = i % 3
                            val pt = Offset(pad + c * step, pad + r * step)
                            val d = hypot(tap.x - pt.x, tap.y - pt.y)
                            if (d < bestDist) {
                                bestDist = d
                                nearest = i
                            }
                        }
                        if (nearest >= 0 && bestDist <= step * 0.52f) {
                            onNodeTapped(nearest)
                        }
                    }
                }
        ) {
            val w = size.width
            val h = size.height
            val pad = w * 0.16f
            val step = (w - pad * 2f) / 2f

            fun nodePos(idx: Int): Offset {
                val r = idx / 3
                val c = idx % 3
                return Offset(pad + c * step, pad + r * step)
            }

            // 3D Crystalline purple-to-sky-blue board
            drawRoundRect(
                color = TeenBoardEdge,
                topLeft = Offset(0f, 12f),
                size = Size(w, h - 12f),
                cornerRadius = CornerRadius(36.dp.toPx())
            )
            drawRoundRect(
                brush = Brush.linearGradient(
                    colors = listOf(TeenBoardSurfaceTop, RoyalPurple, TeenBoardSurfaceBottom),
                    start = Offset(0f, 0f),
                    end = Offset(w, h)
                ),
                topLeft = Offset(0f, 0f),
                size = Size(w, h - 14f),
                cornerRadius = CornerRadius(36.dp.toPx())
            )
            // Luminous pearl-gold outer frame border
            drawRoundRect(
                brush = Brush.linearGradient(listOf(PureWhite, SkyBlue, GoldenYellow, PureWhite)),
                topLeft = Offset(4.dp.toPx(), 4.dp.toPx()),
                size = Size(w - 8.dp.toPx(), h - 22.dp.toPx()),
                cornerRadius = CornerRadius(32.dp.toPx()),
                style = Stroke(width = 4.dp.toPx())
            )
            // Inner crystal trim line
            drawRoundRect(
                color = PureWhite.copy(alpha = 0.30f),
                topLeft = Offset(12.dp.toPx(), 12.dp.toPx()),
                size = Size(w - 24.dp.toPx(), h - 38.dp.toPx()),
                cornerRadius = CornerRadius(24.dp.toPx()),
                style = Stroke(width = 1.5.dp.toPx())
            )

            // Gloss sheen
            drawRoundRect(
                brush = Brush.linearGradient(
                    colors = listOf(PureWhite.copy(alpha = 0.25f), Color.Transparent),
                    start = Offset(0f, 0f),
                    end = Offset(w * 0.68f, h * 0.68f)
                ),
                topLeft = Offset(10.dp.toPx(), 10.dp.toPx()),
                size = Size(w - 20.dp.toPx(), h - 28.dp.toPx()),
                cornerRadius = CornerRadius(24.dp.toPx())
            )

            // Glowing connected lines
            for ((a, b) in edges) {
                val p1 = nodePos(a)
                val p2 = nodePos(b)
                drawLine(
                    color = SkyBlue.copy(alpha = 0.45f),
                    start = p1,
                    end = p2,
                    strokeWidth = 10.dp.toPx(),
                    cap = StrokeCap.Round
                )
                drawLine(
                    color = PureWhite,
                    start = p1,
                    end = p2,
                    strokeWidth = 4.dp.toPx(),
                    cap = StrokeCap.Round
                )
            }

            // Winning golden laser line
            if (state.winningLine.size == 3) {
                val start = nodePos(state.winningLine.first())
                val end = nodePos(state.winningLine.last())
                drawLine(
                    color = GoldenYellow.copy(alpha = 0.65f + 0.35f * pulse),
                    start = start,
                    end = end,
                    strokeWidth = 18.dp.toPx(),
                    cap = StrokeCap.Round
                )
                drawLine(
                    color = PureWhite,
                    start = start,
                    end = end,
                    strokeWidth = 6.dp.toPx(),
                    cap = StrokeCap.Round
                )
            }

            // Nodes & legal targets
            val restrictedCenter = state.phase == TeenPhase.PLACEMENT &&
                state.rules.centerRestrictedFirstTurn &&
                state.totalMoves == 0

            for (i in 0 until TeenTaniEngine.TOTAL_NODES) {
                val pt = nodePos(i)
                drawCircle(
                    color = RoyalPurpleDeep.copy(alpha = 0.35f),
                    radius = step * 0.14f,
                    center = pt + Offset(0f, 3f)
                )
                drawCircle(
                    brush = Brush.radialGradient(listOf(PureWhite, SkyBlue)),
                    radius = step * 0.13f,
                    center = pt
                )
                if (restrictedCenter && i == TeenTaniEngine.CENTER_INDEX) {
                    drawCircle(
                        color = PinkAccent.copy(alpha = 0.7f),
                        radius = step * 0.19f,
                        center = pt,
                        style = Stroke(width = 3.dp.toPx())
                    )
                }
                if (i in legalDestinations) {
                    drawCircle(
                        color = GoldenYellow.copy(alpha = 0.25f + 0.25f * pulse),
                        radius = step * (0.25f + 0.05f * pulse),
                        center = pt
                    )
                    drawCircle(
                        color = GoldenYellow,
                        radius = step * 0.20f,
                        center = pt,
                        style = Stroke(width = 3.dp.toPx())
                    )
                }
            }

            // Glossy 3D pieces (moving piece glides smoothly ABOVE others with gentle lift arc & trail!)
            val baseR = step * 0.245f
            val lastMove = state.lastMove
            val isSlidingNow = lastMove != null && !lastMove.isPlacement && lastMove.from >= 0 && moveAnim.value < 1f

            if (isSlidingNow && lastMove != null) {
                val t = moveAnim.value
                val startPos = nodePos(lastMove.from)
                val endPos = nodePos(lastMove.to)
                val headPos = Offset(
                    startPos.x + (endPos.x - startPos.x) * t,
                    startPos.y + (endPos.y - startPos.y) * t - (kotlin.math.sin(t * Math.PI) * step * 0.16f).toFloat()
                )
                drawLine(
                    brush = Brush.linearGradient(
                        colors = listOf(Color.Transparent, GoldenYellow.copy(alpha = 0.75f), PureWhite),
                        start = startPos,
                        end = headPos
                    ),
                    start = startPos,
                    end = headPos,
                    strokeWidth = 7.dp.toPx(),
                    cap = StrokeCap.Round
                )
            }

            fun drawTeenPieceAt(i: Int, owner: Player) {
                val targetPos = nodePos(i)
                val isMovingThis = lastMove != null && !lastMove.isPlacement && lastMove.to == i && lastMove.from >= 0 && moveAnim.value < 1f
                val isPlacingThis = lastMove != null && lastMove.isPlacement && lastMove.to == i && moveAnim.value < 1f
                val t = moveAnim.value

                val liftY = if (isMovingThis) (kotlin.math.sin(t * Math.PI) * step * 0.16f).toFloat() else 0f
                val groundPos = if (isMovingThis) {
                    val start = nodePos(lastMove!!.from)
                    Offset(
                        start.x + (targetPos.x - start.x) * t,
                        start.y + (targetPos.y - start.y) * t
                    )
                } else targetPos
                val pos = Offset(groundPos.x, groundPos.y - liftY)

                val scale = when {
                    isPlacingThis -> {
                        val pop = if (t < 0.72f) (t / 0.72f) * 1.14f else 1.14f - ((t - 0.72f) / 0.28f) * 0.14f
                        0.28f + 0.72f * pop
                    }
                    isMovingThis -> 1f + (kotlin.math.sin(t * Math.PI) * 0.13).toFloat()
                    i in state.winningLine -> 1.12f + 0.08f * pulse
                    selectedIndex == i -> 1.10f + 0.05f * pulse
                    else -> 1f
                }
                val r = baseR * scale
                val isP1 = owner == Player.ONE

                if (isPlacingThis) {
                    drawCircle(
                        color = (if (isP1) P1Light else GoldenYellow).copy(alpha = (1f - t) * 0.75f),
                        radius = step * (0.18f + 0.30f * t),
                        center = groundPos,
                        style = Stroke(width = 3.dp.toPx())
                    )
                }

                if (selectedIndex == i || i in state.winningLine || isMovingThis) {
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(GoldenYellow.copy(alpha = 0.88f), Color.Transparent),
                            center = pos,
                            radius = r * 1.65f
                        ),
                        radius = r * 1.65f,
                        center = pos
                    )
                }

                // Grounded drop shadow
                drawCircle(
                    color = RoyalPurpleDeep.copy(alpha = (0.44f - liftY / (step * 0.9f) * 0.18f).coerceIn(0.18f, 0.44f)),
                    radius = r,
                    center = groundPos + Offset(0f, r * 0.24f + liftY * 0.35f)
                )
                // Metallic rim
                drawCircle(
                    brush = Brush.linearGradient(
                        if (isP1) listOf(PureWhite, P1Light, P1Dark) else listOf(PureWhite, P2Light, P2Dark)
                    ),
                    radius = r,
                    center = pos
                )
                // Glossy dome
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = if (isP1) listOf(P1Light, P1Core, P1Dark) else listOf(P2Light, P2Core, P2Dark),
                        center = pos - Offset(r * 0.30f, r * 0.30f),
                        radius = r * 1.32f
                    ),
                    radius = r * 0.87f,
                    center = pos
                )
                // Inner golden crown ring
                drawCircle(
                    color = if (isP1) GoldenYellow.copy(alpha = 0.7f) else PureWhite.copy(alpha = 0.72f),
                    radius = r * 0.52f,
                    center = pos,
                    style = Stroke(width = 2.dp.toPx())
                )
                // Specular highlight
                drawCircle(
                    color = PureWhite.copy(alpha = 0.82f),
                    radius = r * 0.22f,
                    center = pos - Offset(r * 0.28f, r * 0.32f)
                )
            }

            val movingIdx = if (isSlidingNow) lastMove!!.to else -1
            for (i in 0 until TeenTaniEngine.TOTAL_NODES) {
                if (i == movingIdx) continue
                val owner = state.board[i]
                if (owner != Player.NONE) drawTeenPieceAt(i, owner)
            }
            if (movingIdx in 0 until TeenTaniEngine.TOTAL_NODES) {
                val movingOwner = state.board[movingIdx]
                if (movingOwner != Player.NONE) drawTeenPieceAt(movingIdx, movingOwner)
            }
        }
    }
}
