package com.example.tanimasters.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Group
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.SentimentSatisfiedAlt
import androidx.compose.material.icons.rounded.SmartToy
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.Whatshot
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.tanimasters.game.barah.BarahSetupMode
import com.example.tanimasters.game.barah.BarahTaniRules
import com.example.tanimasters.game.common.BotDifficulty
import com.example.tanimasters.game.common.GameMode
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.game.teen.TeenBoardVariant
import com.example.tanimasters.game.teen.TeenTaniRules
import com.example.tanimasters.ui.components.AnimatedLavenderBackdrop
import com.example.tanimasters.ui.components.GlossyCircleIconButton
import com.example.tanimasters.ui.components.ShinyGradientButton
import com.example.tanimasters.ui.i18n.LocalizedLabels
import com.example.tanimasters.ui.theme.EasyGreen
import com.example.tanimasters.ui.theme.EasyGreenDeep
import com.example.tanimasters.ui.theme.EasyGreenSoft
import com.example.tanimasters.ui.theme.GoldenAmber
import com.example.tanimasters.ui.theme.GoldenYellow
import com.example.tanimasters.ui.theme.HardPink
import com.example.tanimasters.ui.theme.HardPinkDeep
import com.example.tanimasters.ui.theme.HardPinkSoft
import com.example.tanimasters.ui.theme.Lavender
import com.example.tanimasters.ui.theme.LavenderLight
import com.example.tanimasters.ui.theme.LightPurple
import com.example.tanimasters.ui.theme.MediumYellow
import com.example.tanimasters.ui.theme.MediumYellowDeep
import com.example.tanimasters.ui.theme.MediumYellowSoft
import com.example.tanimasters.ui.theme.NeonPurple
import com.example.tanimasters.ui.theme.PureWhite
import com.example.tanimasters.ui.theme.RoyalPurple
import com.example.tanimasters.ui.theme.RoyalPurpleDarkText
import com.example.tanimasters.ui.theme.RoyalPurpleDeep
import com.example.tanimasters.ui.theme.RoyalPurpleMutedText
import com.example.tanimasters.ui.theme.SkyBlue
import com.example.tanimasters.viewmodel.ActiveMatchConfig

