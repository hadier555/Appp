package com.example.tanimasters.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.tanimasters.game.common.Player
import com.example.tanimasters.ui.theme.GoldenAmber
import com.example.tanimasters.ui.theme.GoldenDeep
import com.example.tanimasters.ui.theme.GoldenYellow
import com.example.tanimasters.ui.theme.Lavender
import com.example.tanimasters.ui.theme.LavenderLight
import com.example.tanimasters.ui.theme.LightPurple
import com.example.tanimasters.ui.theme.NeonPurple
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
import com.example.tanimasters.ui.theme.SoftBackground
import kotlin.math.cos
import kotlin.math.sin

/**
 * Bright, dreamy lavender-purple animated backdrop with softly drifting pastel orbs & sparkles.
 */
@Composable
fun AnimatedLavenderBackdrop(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit
) {
    val infinite = rememberInfiniteTransition(label = "backdrop_motion")
    val drift by infinite.animateFloat(
        initialValue = 0f,
        targetValue = (Math.PI * 2).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 14_000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "orb_drift"
    )
    val twinkle by infinite.animateFloat(
        initialValue = 0.45f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 2200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "twinkle"
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFFE7DAFF),
                        Color(0xFFF9F4FF),
                        Color(0xFFEFE6FF),
                        Color(0xFFDED0FF)
                    )
                )
            )
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height

            // Soft glowing pastel orbs
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(LightPurple.copy(alpha = 0.42f), Color.Transparent),
                    center = Offset(w * (0.18f + 0.04f * cos(drift)), h * (0.14f + 0.02f * sin(drift))),
                    radius = w * 0.55f
                ),
                radius = w * 0.55f,
                center = Offset(w * (0.18f + 0.04f * cos(drift)), h * (0.14f + 0.02f * sin(drift)))
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(SkyBlue.copy(alpha = 0.25f), Color.Transparent),
                    center = Offset(w * (0.86f - 0.04f * sin(drift)), h * (0.30f + 0.03f * cos(drift))),
                    radius = w * 0.48f
                ),
                radius = w * 0.48f,
                center = Offset(w * (0.86f - 0.04f * sin(drift)), h * (0.30f + 0.03f * cos(drift)))
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(PinkAccent.copy(alpha = 0.22f), Color.Transparent),
                    center = Offset(w * (0.20f + 0.03f * sin(drift)), h * (0.82f - 0.02f * cos(drift))),
                    radius = w * 0.45f
                ),
                radius = w * 0.45f,
                center = Offset(w * (0.20f + 0.03f * sin(drift)), h * (0.82f - 0.02f * cos(drift)))
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(GoldenYellow.copy(alpha = 0.26f), Color.Transparent),
                    center = Offset(w * (0.82f + 0.03f * cos(drift)), h * (0.86f + 0.02f * sin(drift))),
                    radius = w * 0.42f
                ),
                radius = w * 0.42f,
                center = Offset(w * (0.82f + 0.03f * cos(drift)), h * (0.86f + 0.02f * sin(drift)))
            )

            // Crisp floating sparkles
            val sparkles = listOf(
                Triple(0.12f, 0.22f, GoldenYellow),
                Triple(0.88f, 0.16f, PureWhite),
                Triple(0.76f, 0.50f, NeonPurple),
                Triple(0.15f, 0.58f, SkyBlue),
                Triple(0.90f, 0.72f, PinkAccent),
                Triple(0.45f, 0.08f, GoldenYellow),
                Triple(0.32f, 0.90f, PureWhite)
            )
            sparkles.forEachIndexed { idx, (fx, fy, color) ->
                val phase = if (idx % 2 == 0) twinkle else 1.45f - twinkle
                val cx = w * fx + 8f * sin(drift + idx)
                val cy = h * fy + 10f * cos(drift + idx * 1.2f)
                val r = 4.5f + (idx % 3) * 1.8f
                drawCircle(color.copy(alpha = (0.35f * phase).coerceIn(0.1f, 0.75f)), radius = r * 1.8f, center = Offset(cx, cy))
                drawCircle(PureWhite.copy(alpha = (0.65f * phase).coerceIn(0.2f, 0.95f)), radius = r * 0.7f, center = Offset(cx, cy))
            }
        }
        content()
    }
}

/**
 * Shiny 3D gradient button with golden or white border highlight and spring press feedback.
 */
