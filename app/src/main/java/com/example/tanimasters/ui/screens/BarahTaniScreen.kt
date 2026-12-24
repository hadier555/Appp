package com.example.tanimasters.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.DoneAll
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
import com.example.tanimasters.game.barah.BarahGameState
import com.example.tanimasters.game.barah.BarahMove
import com.example.tanimasters.game.barah.BarahPhase
import com.example.tanimasters.game.barah.BarahTaniEngine
import com.example.tanimasters.game.common.GameMode
import com.example.tanimasters.game.common.MatchResultSummary
import com.example.tanimasters.game.common.Player
import com.example.tanimasters.ui.components.AnimatedLavenderBackdrop
import com.example.tanimasters.ui.components.GlossyCircleIconButton
import com.example.tanimasters.ui.components.MatchResultOverlay
import com.example.tanimasters.ui.components.PauseOverlayDialog
import com.example.tanimasters.ui.components.PlayerHudCard
import com.example.tanimasters.ui.components.ShinyGradientButton
import com.example.tanimasters.ui.components.ThinkingDotsBadge
import com.example.tanimasters.ui.components.formatDuration
import com.example.tanimasters.ui.i18n.LocalizedLabels
import com.example.tanimasters.ui.theme.BarahBoardEdge
import com.example.tanimasters.ui.theme.BarahBoardSurfaceBottom
import com.example.tanimasters.ui.theme.BarahBoardSurfaceTop
import com.example.tanimasters.ui.theme.BarahLineGold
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
import com.example.tanimasters.ui.theme.RoyalPurpleDarkText
import com.example.tanimasters.ui.theme.RoyalPurpleDeep
import com.example.tanimasters.ui.theme.RoyalPurpleMutedText
import com.example.tanimasters.ui.theme.SkyBlue
import com.example.tanimasters.viewmodel.ActiveMatchConfig
import com.example.tanimasters.viewmodel.CaptureBurst
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

