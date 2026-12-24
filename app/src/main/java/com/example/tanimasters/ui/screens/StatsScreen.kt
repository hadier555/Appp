package com.example.tanimasters.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Group
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.SmartToy
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material3.Icon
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.tanimasters.data.GameStatsEntity
import com.example.tanimasters.data.MatchHistoryEntity
import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.ui.components.AnimatedLavenderBackdrop
import com.example.tanimasters.ui.components.GlossyCircleIconButton
import com.example.tanimasters.ui.components.formatDuration
import com.example.tanimasters.ui.i18n.LocalizedLabels
import com.example.tanimasters.ui.theme.EasyGreen
import com.example.tanimasters.ui.theme.EasyGreenDeep
import com.example.tanimasters.ui.theme.EasyGreenSoft
import com.example.tanimasters.ui.theme.GoldenAmber
import com.example.tanimasters.ui.theme.GoldenSoft
import com.example.tanimasters.ui.theme.GoldenYellow
import com.example.tanimasters.ui.theme.HardPink
import com.example.tanimasters.ui.theme.HardPinkDeep
import com.example.tanimasters.ui.theme.HardPinkSoft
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
fun StatsScreen(
    playerName: String,
    allStats: List<GameStatsEntity>,
    recentMatches: List<MatchHistoryEntity>,
    labels: LocalizedLabels,
    onBack: () -> Unit
) {
    BackHandler { onBack() }
    val safePadding = WindowInsets.safeDrawing.asPaddingValues()
    var selectedTab by remember { mutableIntStateOf(0) } // 0 = All, 1 = Barah, 2 = Teen

    val combined = remember(allStats, selectedTab) {
        val filtered = when (selectedTab) {
            1 -> allStats.filter { it.gameTypeId == GameType.BARAH_TANI.id }
            2 -> allStats.filter { it.gameTypeId == GameType.TEEN_TANI.id }
            else -> allStats
        }
        GameStatsEntity(
            gameTypeId = "combined",
            totalMatches = filtered.sumOf { it.totalMatches },
            wins = filtered.sumOf { it.wins },
            losses = filtered.sumOf { it.losses },
            draws = filtered.sumOf { it.draws },
            currentStreak = filtered.maxOfOrNull { it.currentStreak } ?: 0,
            bestStreak = filtered.maxOfOrNull { it.bestStreak } ?: 0,
            vsBotMatches = filtered.sumOf { it.vsBotMatches },
            vsFriendMatches = filtered.sumOf { it.vsFriendMatches }
        )
    }
    val winPct = if (combined.totalMatches > 0) (combined.wins * 100f / combined.totalMatches) else 0f

    val filteredHistory = remember(recentMatches, selectedTab) {
        when (selectedTab) {
            1 -> recentMatches.filter { it.gameTypeId == GameType.BARAH_TANI.id }
            2 -> recentMatches.filter { it.gameTypeId == GameType.TEEN_TANI.id }
            else -> recentMatches
        }
    }

    AnimatedLavenderBackdrop {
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
                    .widthIn(max = 600.dp)
            ) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    GlossyCircleIconButton(
                        icon = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = "Back",
                        onClick = onBack,
                        testTag = "stats_back_button"
                    )
                    Text(
                        text = labels.stats,
                        style = MaterialTheme.typography.headlineLarge,
                        color = RoyalPurpleDeep
                    )
                    Spacer(modifier = Modifier.size(48.dp))
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Player Profile Banner
                Surface(
                    shape = RoundedCornerShape(28.dp),
                    color = PureWhite,
                    shadowElevation = 10.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(2.dp, GoldenYellow, RoundedCornerShape(28.dp))
                ) {
                    Row(
                        modifier = Modifier
                            .background(Brush.horizontalGradient(listOf(RoyalPurple, NeonPurple, Color(0xFF9F6BFF))))
                            .padding(18.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(60.dp)
                                .clip(CircleShape)
                                .background(GoldenYellow)
                                .border(3.dp, PureWhite, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Person,
                                contentDescription = null,
                                tint = RoyalPurpleDeep,
                                modifier = Modifier.size(34.dp)
                            )
                        }
                        Spacer(modifier = Modifier.width(14.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = playerName.ifBlank { "Player 1" },
                                style = MaterialTheme.typography.headlineMedium,
                                color = PureWhite
                            )
                            Text(
                                text = "Royal Board Strategist",
                                style = MaterialTheme.typography.labelMedium,
                                color = GoldenSoft
                            )
                        }
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Icon(imageVector = Icons.Rounded.LocalFireDepartment, contentDescription = null, tint = GoldenYellow)
                            Text(
                                text = "${combined.bestStreak}",
                                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                                color = PureWhite
                            )
                            Text("Best", style = MaterialTheme.typography.labelSmall, color = Lavender)
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Filter Tabs
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(PureWhite.copy(alpha = 0.8f))
                        .border(1.dp, Lavender, RoundedCornerShape(20.dp))
                        .padding(4.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    listOf("Overall", labels.barahTitle, labels.teenTitle).forEachIndexed { idx, title ->
                        val active = selectedTab == idx
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(16.dp))
                                .background(if (active) RoyalPurple else Color.Transparent)
                                .clickable { selectedTab = idx }
                                .padding(vertical = 10.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = title,
                                style = MaterialTheme.typography.labelLarge,
                                color = if (active) PureWhite else RoyalPurpleMutedText
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Win Rate Ring Card
                Surface(
                    shape = RoundedCornerShape(26.dp),
                    color = PureWhite,
                    shadowElevation = 6.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, Lavender, RoundedCornerShape(26.dp))
                ) {
                    Row(
                        modifier = Modifier.padding(18.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(modifier = Modifier.size(92.dp), contentAlignment = Alignment.Center) {
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                drawArc(
                                    color = Lavender,
                                    startAngle = -90f,
                                    sweepAngle = 360f,
                                    useCenter = false,
                                    style = Stroke(width = 11.dp.toPx(), cap = StrokeCap.Round)
                                )
                                drawArc(
                                    brush = Brush.sweepGradient(listOf(RoyalPurple, PinkAccent, GoldenYellow, RoyalPurple)),
                                    startAngle = -90f,
                                    sweepAngle = (winPct / 100f) * 360f,
                                    useCenter = false,
                                    style = Stroke(width = 11.dp.toPx(), cap = StrokeCap.Round)
                                )
                            }
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(
                                    text = "${winPct.toInt()}%",
                                    style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                                    color = RoyalPurpleDeep
                                )
                                Text("Win Rate", style = MaterialTheme.typography.labelSmall, color = RoyalPurpleMutedText)
                            }
                        }
                        Spacer(modifier = Modifier.width(18.dp))
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            StatPillRow("Wins", "${combined.wins}", EasyGreenSoft, EasyGreenDeep)
                            StatPillRow("Losses", "${combined.losses}", HardPinkSoft, HardPinkDeep)
                            StatPillRow("Draws", "${combined.draws}", SkyBlueSoft, SkyBlueDeep)
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Mode & Total Grid
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    MetricBox(
                        icon = Icons.Rounded.SportsEsports,
                        label = "Total",
                        value = "${combined.totalMatches}",
                        tint = RoyalPurple,
                        bg = LavenderLight,
                        modifier = Modifier.weight(1f)
                    )
                    MetricBox(
                        icon = Icons.Rounded.SmartToy,
                        label = "vs Bot",
                        value = "${combined.vsBotMatches}",
                        tint = SkyBlueDeep,
                        bg = SkyBlueSoft,
                        modifier = Modifier.weight(1f)
                    )
                    MetricBox(
                        icon = Icons.Rounded.Group,
                        label = "vs Friend",
                        value = "${combined.vsFriendMatches}",
                        tint = GoldenAmber,
                        bg = GoldenSoft,
                        modifier = Modifier.weight(1f)
                    )
                }

                Spacer(modifier = Modifier.height(20.dp))

                Text(
                    text = "Recent Matches",
                    style = MaterialTheme.typography.titleLarge,
                    color = RoyalPurpleDeep
                )
                Spacer(modifier = Modifier.height(10.dp))

                if (filteredHistory.isEmpty()) {
                    Surface(
                        shape = RoundedCornerShape(22.dp),
                        color = PureWhite.copy(alpha = 0.85f),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, Lavender, RoundedCornerShape(22.dp))
                    ) {
                        Column(
                            modifier = Modifier.padding(26.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.EmojiEvents,
                                contentDescription = null,
                                tint = LightPurple,
                                modifier = Modifier.size(44.dp)
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "No matches recorded yet",
                                style = MaterialTheme.typography.titleMedium,
                                color = RoyalPurpleDeep
                            )
                            Text(
                                text = "Play a match of Barah Tani or Teen Tani to build your streak!",
                                style = MaterialTheme.typography.bodyMedium,
                                color = RoyalPurpleMutedText
                            )
                        }
                    }
                } else {
                    filteredHistory.take(15).forEach { match ->
                        MatchHistoryCard(match)
                        Spacer(modifier = Modifier.height(8.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun StatPillRow(label: String, value: String, bg: Color, textColor: Color) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(bg)
            .padding(horizontal = 12.dp, vertical = 5.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(text = label, style = MaterialTheme.typography.labelMedium, color = textColor)
        Text(
            text = value,
            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
            color = textColor
        )
    }
}

@Composable
private fun MetricBox(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    value: String,
    tint: Color,
    bg: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(20.dp),
        color = PureWhite,
        shadowElevation = 4.dp,
        modifier = modifier.border(1.dp, Lavender, RoundedCornerShape(20.dp))
    ) {
        Column(
            modifier = Modifier.padding(vertical = 14.dp, horizontal = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .background(bg),
                contentAlignment = Alignment.Center
            ) {
                Icon(imageVector = icon, contentDescription = null, tint = tint, modifier = Modifier.size(20.dp))
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.headlineMedium,
                color = RoyalPurpleDeep
            )
            Text(text = label, style = MaterialTheme.typography.labelSmall, color = RoyalPurpleMutedText)
        }
    }
}

@Composable
private fun MatchHistoryCard(match: MatchHistoryEntity) {
    val gameName = if (match.gameTypeId == GameType.BARAH_TANI.id) "Barah Tani" else "Teen Tani"
    val outcomeColor = when (match.outcomeName) {
        GameOutcome.PLAYER_ONE_WIN.name -> EasyGreenDeep
        GameOutcome.PLAYER_TWO_WIN.name -> HardPinkDeep
        else -> SkyBlueDeep
    }
    val outcomeBg = when (match.outcomeName) {
        GameOutcome.PLAYER_ONE_WIN.name -> EasyGreenSoft
        GameOutcome.PLAYER_TWO_WIN.name -> HardPinkSoft
        else -> SkyBlueSoft
    }
    val outcomeLabel = when (match.outcomeName) {
        GameOutcome.PLAYER_ONE_WIN.name -> "WIN"
        GameOutcome.PLAYER_TWO_WIN.name -> "LOSS"
        else -> "DRAW"
    }

    Surface(
        shape = RoundedCornerShape(18.dp),
        color = PureWhite,
        shadowElevation = 3.dp,
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, Lavender, RoundedCornerShape(18.dp))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "$gameName • ${if (match.gameModeId == "vs_bot") "vs Bot (${match.difficultyId.replaceFirstChar { it.uppercase() }})" else "Local 2P"}",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = RoyalPurpleDarkText
                )
                Text(
                    text = "Winner: ${match.winnerName} • ${match.totalMoves} moves • ${formatDuration(match.durationSeconds)}",
                    style = MaterialTheme.typography.labelSmall,
                    color = RoyalPurpleMutedText
                )
            }
            Surface(shape = RoundedCornerShape(12.dp), color = outcomeBg) {
                Text(
                    text = outcomeLabel,
                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.ExtraBold),
                    color = outcomeColor,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                )
            }
        }
    }
}