@Composable
fun GameSetupScreen(
    config: ActiveMatchConfig,
    labels: LocalizedLabels,
    onBack: () -> Unit,
    onOpenTutorial: () -> Unit,
    onModeSelected: (GameMode) -> Unit,
    onDifficultySelected: (BotDifficulty) -> Unit,
    onNamesChanged: (String, String) -> Unit,
    onUpdateBarahRules: ((BarahTaniRules) -> BarahTaniRules) -> Unit,
    onUpdateTeenRules: ((TeenTaniRules) -> TeenTaniRules) -> Unit,
    onStartMatch: () -> Unit
) {
    BackHandler { onBack() }
    val safePadding = WindowInsets.safeDrawing.asPaddingValues()
    val gameTitle = if (config.gameType == GameType.BARAH_TANI) labels.barahTitle else labels.teenTitle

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
                        testTag = "setup_back_button"
                    )
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = gameTitle,
                            style = MaterialTheme.typography.headlineLarge,
                            color = RoyalPurpleDeep
                        )
                        Text(
                            text = "Match Setup",
                            style = MaterialTheme.typography.labelMedium,
                            color = RoyalPurpleMutedText
                        )
                    }
                    GlossyCircleIconButton(
                        icon = Icons.AutoMirrored.Rounded.HelpOutline,
                        contentDescription = labels.howToPlay,
                        onClick = onOpenTutorial,
                        testTag = "setup_help_button"
                    )
                }

                Spacer(modifier = Modifier.height(20.dp))

                // Mode selection cards
                Text(
                    text = "Game Mode",
                    style = MaterialTheme.typography.titleLarge,
                    color = RoyalPurpleDeep
                )
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    ModeSelectionCard(
                        title = labels.vsBot,
                        subtitle = "Smart AI Opponent",
                        icon = Icons.Rounded.SmartToy,
                        selected = config.gameMode == GameMode.VS_BOT,
                        onClick = { onModeSelected(GameMode.VS_BOT) },
                        modifier = Modifier.weight(1f),
                        testTag = "mode_vs_bot_card"
                    )
                    ModeSelectionCard(
                        title = labels.localPvp,
                        subtitle = "Same Device Play",
                        icon = Icons.Rounded.Group,
                        selected = config.gameMode == GameMode.LOCAL_PVP,
                        onClick = { onModeSelected(GameMode.LOCAL_PVP) },
                        modifier = Modifier.weight(1f),
                        testTag = "mode_local_pvp_card"
                    )
                }

                Spacer(modifier = Modifier.height(18.dp))

                // Player Names
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    color = PureWhite,
                    shadowElevation = 6.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, Lavender, RoundedCornerShape(24.dp))
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            text = if (config.gameMode == GameMode.LOCAL_PVP) "Local Player Names" else "Your Profile Name",
                            style = MaterialTheme.typography.titleMedium,
                            color = RoyalPurpleDeep
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        OutlinedTextField(
                            value = config.p1Name,
                            onValueChange = { onNamesChanged(it, config.p2Name) },
                            label = { Text("Player 1 (Purple Pieces)") },
                            singleLine = true,
                            shape = RoundedCornerShape(16.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = RoyalPurple,
                                unfocusedBorderColor = LightPurple,
                                focusedTextColor = RoyalPurpleDarkText,
                                unfocusedTextColor = RoyalPurpleDarkText
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("p1_name_input")
                        )
                        AnimatedVisibility(visible = config.gameMode == GameMode.LOCAL_PVP) {
                            Column {
                                Spacer(modifier = Modifier.height(10.dp))
                                OutlinedTextField(
                                    value = config.p2Name,
                                    onValueChange = { onNamesChanged(config.p1Name, it) },
                                    label = { Text("Player 2 (Golden Pieces)") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(16.dp),
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = GoldenAmber,
                                        unfocusedBorderColor = LightPurple,
                                        focusedTextColor = RoyalPurpleDarkText,
                                        unfocusedTextColor = RoyalPurpleDarkText
                                    ),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("p2_name_input")
                                )
                            }
                        }
                    }
                }

                // Difficulty Cards (Bot Mode)
                AnimatedVisibility(visible = config.gameMode == GameMode.VS_BOT) {
                    Column {
                        Spacer(modifier = Modifier.height(20.dp))
                        Text(
                            text = "Select AI Difficulty",
                            style = MaterialTheme.typography.titleLarge,
                            color = RoyalPurpleDeep
                        )
                        Spacer(modifier = Modifier.height(10.dp))

                        DifficultyCard(
                            title = "EASY",
                            subtitle = "Beginner Friendly",
                            description = "Makes simple legal moves and occasionally misses blocks. Great for learning!",
                            icon = Icons.Rounded.SentimentSatisfiedAlt,
                            primaryColor = EasyGreen,
                            deepColor = EasyGreenDeep,
                            softBg = EasyGreenSoft,
                            selected = config.difficulty == BotDifficulty.EASY,
                            onClick = { onDifficultySelected(BotDifficulty.EASY) },
                            testTag = "difficulty_easy_card"
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        DifficultyCard(
                            title = "MEDIUM",
                            subtitle = "Balanced Challenger",
                            description = "Uses strategic lookahead to block threats and build winning formations.",
                            icon = Icons.Rounded.Psychology,
                            primaryColor = MediumYellow,
                            deepColor = MediumYellowDeep,
                            softBg = MediumYellowSoft,
                            selected = config.difficulty == BotDifficulty.MEDIUM,
                            onClick = { onDifficultySelected(BotDifficulty.MEDIUM) },
                            testTag = "difficulty_medium_card"
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        DifficultyCard(
                            title = "HARD",
                            subtitle = "Expert Grandmaster",
                            description = "Deep alpha-beta analysis that plans ahead, protects key points, and punishes mistakes.",
                            icon = Icons.Rounded.Whatshot,
                            primaryColor = HardPink,
                            deepColor = HardPinkDeep,
                            softBg = HardPinkSoft,
                            selected = config.difficulty == BotDifficulty.HARD,
                            onClick = { onDifficultySelected(BotDifficulty.HARD) },
                            testTag = "difficulty_hard_card"
                        )
                    }
                }

                Spacer(modifier = Modifier.height(20.dp))

                // Configurable Regional Rule Variants
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    color = PureWhite,
                    shadowElevation = 6.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, Lavender, RoundedCornerShape(24.dp))
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(imageVector = Icons.Rounded.Tune, contentDescription = null, tint = RoyalPurple)
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Regional Rule Variant",
                                style = MaterialTheme.typography.titleMedium,
                                color = RoyalPurpleDeep
                            )
                        }
                        Spacer(modifier = Modifier.height(12.dp))

                        if (config.gameType == GameType.BARAH_TANI) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                BarahSetupMode.entries.forEach { mode ->
                                    VariantChip(
                                        title = mode.label,
                                        subtitle = mode.description,
                                        selected = config.barahRules.setupMode == mode,
                                        onClick = { onUpdateBarahRules { it.copy(setupMode = mode) } },
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.height(12.dp))
                            RuleToggleRow(
                                label = "Multi-Jump Capture Chain",
                                description = "Keep jumping if another capture is open",
                                checked = config.barahRules.multiJumpEnabled,
                                onToggle = { v -> onUpdateBarahRules { it.copy(multiJumpEnabled = v) } }
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            RuleToggleRow(
                                label = "Mandatory Capture Rule",
                                description = "Must jump when an opponent piece can be taken",
                                checked = config.barahRules.forcedCapture,
                                onToggle = { v -> onUpdateBarahRules { it.copy(forcedCapture = v) } }
                            )
                        } else {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                TeenBoardVariant.entries.forEach { variant ->
                                    VariantChip(
                                        title = variant.label,
                                        subtitle = variant.description,
                                        selected = config.teenRules.boardVariant == variant,
                                        onClick = { onUpdateTeenRules { it.copy(boardVariant = variant) } },
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.height(12.dp))
                            RuleToggleRow(
                                label = "Restrict Center on Move 1",
                                description = "Classic fair-play opening rule",
                                checked = config.teenRules.centerRestrictedFirstTurn,
                                onToggle = { v -> onUpdateTeenRules { it.copy(centerRestrictedFirstTurn = v) } }
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            RuleToggleRow(
                                label = "Allow Win During Placement",
                                description = "End immediately on 3-in-a-row while placing",
                                checked = config.teenRules.allowWinDuringPlacement,
                                onToggle = { v -> onUpdateTeenRules { it.copy(allowWinDuringPlacement = v) } }
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(24.dp))

                ShinyGradientButton(
                    text = labels.startMatch,
                    icon = Icons.Rounded.PlayArrow,
                    onClick = onStartMatch,
                    height = 58.dp,
                    modifier = Modifier.fillMaxWidth(),
                    testTag = "start_match_button"
                )
            }
        }
    }
}

