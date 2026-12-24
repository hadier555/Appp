package com.example.tanimasters.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.tanimasters.game.common.AppLanguage
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.ui.i18n.localizedLabels
import com.example.tanimasters.ui.screens.BarahTaniScreen
import com.example.tanimasters.ui.screens.GameSetupScreen
import com.example.tanimasters.ui.screens.HomeScreen
import com.example.tanimasters.ui.screens.SettingsScreen
import com.example.tanimasters.ui.screens.StatsScreen
import com.example.tanimasters.ui.screens.TeenTaniScreen
import com.example.tanimasters.ui.screens.TutorialScreen
import com.example.tanimasters.viewmodel.AppScreen
import com.example.tanimasters.viewmodel.GameMasterViewModel

@Composable
fun GameMasterApp(viewModel: GameMasterViewModel) {
    val screenStack by viewModel.screenStack.collectAsStateWithLifecycle()
    val currentScreen = screenStack.lastOrNull() ?: AppScreen.Home

    val settings by viewModel.settings.collectAsStateWithLifecycle()
    val allStats by viewModel.allStats.collectAsStateWithLifecycle()
    val recentMatches by viewModel.recentMatches.collectAsStateWithLifecycle()
    val savedMatches by viewModel.savedMatches.collectAsStateWithLifecycle()
    val setupConfig by viewModel.setupConfig.collectAsStateWithLifecycle()

    val barahState by viewModel.barahState.collectAsStateWithLifecycle()
    val barahSelected by viewModel.barahSelectedIndex.collectAsStateWithLifecycle()
    val barahBurst by viewModel.barahCaptureBurst.collectAsStateWithLifecycle()

    val teenState by viewModel.teenState.collectAsStateWithLifecycle()
    val teenSelected by viewModel.teenSelectedIndex.collectAsStateWithLifecycle()

    val isBotThinking by viewModel.isBotThinking.collectAsStateWithLifecycle()
    val isPaused by viewModel.isPaused.collectAsStateWithLifecycle()
    val elapsedSeconds by viewModel.elapsedSeconds.collectAsStateWithLifecycle()
    val matchResult by viewModel.matchResult.collectAsStateWithLifecycle()

    val language = AppLanguage.entries.firstOrNull { it.code == settings.languageCode } ?: AppLanguage.EN
    val labels = localizedLabels(language)

    AnimatedContent(
        targetState = currentScreen,
        transitionSpec = {
            (fadeIn(tween(240)) + slideInHorizontally(tween(260)) { it / 10 }) togetherWith
                (fadeOut(tween(180)) + slideOutHorizontally(tween(220)) { -it / 10 })
        },
        label = "screen_nav"
    ) { screen ->
        when (screen) {
            AppScreen.Home -> HomeScreen(
                labels = labels,
                allStats = allStats,
                savedMatches = savedMatches,
                soundEnabled = settings.soundEnabled,
                onSelectGame = { viewModel.openGameSetup(it) },
                onResumeMatch = { viewModel.resumeSavedMatch(it) },
                onOpenTutorial = { viewModel.navigateTo(AppScreen.Tutorial(it)) },
                onOpenStats = { viewModel.navigateTo(AppScreen.Stats) },
                onOpenSettings = { viewModel.navigateTo(AppScreen.Settings) },
                onToggleSound = { viewModel.toggleSoundQuick() }
            )

            is AppScreen.Setup -> GameSetupScreen(
                config = setupConfig,
                labels = labels,
                onBack = { viewModel.navigateBack() },
                onOpenTutorial = { viewModel.navigateTo(AppScreen.Tutorial(screen.gameType)) },
                onModeSelected = { viewModel.updateGameMode(it) },
                onDifficultySelected = { viewModel.updateDifficulty(it) },
                onNamesChanged = { p1, p2 -> viewModel.updatePlayerNames(p1, p2) },
                onUpdateBarahRules = { viewModel.updateBarahRules(it) },
                onUpdateTeenRules = { viewModel.updateTeenRules(it) },
                onStartMatch = { viewModel.startConfiguredMatch() }
            )

            AppScreen.BarahGame -> BarahTaniScreen(
                state = barahState,
                selectedIndex = barahSelected,
                captureBurst = barahBurst,
                config = setupConfig,
                labels = labels,
                isBotThinking = isBotThinking,
                isPaused = isPaused,
                elapsedSeconds = elapsedSeconds,
                soundEnabled = settings.soundEnabled,
                musicEnabled = settings.musicEnabled,
                matchResult = matchResult,
                onNodeTapped = { viewModel.onBarahNodeTapped(it) },
                onEndChain = { viewModel.onBarahEndChain() },
                onTogglePause = { viewModel.togglePause() },
                onToggleSound = { viewModel.toggleSoundQuick() },
                onToggleMusic = { viewModel.updateSettings { it.copy(musicEnabled = !it.musicEnabled) } },
                onRestart = { viewModel.restartCurrentMatch() },
                onOpenTutorial = { viewModel.navigateTo(AppScreen.Tutorial(GameType.BARAH_TANI)) },
                onChangeGame = {
                    viewModel.goHome()
                    viewModel.openGameSetup(GameType.TEEN_TANI)
                },
                onHome = { viewModel.goHome() }
            )

            AppScreen.TeenGame -> TeenTaniScreen(
                state = teenState,
                selectedIndex = teenSelected,
                config = setupConfig,
                labels = labels,
                isBotThinking = isBotThinking,
                isPaused = isPaused,
                elapsedSeconds = elapsedSeconds,
                soundEnabled = settings.soundEnabled,
                musicEnabled = settings.musicEnabled,
                matchResult = matchResult,
                onNodeTapped = { viewModel.onTeenNodeTapped(it) },
                onTogglePause = { viewModel.togglePause() },
                onToggleSound = { viewModel.toggleSoundQuick() },
                onToggleMusic = { viewModel.updateSettings { it.copy(musicEnabled = !it.musicEnabled) } },
                onRestart = { viewModel.restartCurrentMatch() },
                onOpenTutorial = { viewModel.navigateTo(AppScreen.Tutorial(GameType.TEEN_TANI)) },
                onChangeGame = {
                    viewModel.goHome()
                    viewModel.openGameSetup(GameType.BARAH_TANI)
                },
                onHome = { viewModel.goHome() }
            )

            AppScreen.Stats -> StatsScreen(
                playerName = settings.player1Name,
                allStats = allStats,
                recentMatches = recentMatches,
                labels = labels,
                onBack = { viewModel.navigateBack() }
            )

            AppScreen.Settings -> SettingsScreen(
                settings = settings,
                labels = labels,
                onUpdateSettings = { viewModel.updateSettings(it) },
                onOpenTutorial = { viewModel.navigateTo(AppScreen.Tutorial(it)) },
                onResetProgress = { viewModel.resetAllProgress() },
                onBack = { viewModel.navigateBack() }
            )

            is AppScreen.Tutorial -> TutorialScreen(
                gameType = screen.gameType,
                onPlayNow = { viewModel.openGameSetup(screen.gameType) },
                onBack = { viewModel.navigateBack() }
            )
        }
    }
}
