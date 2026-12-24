package com.example.tanimasters.ui.screens

import androidx.activity.compose.BackHandler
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.rounded.DeleteForever
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.MusicNote
import androidx.compose.material.icons.rounded.PrivacyTip
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.Vibration
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.tanimasters.data.GameSettingsEntity
import com.example.tanimasters.game.common.AppLanguage
import com.example.tanimasters.game.common.BotDifficulty
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.ui.components.AnimatedLavenderBackdrop
import com.example.tanimasters.ui.components.GlossyCircleIconButton
import com.example.tanimasters.ui.i18n.LocalizedLabels
import com.example.tanimasters.ui.theme.GoldenYellow
import com.example.tanimasters.ui.theme.HardPinkDeep
import com.example.tanimasters.ui.theme.HardPinkSoft
import com.example.tanimasters.ui.theme.Lavender
import com.example.tanimasters.ui.theme.LavenderLight
import com.example.tanimasters.ui.theme.LightPurple
import com.example.tanimasters.ui.theme.PureWhite
import com.example.tanimasters.ui.theme.RoyalPurple
import com.example.tanimasters.ui.theme.RoyalPurpleDarkText
import com.example.tanimasters.ui.theme.RoyalPurpleDeep
import com.example.tanimasters.ui.theme.RoyalPurpleMutedText

