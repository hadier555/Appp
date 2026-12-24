package com.example.tanimasters.ui.screens

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.VolumeOff
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.tanimasters.data.GameStatsEntity
import com.example.tanimasters.data.SavedMatchEntity
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.ui.components.AnimatedLavenderBackdrop
import com.example.tanimasters.ui.components.GlossyCircleIconButton
import com.example.tanimasters.ui.components.ShinyGradientButton
import com.example.tanimasters.ui.components.formatDuration
import com.example.tanimasters.ui.i18n.LocalizedLabels
import com.example.tanimasters.ui.theme.GoldenAmber
import com.example.tanimasters.ui.theme.GoldenDeep
import com.example.tanimasters.ui.theme.GoldenSoft
import com.example.tanimasters.ui.theme.GoldenYellow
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
import com.example.tanimasters.ui.theme.SkyBlueDeep
import com.example.tanimasters.ui.theme.SkyBlueSoft

@Composable
fun HomeScreen(
    labels: LocalizedLabels,
    allStats: List<GameStatsEntity>,
    savedMatches: List<SavedMatchEntity>,
    soundEnabled: Boolean,
    onSelectGame: (GameType) -> Unit,
    onResumeMatch: (SavedMatchEntity) -> Unit,
    onOpenTutorial: (GameType) -> Unit,
    onOpenStats: () -> Unit,
    onOpenSettings: () -> Unit,
    onToggleSound: () -> Unit
) {
    val totalWins = allStats.sumOf { it.wins }
    val bestStreak = allStats.maxOfOrNull { it.bestStreak } ?: 0
    val totalPlayed = allStats.sumOf { it.totalMatches }
    var highlightedGame by remember { mutableStateOf<GameType?>(null) }

    val safePadding = WindowInsets.safeDrawing.asPaddingValues()

    AnimatedLavenderBackdrop {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val isWide = maxWidth >= 680.dp
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(
                        top = safePadding.calculateTopPadding() + 12.dp,
                        bottom = safePadding.calculateBottomPadding() + 24.dp,
                        start = 18.dp,
                        end = 18.dp
                    ),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 920.dp)
                ) {
                    // Top header bar
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                            Box(
                                modifier = Modifier
                                    .size(48.dp)
                                    .shadow(8.dp, RoundedCornerShape(16.dp), ambientColor = RoyalPurple.copy(alpha = 0.4f))
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(Brush.linearGradient(listOf(NeonPurple, RoyalPurpleDeep)))
                                    .border(2.dp, GoldenYellow, RoundedCornerShape(16.dp)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.EmojiEvents,
                                    contentDescription = "Game Master Trophy",
                                    tint = GoldenYellow,
                                    modifier = Modifier.size(28.dp)
                                )
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Column {
                                Text(
                                    text = labels.appTitle,
                                    style = MaterialTheme.typography.headlineLarge.copy(fontSize = 26.sp),
                                    color = RoyalPurpleDeep,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = labels.appSubtitle,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = RoyalPurpleMutedText,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            GlossyCircleIconButton(
                                icon = if (soundEnabled) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                                contentDescription = "Toggle Sound",
                                onClick = onToggleSound,
                                testTag = "home_sound_button"
                            )
                            GlossyCircleIconButton(
                                icon = Icons.Rounded.BarChart,
                                contentDescription = labels.stats,
                                onClick = onOpenStats,
                                tint = RoyalPurple,
                                borderColor = GoldenYellow.copy(alpha = 0.7f),
                                testTag = "home_stats_button"
                            )
                            GlossyCircleIconButton(
                                icon = Icons.Rounded.Settings,
                                contentDescription = labels.settings,
                                onClick = onOpenSettings,
                                testTag = "home_settings_button"
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(18.dp))

                    // Quick royal player summary banner
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        color = PureWhite.copy(alpha = 0.92f),
                        shadowElevation = 6.dp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(
                                1.5.dp,
                                Brush.horizontalGradient(listOf(GoldenYellow, LightPurple, SkyBlue)),
                                RoundedCornerShape(24.dp)
                            )
                            .clickable(onClick = onOpenStats)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 12.dp),
                            horizontalArrangement = Arrangement.SpaceEvenly,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            HomeStatChip(
                                icon = Icons.Rounded.EmojiEvents,
                                value = "$totalWins",
                                label = "Wins",
                                iconTint = GoldenAmber,
                                bgColor = GoldenSoft
                            )
                            HomeStatChip(
                                icon = Icons.Rounded.LocalFireDepartment,
                                value = "$bestStreak",
                                label = "Best Streak",
                                iconTint = PinkAccent,
                                bgColor = Color(0xFFFFE5F3)
                            )
                            HomeStatChip(
                                icon = Icons.Rounded.AutoAwesome,
                                value = "$totalPlayed",
                                label = "Matches",
                                iconTint = RoyalPurple,
                                bgColor = LavenderLight
                            )
                        }
                    }

                    // Resume saved match banner(s)
                    val latestSaved = savedMatches.maxByOrNull { it.updatedAtMillis }
                    if (latestSaved != null) {
                        Spacer(modifier = Modifier.height(14.dp))
                        val title = if (latestSaved.gameTypeId == GameType.BARAH_TANI.id) labels.barahTitle else labels.teenTitle
                        Surface(
                            shape = RoundedCornerShape(22.dp),
                            shadowElevation = 8.dp,
                            color = PureWhite,
                            modifier = Modifier
                                .fillMaxWidth()
                                .border(2.dp, GoldenYellow, RoundedCornerShape(22.dp))
                                .clickable { onResumeMatch(latestSaved) }
                                .testTag("resume_saved_match_card")
                        ) {
                            Row(
                                modifier = Modifier
                                    .background(Brush.horizontalGradient(listOf(Color(0xFFFFF8DC), PureWhite, LavenderLight)))
                                    .padding(horizontal = 16.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                                    Box(
                                        modifier = Modifier
                                            .size(42.dp)
                                            .clip(CircleShape)
                                            .background(Brush.linearGradient(listOf(GoldenYellow, GoldenAmber))),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(
                                            imageVector = Icons.Rounded.PlayArrow,
                                            contentDescription = null,
                                            tint = RoyalPurpleDarkText,
                                            modifier = Modifier.size(26.dp)
                                        )
                                    }
                                    Spacer(modifier = Modifier.width(12.dp))
                                    Column {
                                        Text(
                                            text = "Continue $title",
                                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                                            color = RoyalPurpleDeep
                                        )
                                        Text(
                                            text = "${latestSaved.p1Name} vs ${latestSaved.p2Name} • ${formatDuration(latestSaved.elapsedSeconds)}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = RoyalPurpleMutedText,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                                Surface(
                                    shape = RoundedCornerShape(14.dp),
                                    color = RoyalPurple
                                ) {
                                    Text(
                                        text = "Resume",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = PureWhite,
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                                    )
                                }
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(22.dp))

                    Text(
                        text = "Choose Your Strategy Board",
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                        color = RoyalPurpleDeep
                    )
                    Spacer(modifier = Modifier.height(12.dp))

                    if (isWide) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(18.dp)
                        ) {
                            GameFeatureCard(
                                title = labels.barahTitle,
                                subtitle = "12 Pieces • 5×5 Board",
                                description = labels.barahDesc,
                                imageRes = R.drawable.img_barah_tani_card,
                                playLabel = labels.playNow,
                                helpLabel = labels.howToPlay,
                                isHighlighted = highlightedGame == GameType.BARAH_TANI,
                                gradientColors = listOf(Color(0xFF8C5CFA), Color(0xFF6233D9)),
                                accentBorder = GoldenYellow,
                                badgeBg = GoldenSoft,
                                badgeText = GoldenDeep,
                                buttonColors = listOf(GoldenYellow, GoldenAmber),
                                buttonTextColor = RoyalPurpleDarkText,
                                testTag = "card_barah_tani",
                                playButtonTag = "play_barah_tani_button",
                                onCardTap = {
                                    highlightedGame = GameType.BARAH_TANI
                                    onSelectGame(GameType.BARAH_TANI)
                                },
                                onHowToPlay = { onOpenTutorial(GameType.BARAH_TANI) },
                                modifier = Modifier.weight(1f)
                            )
                            GameFeatureCard(
                                title = labels.teenTitle,
                                subtitle = "3 Pieces • 3×3 Board",
                                description = labels.teenDesc,
                                imageRes = R.drawable.img_teen_tani_card,
                                playLabel = labels.playNow,
                                helpLabel = labels.howToPlay,
                                isHighlighted = highlightedGame == GameType.TEEN_TANI,
                                gradientColors = listOf(Color(0xFF53C8FF), Color(0xFF7B57F8)),
                                accentBorder = SkyBlue,
                                badgeBg = SkyBlueSoft,
                                badgeText = SkyBlueDeep,
                                buttonColors = listOf(NeonPurple, RoyalPurple, RoyalPurpleDeep),
                                buttonTextColor = PureWhite,
                                testTag = "card_teen_tani",
                                playButtonTag = "play_teen_tani_button",
                                onCardTap = {
                                    highlightedGame = GameType.TEEN_TANI
                                    onSelectGame(GameType.TEEN_TANI)
                                },
                                onHowToPlay = { onOpenTutorial(GameType.TEEN_TANI) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    } else {
                        GameFeatureCard(
                            title = labels.barahTitle,
                            subtitle = "12 Pieces • 5×5 Board",
                            description = labels.barahDesc,
                            imageRes = R.drawable.img_barah_tani_card,
                            playLabel = labels.playNow,
                            helpLabel = labels.howToPlay,
                            isHighlighted = highlightedGame == GameType.BARAH_TANI,
                            gradientColors = listOf(Color(0xFF8C5CFA), Color(0xFF6233D9)),
                            accentBorder = GoldenYellow,
                            badgeBg = GoldenSoft,
                            badgeText = GoldenDeep,
                            buttonColors = listOf(GoldenYellow, GoldenAmber),
                            buttonTextColor = RoyalPurpleDarkText,
                            testTag = "card_barah_tani",
                            playButtonTag = "play_barah_tani_button",
                            onCardTap = {
                                highlightedGame = GameType.BARAH_TANI
                                onSelectGame(GameType.BARAH_TANI)
                            },
                            onHowToPlay = { onOpenTutorial(GameType.BARAH_TANI) },
                            modifier = Modifier.fillMaxWidth()
                        )
                        Spacer(modifier = Modifier.height(18.dp))
                        GameFeatureCard(
                            title = labels.teenTitle,
                            subtitle = "3 Pieces • 3×3 Board",
                            description = labels.teenDesc,
                            imageRes = R.drawable.img_teen_tani_card,
                            playLabel = labels.playNow,
                            helpLabel = labels.howToPlay,
                            isHighlighted = highlightedGame == GameType.TEEN_TANI,
                            gradientColors = listOf(Color(0xFF53C8FF), Color(0xFF7B57F8)),
                            accentBorder = SkyBlue,
                            badgeBg = SkyBlueSoft,
                            badgeText = SkyBlueDeep,
                            buttonColors = listOf(NeonPurple, RoyalPurple, RoyalPurpleDeep),
                            buttonTextColor = PureWhite,
                            testTag = "card_teen_tani",
                            playButtonTag = "play_teen_tani_button",
                            onCardTap = {
                                highlightedGame = GameType.TEEN_TANI
                                onSelectGame(GameType.TEEN_TANI)
                            },
                            onHowToPlay = { onOpenTutorial(GameType.TEEN_TANI) },
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun HomeStatChip(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    value: String,
    label: String,
    iconTint: Color,
    bgColor: Color
) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier
                .size(34.dp)
                .clip(CircleShape)
                .background(bgColor),
            contentAlignment = Alignment.Center
        ) {
            Icon(imageVector = icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(19.dp))
        }
        Spacer(modifier = Modifier.width(8.dp))
        Column {
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                color = RoyalPurpleDarkText
            )
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = RoyalPurpleMutedText
            )
        }
    }
}

@Composable
private fun GameFeatureCard(
    title: String,
    subtitle: String,
    description: String,
    imageRes: Int,
    playLabel: String,
    helpLabel: String,
    isHighlighted: Boolean,
    gradientColors: List<Color>,
    accentBorder: Color,
    badgeBg: Color,
    badgeText: Color,
    buttonColors: List<Color>,
    buttonTextColor: Color,
    testTag: String,
    playButtonTag: String,
    onCardTap: () -> Unit,
    onHowToPlay: () -> Unit,
    modifier: Modifier = Modifier
) {
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()

    val glowTransition = rememberInfiniteTransition(label = "card_glow")
    val glowPulse by glowTransition.animateFloat(
        initialValue = 0.65f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1800, easing = LinearEasing), RepeatMode.Reverse),
        label = "border_glow"
    )
    val animatedBorderColor by animateColorAsState(
        targetValue = if (pressed || isHighlighted) GoldenYellow else accentBorder.copy(alpha = glowPulse),
        animationSpec = spring(),
        label = "card_border"
    )

    val cardScale = if (pressed) 0.98f else 1f
    val shape = RoundedCornerShape(30.dp)

    Surface(
        shape = shape,
        shadowElevation = if (pressed) 6.dp else 14.dp,
        color = PureWhite,
        modifier = modifier
            .scale(cardScale)
            .border(width = if (pressed || isHighlighted) 3.5.dp else 2.5.dp, color = animatedBorderColor, shape = shape)
            .clip(shape)
            .clickable(
                interactionSource = interactionSource,
                indication = ripple(color = PureWhite.copy(alpha = 0.3f)),
                onClick = onCardTap
            )
            .testTag(testTag)
    ) {
        Column {
            // Illustrated art hero section
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(16f / 10f)
                    .background(Brush.linearGradient(gradientColors))
            ) {
                Image(
                    painter = painterResource(id = imageRes),
                    contentDescription = "$title illustration",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
                // Soft bottom scrim so badge pops cleanly
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp)
                        .align(Alignment.BottomCenter)
                        .background(
                            Brush.verticalGradient(
                                listOf(Color.Transparent, RoyalPurpleDeep.copy(alpha = 0.35f))
                            )
                        )
                )
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = badgeBg.copy(alpha = 0.96f),
                    shadowElevation = 4.dp,
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(12.dp)
                ) {
                    Text(
                        text = subtitle,
                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.ExtraBold),
                        color = badgeText,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp)
                    )
                }
            }

            // Card details & actions
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Brush.verticalGradient(listOf(PureWhite, LavenderLight.copy(alpha = 0.65f))))
                    .padding(horizontal = 18.dp, vertical = 16.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = title,
                            style = MaterialTheme.typography.displayMedium.copy(fontSize = 24.sp),
                            color = RoyalPurpleDeep
                        )
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = description,
                            style = MaterialTheme.typography.bodyMedium,
                            color = RoyalPurpleMutedText,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    GlossyCircleIconButton(
                        icon = Icons.AutoMirrored.Rounded.HelpOutline,
                        contentDescription = helpLabel,
                        onClick = onHowToPlay,
                        backgroundColor = LavenderLight,
                        borderColor = LightPurple,
                        testTag = "${testTag}_help"
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))
                ShinyGradientButton(
                    text = playLabel,
                    icon = Icons.Rounded.PlayArrow,
                    onClick = onCardTap,
                    colors = buttonColors,
                    contentColor = buttonTextColor,
                    borderColor = PureWhite,
                    height = 50.dp,
                    contentPadding = PaddingValues(horizontal = 20.dp),
                    modifier = Modifier.fillMaxWidth(),
                    testTag = playButtonTag
                )
            }
        }
    }
}