@Composable
private fun ModeSelectionCard(
    title: String,
    subtitle: String,
    icon: ImageVector,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    testTag: String
) {
    val shape = RoundedCornerShape(24.dp)
    Surface(
        shape = shape,
        shadowElevation = if (selected) 10.dp else 4.dp,
        color = if (selected) PureWhite else PureWhite.copy(alpha = 0.8f),
        modifier = modifier
            .border(
                width = if (selected) 2.5.dp else 1.dp,
                color = if (selected) GoldenYellow else Lavender,
                shape = shape
            )
            .clip(shape)
            .clickable(onClick = onClick)
            .testTag(testTag)
    ) {
        Column(
            modifier = Modifier
                .background(
                    if (selected) Brush.verticalGradient(listOf(Color(0xFFF3ECFF), PureWhite))
                    else Brush.verticalGradient(listOf(PureWhite, PureWhite))
                )
                .padding(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(
                        if (selected) Brush.linearGradient(listOf(NeonPurple, RoyalPurpleDeep))
                        else Brush.linearGradient(listOf(Lavender, LavenderLight))
                    ),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = if (selected) GoldenYellow else RoyalPurple,
                    modifier = Modifier.size(26.dp)
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                color = RoyalPurpleDeep
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.labelSmall,
                color = RoyalPurpleMutedText
            )
        }
    }
}