@Composable
fun SettingsScreen(
    settings: GameSettingsEntity,
    labels: LocalizedLabels,
    onUpdateSettings: ((GameSettingsEntity) -> GameSettingsEntity) -> Unit,
    onOpenTutorial: (GameType) -> Unit,
    onResetProgress: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler { onBack() }
    val safePadding = WindowInsets.safeDrawing.asPaddingValues()

    var showRulesDialog by remember { mutableStateOf(false) }
    var showPrivacyDialog by remember { mutableStateOf(false) }
    var showResetDialog by remember { mutableStateOf(false) }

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
                        testTag = "settings_back_button"
                    )
                    Text(
                        text = labels.settings,
                        style = MaterialTheme.typography.headlineLarge,
                        color = RoyalPurpleDeep
                    )
                    Spacer(modifier = Modifier.size(48.dp))
                }

                Spacer(modifier = Modifier.height(18.dp))

                // Audio & Haptics Section
                SettingsCardContainer(title = "Audio & Vibration") {
                    SettingSwitchRow(
                        icon = Icons.Rounded.MusicNote,
                        label = "Background Music",
                        checked = settings.musicEnabled,
                        onCheckedChange = { on -> onUpdateSettings { it.copy(musicEnabled = on) } }
                    )
                    if (settings.musicEnabled) {
                        Slider(
                            value = settings.musicVolume,
                            onValueChange = { v -> onUpdateSettings { it.copy(musicVolume = v) } },
                            colors = SliderDefaults.colors(thumbColor = GoldenYellow, activeTrackColor = RoyalPurple),
                            modifier = Modifier.padding(horizontal = 8.dp)
                        )
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    SettingSwitchRow(
                        icon = Icons.Rounded.VolumeUp,
                        label = "Sound Effects",
                        checked = settings.soundEnabled,
                        onCheckedChange = { on -> onUpdateSettings { it.copy(soundEnabled = on) } }
                    )
                    if (settings.soundEnabled) {
                        Slider(
                            value = settings.soundVolume,
                            onValueChange = { v -> onUpdateSettings { it.copy(soundVolume = v) } },
                            colors = SliderDefaults.colors(thumbColor = GoldenYellow, activeTrackColor = RoyalPurple),
                            modifier = Modifier.padding(horizontal = 8.dp)
                        )
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    SettingSwitchRow(
                        icon = Icons.Rounded.Vibration,
                        label = "Vibration Feedback",
                        checked = settings.vibrationEnabled,
                        onCheckedChange = { on -> onUpdateSettings { it.copy(vibrationEnabled = on) } }
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Default Difficulty
                SettingsCardContainer(title = "Default Bot Difficulty") {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        BotDifficulty.entries.forEach { diff ->
                            val selected = settings.defaultDifficulty == diff.id
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(if (selected) RoyalPurple else LavenderLight)
                                    .border(1.5.dp, if (selected) GoldenYellow else Lavender, RoundedCornerShape(14.dp))
                                    .clickable { onUpdateSettings { it.copy(defaultDifficulty = diff.id) } }
                                    .padding(vertical = 10.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = diff.label,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = if (selected) PureWhite else RoyalPurpleDarkText
                                )
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Language Settings
                SettingsCardContainer(title = "Language", icon = Icons.Rounded.Language) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AppLanguage.entries.forEach { lang ->
                            val selected = settings.languageCode == lang.code
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(if (selected) RoyalPurple else LavenderLight)
                                    .border(1.5.dp, if (selected) GoldenYellow else Lavender, RoundedCornerShape(14.dp))
                                    .clickable { onUpdateSettings { it.copy(languageCode = lang.code) } }
                                    .padding(vertical = 10.dp, horizontal = 4.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(
                                        text = lang.nativeName,
                                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                        color = if (selected) PureWhite else RoyalPurpleDeep
                                    )
                                }
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Guides & Privacy
                SettingsCardContainer(title = "Guides & Info") {
                    SettingActionRow(
                        icon = Icons.AutoMirrored.Rounded.HelpOutline,
                        label = "How to Play: Barah Tani",
                        onClick = { onOpenTutorial(GameType.BARAH_TANI) }
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    SettingActionRow(
                        icon = Icons.AutoMirrored.Rounded.HelpOutline,
                        label = "How to Play: Teen Tani",
                        onClick = { onOpenTutorial(GameType.TEEN_TANI) }
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    SettingActionRow(
                        icon = Icons.Rounded.MenuBook,
                        label = "Traditional Game Rules Summary",
                        onClick = { showRulesDialog = true }
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    SettingActionRow(
                        icon = Icons.Rounded.PrivacyTip,
                        label = "Privacy Policy",
                        onClick = { showPrivacyDialog = true }
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Reset Progress
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = HardPinkSoft,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, HardPinkDeep.copy(alpha = 0.35f), RoundedCornerShape(22.dp))
                        .clip(RoundedCornerShape(22.dp))
                        .clickable { showResetDialog = true }
                        .testTag("reset_progress_button")
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Icon(imageVector = Icons.Rounded.DeleteForever, contentDescription = null, tint = HardPinkDeep)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Reset Game Progress & Statistics",
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                            color = HardPinkDeep
                        )
                    }
                }
            }
        }
    }

    if (showRulesDialog) {
        AlertDialog(
            onDismissRequest = { showRulesDialog = false },
            containerColor = PureWhite,
            title = { Text("Traditional Rules Summary", color = RoyalPurpleDeep, fontWeight = FontWeight.Bold) },
            text = {
                Text(
                    "BARAH TANI (12 Tani): Played on a 5×5 crisscross board with 12 pieces each and an empty center (or optional Place-Then-Play mode). Slide along connected lines or jump over an adjacent opponent piece into an empty point beyond it to capture. Win by capturing all enemy pieces or blocking every legal move.\n\n" +
                        "TEEN TANI (3 Tani): Played on a 3×3 connected board with 3 pieces each. Place all 3 pieces, then slide along connected lines. First to align 3 pieces in a straight row, column, or diagonal (if enabled) wins!",
                    color = RoyalPurpleDarkText
                )
            },
            confirmButton = {
                TextButton(onClick = { showRulesDialog = false }) { Text("Got It", color = RoyalPurple) }
            }
        )
    }

    if (showPrivacyDialog) {
        AlertDialog(
            onDismissRequest = { showPrivacyDialog = false },
            containerColor = PureWhite,
            title = { Text("Privacy Policy", color = RoyalPurpleDeep, fontWeight = FontWeight.Bold) },
            text = {
                Text(
                    "Game Master works 100% offline. Your player names, match statistics, win streaks, saved games, and audio preferences are stored strictly on your device. No personal data is collected, tracked, or shared with external servers.",
                    color = RoyalPurpleDarkText
                )
            },
            confirmButton = {
                TextButton(onClick = { showPrivacyDialog = false }) { Text("Close", color = RoyalPurple) }
            }
        )
    }

    if (showResetDialog) {
        AlertDialog(
            onDismissRequest = { showResetDialog = false },
            containerColor = PureWhite,
            title = { Text("Reset All Progress?", color = HardPinkDeep, fontWeight = FontWeight.Bold) },
            text = {
                Text(
                    "This clears all wins, losses, draws, winning streaks, match history, and saved unfinished games. This cannot be undone.",
                    color = RoyalPurpleDarkText
                )
            },
            dismissButton = {
                TextButton(onClick = { showResetDialog = false }) { Text("Cancel", color = RoyalPurpleMutedText) }
            },
            confirmButton = {
                TextButton(onClick = {
                    onResetProgress()
                    showResetDialog = false
                }) { Text("Reset", color = HardPinkDeep, fontWeight = FontWeight.Bold) }
            }
        )
    }
}

@Composable
private fun SettingsCardContainer(
    title: String,
    icon: ImageVector? = null,
    content: @Composable () -> Unit
) {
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
                if (icon != null) {
                    Icon(imageVector = icon, contentDescription = null, tint = RoyalPurple, modifier = Modifier.size(20.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                }
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                    color = RoyalPurpleDeep
                )
            }
            Spacer(modifier = Modifier.height(10.dp))
            content()
        }
    }
}

@Composable
private fun SettingSwitchRow(
    icon: ImageVector,
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(LavenderLight.copy(alpha = 0.6f))
            .padding(horizontal = 12.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(imageVector = icon, contentDescription = null, tint = RoyalPurple)
            Spacer(modifier = Modifier.width(10.dp))
            Text(text = label, style = MaterialTheme.typography.bodyLarge, color = RoyalPurpleDarkText)
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(checkedTrackColor = RoyalPurple, checkedThumbColor = GoldenYellow)
        )
    }
}

@Composable
private fun SettingActionRow(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(LavenderLight.copy(alpha = 0.6f))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(imageVector = icon, contentDescription = null, tint = RoyalPurple)
        Spacer(modifier = Modifier.width(10.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
            color = RoyalPurpleDarkText,
            modifier = Modifier.weight(1f)
        )
        Text("View", style = MaterialTheme.typography.labelMedium, color = RoyalPurple)
    }
}