@Composable
fun BarahTaniScreen(
    state: BarahGameState,
    selectedIndex: Int?,
    captureBurst: CaptureBurst?,
    config: ActiveMatchConfig,
    labels: LocalizedLabels,
    isBotThinking: Boolean,
    isPaused: Boolean,
    elapsedSeconds: Long,
    soundEnabled: Boolean,
    musicEnabled: Boolean,
    matchResult: MatchResultSummary?,
    onNodeTapped: (Int) -> Unit,
    onEndChain: () -> Unit,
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

    val legalMoves = remember(state, selectedIndex) {
        when {
            state.phase == BarahPhase.PLACEMENT -> BarahTaniEngine.legalMoves(state)
            selectedIndex != null -> BarahTaniEngine.legalMovesForPiece(state, selectedIndex)
            else -> emptyList()
        }
    }
    val allCapturePieces = remember(state) {
        if (state.phase == BarahPhase.MOVEMENT && !state.isGameOver) {
            BarahTaniEngine.legalMoves(state).filter { it.isCapture }.map { it.from }.toSet()
        } else emptySet()
    }

    AnimatedLavenderBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(
                    top = safePadding.calculateTopPadding() + 8.dp,
                    bottom = safePadding.calculateBottomPadding() + 12.dp,
                    start = 14.dp,
                    end = 14.dp
                ),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 560.dp)
                    .weight(1f),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                // Top Control Toolbar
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
                            testTag = "barah_home_button"
                        )
                        GlossyCircleIconButton(
                            icon = Icons.Rounded.Refresh,
                            contentDescription = labels.restart,
                            onClick = onRestart,
                            testTag = "barah_restart_button"
                        )
                    }

                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = labels.barahTitle,
                            style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                            color = RoyalPurpleDeep
                        )
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = PureWhite.copy(alpha = 0.85f),
                            modifier = Modifier.border(1.dp, Lavender, RoundedCornerShape(12.dp))
                        ) {
                            Text(
                                text = "${if (state.phase == BarahPhase.PLACEMENT) "Place" else "Move"} • ${formatDuration(elapsedSeconds)}",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = RoyalPurple,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 2.dp)
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        GlossyCircleIconButton(
                            icon = if (soundEnabled) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                            contentDescription = "Sound",
                            onClick = onToggleSound,
                            testTag = "barah_sound_button"
                        )
                        GlossyCircleIconButton(
                            icon = Icons.Rounded.Pause,
                            contentDescription = "Pause",
                            onClick = onTogglePause,
                            testTag = "barah_pause_button"
                        )
                    }
                }

                // Player 2 / Bot HUD
                PlayerHudCard(
                    name = config.p2Name,
                    player = Player.TWO,
                    countLabel = if (state.phase == BarahPhase.PLACEMENT) "LEFT" else "PIECES",
                    countValue = if (state.phase == BarahPhase.PLACEMENT) state.p2InHand else state.p2TotalPieces,
                    isActiveTurn = state.currentPlayer == Player.TWO && !state.isGameOver,
                    isThinking = isBotThinking,
                    subtitle = if (config.gameMode == GameMode.VS_BOT) "AI • ${config.difficulty.label}" else "Local Player 2",
                    modifier = Modifier.fillMaxWidth()
                )

                // Move / thinking status strip (generous height so "Bot is thinking..." stands out cleanly)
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
                            color = if (state.rules.forcedCapture && allCapturePieces.isNotEmpty()) Color(0xFFFFE5F2) else PureWhite.copy(alpha = 0.85f),
                            modifier = Modifier.border(
                                1.dp,
                                if (state.rules.forcedCapture && allCapturePieces.isNotEmpty()) PinkAccent else Lavender,
                                RoundedCornerShape(14.dp)
                            )
                        ) {
                            Text(
                                text = when {
                                    state.chainPieceIndex != null -> "Chain jump open! Jump again or tap Done."
                                    state.rules.forcedCapture && allCapturePieces.isNotEmpty() -> "Capture available! Jump an opponent piece."
                                    state.phase == BarahPhase.PLACEMENT -> "Tap any empty point to place your piece"
                                    selectedIndex != null -> "Tap a glowing target point to move"
                                    else -> "Move ${state.totalMoves + 1} • Select your piece"
                                },
                                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                color = if (state.rules.forcedCapture && allCapturePieces.isNotEmpty()) RoyalPurpleDeep else RoyalPurpleMutedText,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                            )
                        }
                    }
                }

                // 3D Barah Tani Board centered & responsive
                BoxWithConstraints(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f, fill = false),
                    contentAlignment = Alignment.Center
                ) {
                    val boardSize = minOf(maxWidth, maxHeight).coerceAtLeast(240.dp)
                    BarahTaniBoardCanvas(
                        state = state,
                        selectedIndex = selectedIndex,
                        legalMoves = legalMoves,
                        captureSourcePieces = allCapturePieces,
                        captureBurst = captureBurst,
                        interactionEnabled = !isPaused && !isBotThinking && !state.isGameOver &&
                            (config.gameMode == GameMode.LOCAL_PVP || state.currentPlayer == Player.ONE),
                        onNodeTapped = onNodeTapped,
                        modifier = Modifier
                            .size(boardSize)
                            .testTag("barah_tani_board")
                    )
                }

                // Optional Stop Chain button when player can stop a multi-jump
                AnimatedVisibility(visible = BarahTaniEngine.canEndChain(state) && !isBotThinking) {
                    ShinyGradientButton(
                        text = "Finish Chain Turn",
                        icon = Icons.Rounded.DoneAll,
                        onClick = onEndChain,
                        colors = listOf(GoldenYellow, GoldenAmber),
                        contentColor = RoyalPurpleDarkText,
                        borderColor = PureWhite,
                        height = 46.dp,
                        modifier = Modifier.padding(vertical = 4.dp),
                        testTag = "barah_end_chain_button"
                    )
                }

                // Player 1 HUD
                PlayerHudCard(
                    name = config.p1Name,
                    player = Player.ONE,
                    countLabel = if (state.phase == BarahPhase.PLACEMENT) "LEFT" else "PIECES",
                    countValue = if (state.phase == BarahPhase.PLACEMENT) state.p1InHand else state.p1TotalPieces,
                    isActiveTurn = state.currentPlayer == Player.ONE && !state.isGameOver,
                    subtitle = "Captured: ${state.p1CapturedCount} • Royal Purple",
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
private fun BarahTaniBoardCanvas(
    state: BarahGameState,
    selectedIndex: Int?,
    legalMoves: List<BarahMove>,
    captureSourcePieces: Set<Int>,
    captureBurst: CaptureBurst?,
    interactionEnabled: Boolean,
    onNodeTapped: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    val infinite = rememberInfiniteTransition(label = "barah_anim")
    val pulse by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(950, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "node_pulse"
    )

    // Smooth, calm, slow slide/jump/place animation for the most recent move
    val moveAnim = remember { Animatable(1f) }
    val lastMoveDuration = remember(state.totalMoves) {
        val m = state.lastMove
        when {
            m == null -> 300
            m.isPlacement -> 680
            m.isCapture -> 1120
            else -> 920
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

    // Capture particle explosion animation (delayed slightly so it bursts as the jumper passes over)
    val burstAnim = remember { Animatable(1f) }
    LaunchedEffect(captureBurst?.id) {
        if (captureBurst != null) {
            burstAnim.snapTo(0f)
            kotlinx.coroutines.delay(440L)
            burstAnim.animateTo(1f, animationSpec = tween(durationMillis = 720, easing = FastOutSlowInEasing))
        }
    }

    val legalDestSet = remember(legalMoves) { legalMoves.associateBy { it.to } }

    Box(
        modifier = modifier
            .aspectRatio(1f)
            .shadow(18.dp, RoundedCornerShape(30.dp), ambientColor = RoyalPurple.copy(alpha = 0.55f))
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .pointerInput(interactionEnabled, state) {
                    if (!interactionEnabled) return@pointerInput
                    detectTapGestures { tapOffset ->
                        val pad = size.width * 0.115f
                        val gridSpan = size.width - pad * 2f
                        val step = gridSpan / (BarahTaniEngine.SIZE - 1)
                        var nearestIdx = -1
                        var nearestDist = Float.MAX_VALUE
                        for (i in 0 until BarahTaniEngine.TOTAL_NODES) {
                            val r = i / BarahTaniEngine.SIZE
                            val c = i % BarahTaniEngine.SIZE
                            val pt = Offset(pad + c * step, pad + r * step)
                            val d = hypot(tapOffset.x - pt.x, tapOffset.y - pt.y)
                            if (d < nearestDist) {
                                nearestDist = d
                                nearestIdx = i
                            }
                        }
                        if (nearestIdx >= 0 && nearestDist <= step * 0.52f) {
                            onNodeTapped(nearestIdx)
                        }
                    }
                }
        ) {
            val w = size.width
            val h = size.height
            val pad = w * 0.115f
            val gridSpan = w - pad * 2f
            val step = gridSpan / (BarahTaniEngine.SIZE - 1)

            fun nodePos(idx: Int): Offset {
                val r = idx / BarahTaniEngine.SIZE
                val c = idx % BarahTaniEngine.SIZE
                return Offset(pad + c * step, pad + r * step)
            }

            // 3D beveled royal amethyst & gold board frame
            drawRoundRect(
                color = BarahBoardEdge,
                topLeft = Offset(0f, 10f),
                size = Size(w, h - 10f),
                cornerRadius = CornerRadius(32.dp.toPx())
            )
            drawRoundRect(
                brush = Brush.linearGradient(
                    colors = listOf(BarahBoardSurfaceTop, RoyalPurple, BarahBoardSurfaceBottom),
                    start = Offset(0f, 0f),
                    end = Offset(w, h)
                ),
                topLeft = Offset(0f, 0f),
                size = Size(w, h - 12f),
                cornerRadius = CornerRadius(32.dp.toPx())
            )
            // Outer glowing gold border frame
            drawRoundRect(
                brush = Brush.linearGradient(listOf(Color(0xFFFFF2B2), GoldenYellow, GoldenAmber, Color(0xFFFFF2B2))),
                topLeft = Offset(4.dp.toPx(), 4.dp.toPx()),
                size = Size(w - 8.dp.toPx(), h - 12f - 8.dp.toPx()),
                cornerRadius = CornerRadius(28.dp.toPx()),
                style = Stroke(width = 4.dp.toPx())
            )
            // Secondary subtle filigree inner trim
            drawRoundRect(
                color = PureWhite.copy(alpha = 0.28f),
                topLeft = Offset(11.dp.toPx(), 11.dp.toPx()),
                size = Size(w - 22.dp.toPx(), h - 12f - 22.dp.toPx()),
                cornerRadius = CornerRadius(22.dp.toPx()),
                style = Stroke(width = 1.5.dp.toPx())
            )
            // Subtle glossy diagonal sheen across the velvet-crystal surface
            drawRoundRect(
                brush = Brush.linearGradient(
                    colors = listOf(PureWhite.copy(alpha = 0.22f), Color.Transparent, Color.Transparent),
                    start = Offset(0f, 0f),
                    end = Offset(w * 0.78f, h * 0.78f)
                ),
                topLeft = Offset(10.dp.toPx(), 10.dp.toPx()),
                size = Size(w - 20.dp.toPx(), h - 24.dp.toPx()),
                cornerRadius = CornerRadius(22.dp.toPx())
            )

            // Draw golden board lines with soft shadow
            for ((a, b) in BarahTaniEngine.boardEdges) {
                val p1 = nodePos(a)
                val p2 = nodePos(b)
                drawLine(
                    color = RoyalPurpleDeep.copy(alpha = 0.45f),
                    start = p1 + Offset(0f, 3f),
                    end = p2 + Offset(0f, 3f),
                    strokeWidth = 5.5.dp.toPx(),
                    cap = StrokeCap.Round
                )
                drawLine(
                    color = BarahLineGold,
                    start = p1,
                    end = p2,
                    strokeWidth = 3.dp.toPx(),
                    cap = StrokeCap.Round
                )
            }

            // Highlight jump arrow for legal captures from selected piece
            for (move in legalMoves) {
                if (move.isCapture && move.from >= 0) {
                    val pFrom = nodePos(move.from)
                    val pTo = nodePos(move.to)
                    drawLine(
                        color = PinkAccent.copy(alpha = 0.6f + 0.35f * pulse),
                        start = pFrom,
                        end = pTo,
                        strokeWidth = 6.dp.toPx(),
                        cap = StrokeCap.Round
                    )
                }
            }

            // Draw intersection nodes & legal move rings
            for (i in 0 until BarahTaniEngine.TOTAL_NODES) {
                val pt = nodePos(i)
                drawCircle(
                    color = RoyalPurpleDeep.copy(alpha = 0.55f),
                    radius = step * 0.14f,
                    center = pt + Offset(0f, 2f)
                )
                drawCircle(
                    brush = Brush.radialGradient(listOf(PureWhite, BarahLineGold)),
                    radius = step * 0.125f,
                    center = pt
                )

                val legalMove = legalDestSet[i]
                if (legalMove != null && state.phase == BarahPhase.MOVEMENT) {
                    val ringColor = if (legalMove.isCapture) PinkAccent else SkyBlue
                    val ringR = step * (0.28f + 0.08f * pulse)
                    drawCircle(
                        color = ringColor.copy(alpha = 0.28f + 0.22f * pulse),
                        radius = ringR,
                        center = pt
                    )
                    drawCircle(
                        color = PureWhite,
                        radius = step * 0.22f,
                        center = pt,
                        style = Stroke(width = 3.dp.toPx())
                    )
                } else if (legalMove != null && state.phase == BarahPhase.PLACEMENT) {
                    drawCircle(
                        color = SkyBlue.copy(alpha = 0.25f + 0.2f * pulse),
                        radius = step * 0.24f,
                        center = pt
                    )
                }
            }

            // Highlight friendly pieces that have a forced capture available
            if (state.phase == BarahPhase.MOVEMENT && state.rules.forcedCapture) {
                for (src in captureSourcePieces) {
                    val pt = nodePos(src)
                    drawCircle(
                        color = PinkAccent.copy(alpha = 0.45f + 0.4f * pulse),
                        radius = step * (0.37f + 0.05f * pulse),
                        center = pt,
                        style = Stroke(width = 3.dp.toPx())
                    )
                }
            }

            // Draw pieces (moving piece rendered last so it gracefully glides ABOVE other pieces!)
            val pieceRadius = step * 0.305f
            val lastMove = state.lastMove
            val isSlidingNow = lastMove != null && !lastMove.isPlacement && lastMove.from >= 0 && moveAnim.value < 1f

            // Glowing glide path trail while the piece travels calmly across the board
            if (isSlidingNow && lastMove != null) {
                val t = moveAnim.value
                val startPos = nodePos(lastMove.from)
                val endPos = nodePos(lastMove.to)
                val liftAmp = if (lastMove.isCapture) step * 0.42f else step * 0.18f
                val headPos = Offset(
                    x = startPos.x + (endPos.x - startPos.x) * t,
                    y = startPos.y + (endPos.y - startPos.y) * t - (sin(t * PI) * liftAmp).toFloat()
                )
                drawLine(
                    brush = Brush.linearGradient(
                        colors = listOf(Color.Transparent, GoldenYellow.copy(alpha = 0.7f * (1f - t * 0.35f)), PureWhite.copy(alpha = 0.85f)),
                        start = startPos,
                        end = headPos
                    ),
                    start = startPos,
                    end = headPos,
                    strokeWidth = 7.dp.toPx(),
                    cap = StrokeCap.Round
                )
                // Soft subtle destination marker ring while piece travels
                drawCircle(
                    color = GoldenYellow.copy(alpha = 0.45f * (1f - t)),
                    radius = step * 0.25f,
                    center = endPos,
                    style = Stroke(width = 2.5.dp.toPx())
                )
            }

            fun drawBarahPieceAt(i: Int, owner: Player) {
                val targetPos = nodePos(i)
                val isMovingThis = lastMove != null && lastMove.to == i && !lastMove.isPlacement && lastMove.from >= 0 && moveAnim.value < 1f
                val isPlacingThis = lastMove != null && lastMove.to == i && lastMove.isPlacement && moveAnim.value < 1f
                val t = moveAnim.value

                val liftOffsetY = if (isMovingThis) {
                    val liftAmp = if (lastMove!!.isCapture) step * 0.42f else step * 0.18f
                    (sin(t * PI) * liftAmp).toFloat()
                } else 0f

                val groundPos = if (isMovingThis) {
                    val startPos = nodePos(lastMove!!.from)
                    Offset(
                        x = startPos.x + (targetPos.x - startPos.x) * t,
                        y = startPos.y + (targetPos.y - startPos.y) * t
                    )
                } else targetPos

                val drawPos = Offset(groundPos.x, groundPos.y - liftOffsetY)

                val scale = when {
                    isPlacingThis -> {
                        val pop = if (t < 0.72f) (t / 0.72f) * 1.12f else 1.12f - ((t - 0.72f) / 0.28f) * 0.12f
                        0.28f + 0.72f * pop
                    }
                    isMovingThis -> 1f + (sin(t * PI) * (if (lastMove!!.isCapture) 0.22 else 0.12)).toFloat()
                    selectedIndex == i -> 1.08f + 0.06f * pulse
                    else -> 1f
                }

                val r = pieceRadius * scale
                val isP1 = owner == Player.ONE

                // Soft glowing ripple on landing during placement
                if (isPlacingThis) {
                    drawCircle(
                        color = (if (isP1) P1Light else GoldenYellow).copy(alpha = (1f - t) * 0.7f),
                        radius = step * (0.20f + 0.34f * t),
                        center = groundPos,
                        style = Stroke(width = 3.dp.toPx())
                    )
                }

                // Selection halo
                if (selectedIndex == i || isMovingThis) {
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(GoldenYellow.copy(alpha = if (isMovingThis) 0.7f else 0.85f), Color.Transparent),
                            center = drawPos,
                            radius = r * 1.65f
                        ),
                        radius = r * 1.65f,
                        center = drawPos
                    )
                }

                // 3D drop shadow (stays on the board surface as the piece gently lifts!)
                val shadowOffset = r * 0.22f + liftOffsetY * 0.35f
                val shadowAlpha = (0.46f - (liftOffsetY / (step * 0.9f)) * 0.20f).coerceIn(0.18f, 0.46f)
                drawCircle(
                    color = Color(0xFF280C66).copy(alpha = shadowAlpha),
                    radius = r * (1.0f - (liftOffsetY / (step * 2.4f)).coerceIn(0f, 0.22f)),
                    center = groundPos + Offset(0f, shadowOffset)
                )

                // Outer metallic bevel rim
                drawCircle(
                    brush = Brush.linearGradient(
                        if (isP1) listOf(PureWhite, P1Light, P1Dark) else listOf(PureWhite, P2Light, P2Dark)
                    ),
                    radius = r,
                    center = drawPos
                )

                // Main glossy gem dome
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = if (isP1) listOf(P1Light, P1Core, P1Dark) else listOf(P2Light, P2Core, P2Dark),
                        center = drawPos - Offset(r * 0.28f, r * 0.28f),
                        radius = r * 1.28f
                    ),
                    radius = r * 0.88f,
                    center = drawPos
                )

                // Decorative inner ring for authentic carved coin look
                drawCircle(
                    color = if (isP1) GoldenYellow.copy(alpha = 0.65f) else PureWhite.copy(alpha = 0.75f),
                    radius = r * 0.56f,
                    center = drawPos,
                    style = Stroke(width = 1.8.dp.toPx())
                )

                // Specular glass highlight
                drawCircle(
                    color = PureWhite.copy(alpha = 0.78f),
                    radius = r * 0.22f,
                    center = drawPos - Offset(r * 0.28f, r * 0.32f)
                )
            }

            // Draw stationary pieces first, then moving piece on top
            val movingIdx = if (isSlidingNow) lastMove!!.to else -1
            for (i in 0 until BarahTaniEngine.TOTAL_NODES) {
                if (i == movingIdx) continue
                val owner = state.board[i]
                if (owner != Player.NONE) drawBarahPieceAt(i, owner)
            }
            if (movingIdx in 0 until BarahTaniEngine.TOTAL_NODES) {
                val movingOwner = state.board[movingIdx]
                if (movingOwner != Player.NONE) drawBarahPieceAt(movingIdx, movingOwner)
            }

            // Capture sparkle burst animation
            if (captureBurst != null && burstAnim.value < 1f) {
                val cPos = nodePos(captureBurst.nodeIndex)
                val t = burstAnim.value
                val alpha = (1f - t).coerceIn(0f, 1f)
                val burstColor = if (captureBurst.isPlayerOneCaptured) P1Light else GoldenYellow
                drawCircle(
                    color = PureWhite.copy(alpha = alpha * 0.8f),
                    radius = step * (0.20f + 0.55f * t),
                    center = cPos,
                    style = Stroke(width = (6f * alpha).dp.toPx())
                )
                for (k in 0 until 10) {
                    val ang = k * (2.0 * PI / 10.0)
                    val dist = step * (0.15f + 0.52f * t)
                    val p = cPos + Offset((cos(ang) * dist).toFloat(), (sin(ang) * dist).toFloat())
                    drawCircle(
                        color = (if (k % 2 == 0) GoldenYellow else burstColor).copy(alpha = alpha),
                        radius = (7f * alpha).coerceAtLeast(1.5f),
                        center = p
                    )
                }
            }
        }
    }
}