@Composable
private fun DifficultyCard(
    title: String,
    subtitle: String,
    description: String,
    icon: ImageVector,
    primaryColor: Color,
    deepColor: Color,
    softBg: Color,
    selected: Boolean,
    onClick: () -> Unit,
    testTag: String
) {
    val shape = RoundedCornerShape(24.dp)
    Surface(
        shape = shape,
        shadowElevation = if (selected) 10.dp else 3.dp,
        color = PureWhite,
        modifier = Modifier
            .fillMaxWidth()
            .border(
                width = if (selected) 3.dp else 1.5.dp,
                color = if (selected) deepColor else primaryColor.copy(alpha = 0.5f),
                shape = shape
            )
            .clip(shape)
            .clickable(onClick = onClick)
            .testTag(testTag)
    ) {
        Row(
            modifier = Modifier
                .background(Brush.horizontalGradient(listOf(softBg, PureWhite)))
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(52.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .background(Brush.linearGradient(listOf(primaryColor, deepColor))),
                contentAlignment = Alignment.Center
            ) {
                Icon(imageVector = icon, contentDescription = null, tint = PureWhite, modifier = Modifier.size(30.dp))
            }
            Spacer(modifier = Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                        color = deepColor
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Surface(shape = RoundedCornerShape(10.dp), color = primaryColor.copy(alpha = 0.22f)) {
                        Text(
                            text = subtitle,
                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                            color = deepColor,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                        )
                    }
                }
                Spacer(modifier = Modifier.height(3.dp))
                Text(
                    text = description,
                    style = MaterialTheme.typography.bodyMedium,
                    color = RoyalPurpleDarkText.copy(alpha = 0.8f)
                )
            }
            if (selected) {
                Spacer(modifier = Modifier.width(6.dp))
                Icon(
                    imageVector = Icons.Rounded.CheckCircle,
                    contentDescription = "Selected",
                    tint = deepColor,
                    modifier = Modifier.size(26.dp)
                )
            }
        }
    }
}

@Composable
private fun VariantChip(
    title: String,
    subtitle: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val shape = RoundedCornerShape(18.dp)
    Surface(
        shape = shape,
        color = if (selected) Lavender else LavenderLight.copy(alpha = 0.55f),
        modifier = modifier
            .border(if (selected) 2.dp else 1.dp, if (selected) RoyalPurple else Lavender, shape)
            .clip(shape)
            .clickable(onClick = onClick)
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = if (selected) Icons.Rounded.CheckCircle else Icons.Rounded.Bolt,
                    contentDescription = null,
                    tint = if (selected) RoyalPurple else RoyalPurpleMutedText,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = title,
                    style = MaterialTheme.typography.labelLarge,
                    color = RoyalPurpleDeep
                )
            }
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = subtitle,
                style = MaterialTheme.typography.labelSmall,
                color = RoyalPurpleMutedText
            )
        }
    }
}

@Composable
private fun RuleToggleRow(
    label: String,
    description: String,
    checked: Boolean,
    onToggle: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(LavenderLight.copy(alpha = 0.5f))
            .padding(horizontal = 12.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
            Text(text = label, style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Bold), color = RoyalPurpleDarkText)
            Text(text = description, style = MaterialTheme.typography.labelSmall, color = RoyalPurpleMutedText)
        }
        Switch(
            checked = checked,
            onCheckedChange = onToggle,
            colors = SwitchDefaults.colors(
                checkedTrackColor = RoyalPurple,
                checkedThumbColor = GoldenYellow
            )
        )
    }
}