@Composable
fun ShinyGradientButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    colors: List<Color> = listOf(NeonPurple, RoyalPurple, RoyalPurpleDeep),
    borderColor: Color = GoldenYellow.copy(alpha = 0.85f),
    contentColor: Color = PureWhite,
    height: Dp = 54.dp,
    testTag: String = "shiny_button",
    enabled: Boolean = true,
    contentPadding: PaddingValues = PaddingValues(horizontal = 22.dp, vertical = 10.dp)
) {
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed && enabled) 0.95f else 1f,
        animationSpec = spring(dampingRatio = 0.55f, stiffness = 500f),
        label = "btn_scale"
    )
    val shape = RoundedCornerShape(28.dp)

    Box(
        modifier = modifier
            .scale(scale)
            .height(height)
            .shadow(
                elevation = if (pressed) 3.dp else 10.dp,
                shape = shape,
                ambientColor = RoyalPurple.copy(alpha = 0.45f),
                spotColor = RoyalPurple.copy(alpha = 0.45f)
            )
            .clip(shape)
            .background(
                Brush.verticalGradient(
                    if (enabled) colors else listOf(Lavender, LightPurple)
                )
            )
            .border(width = 2.dp, color = if (enabled) borderColor else PureWhite.copy(alpha = 0.5f), shape = shape)
            .clickable(
                enabled = enabled,
                interactionSource = interactionSource,
                indication = ripple(color = PureWhite.copy(alpha = 0.35f)),
                role = Role.Button,
                onClick = onClick
            )
            .testTag(testTag),
        contentAlignment = Alignment.Center
    ) {
        // Glossy top highlight strip
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(height * 0.45f)
                .align(Alignment.TopCenter)
                .padding(horizontal = 6.dp, vertical = 3.dp)
                .clip(RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp, bottomStart = 12.dp, bottomEnd = 12.dp))
                .background(
                    Brush.verticalGradient(
                        listOf(PureWhite.copy(alpha = 0.36f), Color.Transparent)
                    )
                )
        )
        Row(
            modifier = Modifier.padding(contentPadding),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            if (icon != null) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = if (enabled) contentColor else RoyalPurpleMutedText,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
            }
            Text(
                text = text,
                style = MaterialTheme.typography.titleMedium.copy(
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 0.3.sp
                ),
                color = if (enabled) contentColor else RoyalPurpleMutedText,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

/**
 * Circular glossy action button honoring minimum 48.dp touch target.
 */
@Composable
fun GlossyCircleIconButton(
    icon: ImageVector,
    contentDescription: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    tint: Color = RoyalPurple,
    backgroundColor: Color = PureWhite,
    borderColor: Color = Lavender,
    testTag: String = "circle_icon_button"
) {
    Surface(
        onClick = onClick,
        shape = CircleShape,
        color = backgroundColor,
        shadowElevation = 6.dp,
        modifier = modifier
            .size(48.dp)
            .border(1.5.dp, borderColor, CircleShape)
            .testTag(testTag)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(
                imageVector = icon,
                contentDescription = contentDescription,
                tint = tint,
                modifier = Modifier.size(22.dp)
            )
        }
    }
}

/**
 * Glossy 3D spherical/gem piece visual used in legends, HUD badges, and tutorials.
 */
@Composable
fun GlossyPieceDot(
    player: Player,
    size: Dp = 24.dp,
    selected: Boolean = false,
    modifier: Modifier = Modifier
) {
    val core = if (player == Player.ONE) P1Core else P2Core
    val dark = if (player == Player.ONE) P1Dark else P2Dark
    val light = if (player == Player.ONE) P1Light else P2Light

    Canvas(modifier = modifier.size(size)) {
        val r = this.size.minDimension / 2f
        val center = Offset(this.size.width / 2f, this.size.height / 2f)
        if (selected) {
            drawCircle(
                color = GoldenYellow.copy(alpha = 0.65f),
                radius = r,
                center = center
            )
        }
        val bodyR = if (selected) r * 0.82f else r * 0.90f
        drawCircle(
            color = dark.copy(alpha = 0.35f),
            radius = bodyR,
            center = center + Offset(0f, bodyR * 0.14f)
        )
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(light, core, dark),
                center = center - Offset(bodyR * 0.30f, bodyR * 0.30f),
                radius = bodyR * 1.35f
            ),
            radius = bodyR,
            center = center
        )
        drawCircle(
            color = PureWhite.copy(alpha = 0.65f),
            radius = bodyR * 0.24f,
            center = center - Offset(bodyR * 0.30f, bodyR * 0.34f)
        )
    }
}

/**
 * Player HUD card with avatar piece, remaining counter, glowing active turn rim, and thinking pulse.
 */
@Composable
fun PlayerHudCard(
    name: String,
    player: Player,
    countLabel: String,
    countValue: Int,
    isActiveTurn: Boolean,
    isThinking: Boolean = false,
    subtitle: String? = null,
    modifier: Modifier = Modifier
) {
    val borderBrush = if (isActiveTurn) {
        Brush.linearGradient(listOf(GoldenYellow, PinkAccent, RoyalPurple))
    } else {
        Brush.linearGradient(listOf(Lavender, PureWhite))
    }
    val shape = RoundedCornerShape(22.dp)

    val pulseTransition = rememberInfiniteTransition(label = "hud_pulse")
    val pulseScale by pulseTransition.animateFloat(
        initialValue = 1f,
        targetValue = 1.03f,
        animationSpec = infiniteRepeatable(tween(700), RepeatMode.Reverse),
        label = "pulse"
    )

    Surface(
        shape = shape,
        color = if (isActiveTurn) PureWhite else PureWhite.copy(alpha = 0.84f),
        shadowElevation = if (isActiveTurn) 10.dp else 3.dp,
        modifier = modifier
            .scale(if (isActiveTurn) pulseScale else 1f)
            .border(width = if (isActiveTurn) 2.5.dp else 1.dp, brush = borderBrush, shape = shape)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(if (player == Player.ONE) LavenderLight else Color(0xFFFFF6D6)),
                contentAlignment = Alignment.Center
            ) {
                GlossyPieceDot(player = player, size = 30.dp, selected = isActiveTurn)
            }
            Spacer(modifier = Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = name,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                    color = RoyalPurpleDarkText,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = when {
                        isThinking -> "Thinking..."
                        subtitle != null -> subtitle
                        isActiveTurn -> "Your Turn"
                        else -> "Waiting"
                    },
                    style = MaterialTheme.typography.labelSmall,
                    color = if (isActiveTurn) RoyalPurple else RoyalPurpleMutedText,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Spacer(modifier = Modifier.width(6.dp))
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .clip(RoundedCornerShape(14.dp))
                    .background(if (player == Player.ONE) Lavender else Color(0xFFFFF0B8))
                    .padding(horizontal = 10.dp, vertical = 4.dp)
            ) {
                Text(
                    text = "$countValue",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                    color = if (player == Player.ONE) RoyalPurpleDeep else GoldenDeep
                )
                Text(
                    text = countLabel,
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 9.sp),
                    color = if (player == Player.ONE) RoyalPurple else GoldenDeep
                )
            }
        }
    }
}

/**
 * Animated pulsing golden thinking indicator pill with sparkle icon & luminous border.
 */
@Composable
fun ThinkingDotsBadge(text: String, modifier: Modifier = Modifier) {
    val inf = rememberInfiniteTransition(label = "dots")
    val phase by inf.animateFloat(
        initialValue = 0f,
        targetValue = 3f,
        animationSpec = infiniteRepeatable(tween(1100, easing = LinearEasing), RepeatMode.Restart),
        label = "dot_phase"
    )
    val glow by inf.animateFloat(
        initialValue = 0.7f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(650, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "thinking_glow"
    )
    val shape = RoundedCornerShape(22.dp)
    Surface(
        shape = shape,
        color = PureWhite,
        shadowElevation = 10.dp,
        modifier = modifier
            .scale(0.98f + 0.03f * glow)
            .border(
                width = 2.dp,
                brush = Brush.horizontalGradient(listOf(GoldenYellow, PinkAccent, RoyalPurple)),
                shape = shape
            )
    ) {
        Row(
            modifier = Modifier
                .background(Brush.horizontalGradient(listOf(Color(0xFFFFF8DC), PureWhite, LavenderLight)))
                .padding(horizontal = 16.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            repeat(3) { i ->
                val dist = kotlin.math.abs(phase - i)
                val alpha = (1f - dist * 0.45f).coerceIn(0.28f, 1f)
                val dotScale = (1f - dist * 0.25f).coerceIn(0.75f, 1.25f)
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .scale(dotScale)
                        .clip(CircleShape)
                        .background(
                            (when (i) {
                                0 -> RoyalPurple
                                1 -> PinkAccent
                                else -> GoldenAmber
                            }).copy(alpha = alpha)
                        )
                )
            }
            Spacer(modifier = Modifier.width(4.dp))
            Text(
                text = text,
                style = MaterialTheme.typography.titleMedium.copy(
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 14.sp
                ),
                color = RoyalPurpleDeep
            )
        }
    }
}

fun formatDuration(seconds: Long): String {
    val mins = seconds / 60
    val secs = seconds % 60
    return "%02d:%02d".format(mins, secs)
}
