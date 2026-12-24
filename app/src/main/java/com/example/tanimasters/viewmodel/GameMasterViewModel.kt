package com.example.tanimasters.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.tanimasters.audio.SoundEffect
import com.example.tanimasters.audio.SoundEngine
import com.example.tanimasters.data.GameDatabase
import com.example.tanimasters.data.GameRepository
import com.example.tanimasters.data.GameSettingsEntity
import com.example.tanimasters.data.GameStatsEntity
import com.example.tanimasters.data.MatchHistoryEntity
import com.example.tanimasters.data.SavedMatchEntity
import com.example.tanimasters.game.barah.BarahGameState
import com.example.tanimasters.game.barah.BarahMove
import com.example.tanimasters.game.barah.BarahPhase
import com.example.tanimasters.game.barah.BarahTaniAi
import com.example.tanimasters.game.barah.BarahTaniEngine
import com.example.tanimasters.game.barah.BarahTaniRules
import com.example.tanimasters.game.common.AppLanguage
import com.example.tanimasters.game.common.BotDifficulty
import com.example.tanimasters.game.common.GameMode
import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.game.common.MatchResultSummary
import com.example.tanimasters.game.common.Player
import com.example.tanimasters.game.teen.TeenGameState
import com.example.tanimasters.game.teen.TeenMove
import com.example.tanimasters.game.teen.TeenPhase
import com.example.tanimasters.game.teen.TeenTaniAi
import com.example.tanimasters.game.teen.TeenTaniEngine
import com.example.tanimasters.game.teen.TeenTaniRules
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

sealed interface AppScreen {
    data object Home : AppScreen
    data class Setup(val gameType: GameType) : AppScreen
    data object BarahGame : AppScreen
    data object TeenGame : AppScreen
    data object Stats : AppScreen
    data object Settings : AppScreen
    data class Tutorial(val gameType: GameType) : AppScreen
}

data class ActiveMatchConfig(
    val gameType: GameType = GameType.BARAH_TANI,
    val gameMode: GameMode = GameMode.VS_BOT,
    val difficulty: BotDifficulty = BotDifficulty.MEDIUM,
    val p1Name: String = "Player 1",
    val p2Name: String = "Smart Bot",
    val barahRules: BarahTaniRules = BarahTaniRules(),
    val teenRules: TeenTaniRules = TeenTaniRules()
)

data class CaptureBurst(
    val id: Long,
    val nodeIndex: Int,
    val isPlayerOneCaptured: Boolean
)

class GameMasterViewModel(application: Application) : AndroidViewModel(application) {

    private val database = GameDatabase.getInstance(application)
    private val repository = GameRepository(database.gameDao())
    val soundEngine = SoundEngine(application)

    val settings: StateFlow<GameSettingsEntity> = repository.settingsFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = GameSettingsEntity()
    )

    val allStats: StateFlow<List<GameStatsEntity>> = repository.allStatsFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = emptyList()
    )

    val recentMatches: StateFlow<List<MatchHistoryEntity>> = repository.recentMatchesFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = emptyList()
    )

    val savedMatches: StateFlow<List<SavedMatchEntity>> = repository.savedMatchesFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = emptyList()
    )

    private val _screenStack = MutableStateFlow<List<AppScreen>>(listOf(AppScreen.Home))
    val screenStack: StateFlow<List<AppScreen>> = _screenStack.asStateFlow()

    val currentScreen: AppScreen
        get() = _screenStack.value.lastOrNull() ?: AppScreen.Home

    private val _setupConfig = MutableStateFlow(ActiveMatchConfig())
    val setupConfig: StateFlow<ActiveMatchConfig> = _setupConfig.asStateFlow()

    // Barah Tani state
    private val _barahState = MutableStateFlow(BarahTaniEngine.initialState())
    val barahState: StateFlow<BarahGameState> = _barahState.asStateFlow()

    private val _barahSelectedIndex = MutableStateFlow<Int?>(null)
    val barahSelectedIndex: StateFlow<Int?> = _barahSelectedIndex.asStateFlow()

    private val _barahCaptureBurst = MutableStateFlow<CaptureBurst?>(null)
    val barahCaptureBurst: StateFlow<CaptureBurst?> = _barahCaptureBurst.asStateFlow()

    // Teen Tani state
    private val _teenState = MutableStateFlow(TeenTaniEngine.initialState())
    val teenState: StateFlow<TeenGameState> = _teenState.asStateFlow()

    private val _teenSelectedIndex = MutableStateFlow<Int?>(null)
    val teenSelectedIndex: StateFlow<Int?> = _teenSelectedIndex.asStateFlow()

    // Match metadata
    private val _isBotThinking = MutableStateFlow(false)
    val isBotThinking: StateFlow<Boolean> = _isBotThinking.asStateFlow()

    private val _isPaused = MutableStateFlow(false)
    val isPaused: StateFlow<Boolean> = _isPaused.asStateFlow()

    private val _elapsedSeconds = MutableStateFlow(0L)
    val elapsedSeconds: StateFlow<Long> = _elapsedSeconds.asStateFlow()

    private val _matchResult = MutableStateFlow<MatchResultSummary?>(null)
    val matchResult: StateFlow<MatchResultSummary?> = _matchResult.asStateFlow()

    private var timerJob: Job? = null
    private var botJob: Job? = null
    private var burstCounter: Long = 0L

    init {
        viewModelScope.launch {
            settings.collect { s ->
                soundEngine.updateSettings(
                    soundEnabled = s.soundEnabled,
                    musicEnabled = s.musicEnabled,
                    vibrationEnabled = s.vibrationEnabled,
                    soundVolume = s.soundVolume,
                    musicVolume = s.musicVolume
                )
            }
        }
    }

    override fun onCleared() {
        timerJob?.cancel()
        botJob?.cancel()
        soundEngine.release()
        super.onCleared()
    }

    fun onAppResume() {
        soundEngine.onResume()
    }

    fun onAppPause() {
        soundEngine.onPause()
    }

    fun currentLanguage(): AppLanguage {
        return AppLanguage.entries.firstOrNull { it.code == settings.value.languageCode } ?: AppLanguage.EN
    }

    // --- Navigation ---

    fun navigateTo(screen: AppScreen) {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        _screenStack.value = _screenStack.value + screen
    }

    fun openGameSetup(gameType: GameType) {
        soundEngine.play(SoundEffect.GAME_SELECT)
        val s = settings.value
        val defaultDiff = BotDifficulty.entries.firstOrNull { it.id == s.defaultDifficulty } ?: BotDifficulty.MEDIUM
        _setupConfig.value = _setupConfig.value.copy(
            gameType = gameType,
            difficulty = defaultDiff,
            p1Name = s.player1Name.ifBlank { "Player 1" },
            p2Name = if (_setupConfig.value.gameMode == GameMode.VS_BOT) {
                "Bot (${defaultDiff.label})"
            } else {
                s.player2Name.ifBlank { "Player 2" }
            }
        )
        _screenStack.value = _screenStack.value + AppScreen.Setup(gameType)
    }

    fun openInitialGame(gameType: GameType) {
        val s = settings.value
        val defaultDiff = BotDifficulty.entries.firstOrNull { it.id == s.defaultDifficulty } ?: BotDifficulty.MEDIUM
        _setupConfig.value = _setupConfig.value.copy(
            gameType = gameType,
            difficulty = defaultDiff,
            p1Name = s.player1Name.ifBlank { "Player 1" },
            p2Name = if (_setupConfig.value.gameMode == GameMode.VS_BOT) {
                "Bot (${defaultDiff.label})"
            } else {
                s.player2Name.ifBlank { "Player 2" }
            }
        )
        _screenStack.value = listOf(AppScreen.Home, AppScreen.Setup(gameType))
    }

    fun navigateBack() {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        val current = _screenStack.value
        if (current.size <= 1) return
        val popped = current.last()
        if (popped is AppScreen.BarahGame || popped is AppScreen.TeenGame) {
            stopLoops()
            _isPaused.value = false
            _matchResult.value = null
        }
        _screenStack.value = current.dropLast(1)
    }

    fun goHome() {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        stopLoops()
        _isPaused.value = false
        _matchResult.value = null
        _screenStack.value = listOf(AppScreen.Home)
    }

    // --- Setup updates ---

    fun updateGameMode(mode: GameMode) {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        val current = _setupConfig.value
        val s = settings.value
        _setupConfig.value = current.copy(
            gameMode = mode,
            p2Name = if (mode == GameMode.VS_BOT) {
                "Bot (${current.difficulty.label})"
            } else {
                s.player2Name.ifBlank { "Player 2" }
            }
        )
    }

    fun updateDifficulty(difficulty: BotDifficulty) {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        val current = _setupConfig.value
        _setupConfig.value = current.copy(
            difficulty = difficulty,
            p2Name = if (current.gameMode == GameMode.VS_BOT) "Bot (${difficulty.label})" else current.p2Name
        )
        updateSettings { it.copy(defaultDifficulty = difficulty.id) }
    }

    fun updatePlayerNames(p1: String, p2: String) {
        val cleanP1 = p1.take(18)
        val cleanP2 = p2.take(18)
        _setupConfig.value = _setupConfig.value.copy(p1Name = cleanP1, p2Name = cleanP2)
    }

    fun updateBarahRules(transform: (BarahTaniRules) -> BarahTaniRules) {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        _setupConfig.value = _setupConfig.value.copy(barahRules = transform(_setupConfig.value.barahRules))
    }

    fun updateTeenRules(transform: (TeenTaniRules) -> TeenTaniRules) {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        _setupConfig.value = _setupConfig.value.copy(teenRules = transform(_setupConfig.value.teenRules))
    }

    // --- Start / Resume / Restart ---

    fun startConfiguredMatch() {
        soundEngine.play(SoundEffect.GAME_SELECT)
        val cfg = _setupConfig.value
        val p1 = cfg.p1Name.trim().ifBlank { "Player 1" }
        val p2 = if (cfg.gameMode == GameMode.VS_BOT) {
            "Bot (${cfg.difficulty.label})"
        } else {
            cfg.p2Name.trim().ifBlank { "Player 2" }
        }
        val finalized = cfg.copy(p1Name = p1, p2Name = p2)
        _setupConfig.value = finalized
        updateSettings {
            it.copy(
                player1Name = p1,
                player2Name = if (cfg.gameMode == GameMode.LOCAL_PVP) p2 else it.player2Name,
                defaultDifficulty = cfg.difficulty.id
            )
        }

        stopLoops()
        _isPaused.value = false
        _matchResult.value = null
        _elapsedSeconds.value = 0L

        if (cfg.gameType == GameType.BARAH_TANI) {
            _barahState.value = BarahTaniEngine.initialState(finalized.barahRules)
            _barahSelectedIndex.value = null
            _screenStack.value = listOf(AppScreen.Home, AppScreen.BarahGame)
            startTimer()
        } else {
            _teenState.value = TeenTaniEngine.initialState(finalized.teenRules)
            _teenSelectedIndex.value = null
            _screenStack.value = listOf(AppScreen.Home, AppScreen.TeenGame)
            startTimer()
        }
    }

    fun resumeSavedMatch(saved: SavedMatchEntity) {
        soundEngine.play(SoundEffect.GAME_SELECT)
        val mode = GameMode.entries.firstOrNull { it.id == saved.gameModeId } ?: GameMode.VS_BOT
        val diff = BotDifficulty.entries.firstOrNull { it.id == saved.difficultyId } ?: BotDifficulty.MEDIUM
        stopLoops()
        _isPaused.value = false
        _matchResult.value = null
        _elapsedSeconds.value = saved.elapsedSeconds

        if (saved.gameTypeId == GameType.BARAH_TANI.id) {
            val restored = BarahTaniEngine.deserialize(saved.serializedState) ?: return
            _setupConfig.value = _setupConfig.value.copy(
                gameType = GameType.BARAH_TANI,
                gameMode = mode,
                difficulty = diff,
                p1Name = saved.p1Name,
                p2Name = saved.p2Name,
                barahRules = restored.rules
            )
            _barahState.value = restored
            _barahSelectedIndex.value = restored.chainPieceIndex
            _screenStack.value = listOf(AppScreen.Home, AppScreen.BarahGame)
            startTimer()
            if (mode == GameMode.VS_BOT && restored.currentPlayer == Player.TWO && !restored.isGameOver) {
                triggerBarahBotTurn()
            }
        } else {
            val restored = TeenTaniEngine.deserialize(saved.serializedState) ?: return
            _setupConfig.value = _setupConfig.value.copy(
                gameType = GameType.TEEN_TANI,
                gameMode = mode,
                difficulty = diff,
                p1Name = saved.p1Name,
                p2Name = saved.p2Name,
                teenRules = restored.rules
            )
            _teenState.value = restored
            _teenSelectedIndex.value = null
            _screenStack.value = listOf(AppScreen.Home, AppScreen.TeenGame)
            startTimer()
            if (mode == GameMode.VS_BOT && restored.currentPlayer == Player.TWO && !restored.isGameOver) {
                triggerTeenBotTurn()
            }
        }
    }

    fun restartCurrentMatch() {
        soundEngine.play(SoundEffect.REMATCH)
        stopLoops()
        _isPaused.value = false
        _matchResult.value = null
        _elapsedSeconds.value = 0L
        val cfg = _setupConfig.value

        if (cfg.gameType == GameType.BARAH_TANI) {
            _barahState.value = BarahTaniEngine.initialState(cfg.barahRules)
            _barahSelectedIndex.value = null
            viewModelScope.launch { repository.clearSavedMatch(GameType.BARAH_TANI) }
        } else {
            _teenState.value = TeenTaniEngine.initialState(cfg.teenRules)
            _teenSelectedIndex.value = null
            viewModelScope.launch { repository.clearSavedMatch(GameType.TEEN_TANI) }
        }
        startTimer()
    }

    fun togglePause() {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        _isPaused.value = !_isPaused.value
        if (_isPaused.value) {
            timerJob?.cancel()
        } else if (_matchResult.value == null) {
            startTimer()
        }
    }

    private fun startTimer() {
        timerJob?.cancel()
        timerJob = viewModelScope.launch {
            while (true) {
                delay(1000L)
                if (!_isPaused.value && _matchResult.value == null) {
                    _elapsedSeconds.value += 1
                }
            }
        }
    }

    private fun stopLoops() {
        timerJob?.cancel()
        botJob?.cancel()
        _isBotThinking.value = false
    }

    // --- Barah Tani interactions ---

    fun onBarahNodeTapped(index: Int) {
        val state = _barahState.value
        val cfg = _setupConfig.value
        if (_isPaused.value || state.isGameOver || _isBotThinking.value) return
        if (cfg.gameMode == GameMode.VS_BOT && state.currentPlayer != Player.ONE) return

        if (state.phase == BarahPhase.PLACEMENT) {
            val move = BarahMove(isPlacement = true, from = -1, to = index)
            if (BarahTaniEngine.isMoveLegal(state, move)) {
                applyBarahMove(move, byPlayer = true)
            }
            return
        }

        // If continuing a multi-jump chain, force taps to be a legal jump from chainPieceIndex
        val chainIdx = state.chainPieceIndex
        if (chainIdx != null) {
            val jump = BarahTaniEngine.legalMovesForPiece(state, chainIdx).firstOrNull { it.to == index }
            if (jump != null) {
                applyBarahMove(jump, byPlayer = true)
            }
            return
        }

        val tappedOwner = state.board[index]
        val selected = _barahSelectedIndex.value

        if (selected == null) {
            if (tappedOwner == state.currentPlayer) {
                val moves = BarahTaniEngine.legalMovesForPiece(state, index)
                if (moves.isNotEmpty()) {
                    _barahSelectedIndex.value = index
                    soundEngine.play(SoundEffect.PIECE_SELECT)
                }
            }
            return
        }

        // If tapping another friendly piece with legal moves, switch selection
        if (tappedOwner == state.currentPlayer) {
            if (index == selected) {
                _barahSelectedIndex.value = null
            } else if (BarahTaniEngine.legalMovesForPiece(state, index).isNotEmpty()) {
                _barahSelectedIndex.value = index
                soundEngine.play(SoundEffect.PIECE_SELECT)
            }
            return
        }

        // Attempt to move selected -> index
        val matchingMove = BarahTaniEngine.legalMovesForPiece(state, selected).firstOrNull { it.to == index }
        if (matchingMove != null) {
            applyBarahMove(matchingMove, byPlayer = true)
        }
    }

    fun onBarahEndChain() {
        val state = _barahState.value
        if (!BarahTaniEngine.canEndChain(state) || _isBotThinking.value) return
        val next = BarahTaniEngine.endChainTurn(state)
        _barahState.value = next
        _barahSelectedIndex.value = null
        soundEngine.play(SoundEffect.TURN_CHANGE)
        persistBarahState(next)
        if (next.isGameOver) {
            handleBarahFinished(next)
        } else if (_setupConfig.value.gameMode == GameMode.VS_BOT && next.currentPlayer == Player.TWO) {
            triggerBarahBotTurn()
        }
    }

    private fun applyBarahMove(move: BarahMove, byPlayer: Boolean) {
        val prev = _barahState.value
        val next = BarahTaniEngine.applyMove(prev, move)
        if (next == prev) return

        _barahState.value = next
        _barahSelectedIndex.value = next.chainPieceIndex

        if (move.isCapture) {
            burstCounter++
            _barahCaptureBurst.value = CaptureBurst(
                id = burstCounter,
                nodeIndex = move.captured,
                isPlayerOneCaptured = prev.board[move.captured] == Player.ONE
            )
            soundEngine.play(SoundEffect.PIECE_CAPTURE)
        } else if (move.isPlacement) {
            soundEngine.play(SoundEffect.PIECE_PLACE)
        } else {
            soundEngine.play(SoundEffect.PIECE_MOVE)
        }

        if (next.isGameOver) {
            handleBarahFinished(next)
            return
        }

        persistBarahState(next)

        if (_setupConfig.value.gameMode == GameMode.VS_BOT && next.currentPlayer == Player.TWO) {
            triggerBarahBotTurn()
        } else if (!byPlayer && next.chainPieceIndex == null) {
            soundEngine.play(SoundEffect.TURN_CHANGE)
        }
    }

    private fun triggerBarahBotTurn() {
        botJob?.cancel()
        botJob = viewModelScope.launch {
            _isBotThinking.value = true
            soundEngine.play(SoundEffect.BOT_THINK)
            // Natural 2.2 to 2.8 second thinking pause so the player clearly sees "Bot is thinking..."
            val thinkDelayMs = kotlin.random.Random.nextLong(2200L, 2850L)
            delay(thinkDelayMs)

            while (true) {
                val state = _barahState.value
                if (_isPaused.value || state.isGameOver || state.currentPlayer != Player.TWO) break
                val move = withContext(Dispatchers.Default) {
                    BarahTaniAi.chooseMove(state, _setupConfig.value.difficulty)
                }
                if (move == null) break
                applyBarahMoveFromBot(move)
                val updated = _barahState.value
                if (updated.isGameOver || updated.currentPlayer != Player.TWO) break
                // Give the player time to watch the piece glide smoothly before a chain jump
                delay(1450L)
            }
            _isBotThinking.value = false
        }
    }

    private fun applyBarahMoveFromBot(move: BarahMove) {
        val prev = _barahState.value
        val next = BarahTaniEngine.applyMove(prev, move)
        if (next == prev) return
        _barahState.value = next
        _barahSelectedIndex.value = next.chainPieceIndex

        if (move.isCapture) {
            burstCounter++
            _barahCaptureBurst.value = CaptureBurst(
                id = burstCounter,
                nodeIndex = move.captured,
                isPlayerOneCaptured = prev.board[move.captured] == Player.ONE
            )
            soundEngine.play(SoundEffect.PIECE_CAPTURE)
        } else if (move.isPlacement) {
            soundEngine.play(SoundEffect.PIECE_PLACE)
        } else {
            soundEngine.play(SoundEffect.PIECE_MOVE)
        }

        if (next.isGameOver) {
            handleBarahFinished(next)
        } else {
            persistBarahState(next)
        }
    }

    private fun handleBarahFinished(state: BarahGameState) {
        stopLoops()
        val cfg = _setupConfig.value
        val winnerName = when (state.outcome) {
            GameOutcome.PLAYER_ONE_WIN -> cfg.p1Name
            GameOutcome.PLAYER_TWO_WIN -> cfg.p2Name
            else -> "Draw"
        }
        val summary = MatchResultSummary(
            gameType = GameType.BARAH_TANI,
            gameMode = cfg.gameMode,
            difficulty = cfg.difficulty,
            outcome = state.outcome,
            winnerName = winnerName,
            durationSeconds = _elapsedSeconds.value,
            totalMoves = state.totalMoves,
            p1Remaining = state.p1TotalPieces,
            p2Remaining = state.p2TotalPieces,
            p1Name = cfg.p1Name,
            p2Name = cfg.p2Name
        )
        _matchResult.value = summary
        playOutcomeSound(state.outcome, cfg.gameMode)
        viewModelScope.launch { repository.recordMatchResult(summary) }
    }

    private fun persistBarahState(state: BarahGameState) {
        val cfg = _setupConfig.value
        viewModelScope.launch {
            repository.saveActiveMatch(
                gameType = GameType.BARAH_TANI,
                gameModeId = cfg.gameMode.id,
                difficultyId = cfg.difficulty.id,
                p1Name = cfg.p1Name,
                p2Name = cfg.p2Name,
                elapsedSeconds = _elapsedSeconds.value,
                serializedState = BarahTaniEngine.serialize(state)
            )
        }
    }

    // --- Teen Tani interactions ---

    fun onTeenNodeTapped(index: Int) {
        val state = _teenState.value
        val cfg = _setupConfig.value
        if (_isPaused.value || state.isGameOver || _isBotThinking.value) return
        if (cfg.gameMode == GameMode.VS_BOT && state.currentPlayer != Player.ONE) return

        if (state.phase == TeenPhase.PLACEMENT) {
            val move = TeenMove(isPlacement = true, from = -1, to = index)
            if (TeenTaniEngine.isMoveLegal(state, move)) {
                applyTeenMove(move)
            }
            return
        }

        val tappedOwner = state.board[index]
        val selected = _teenSelectedIndex.value

        if (selected == null) {
            if (tappedOwner == state.currentPlayer) {
                if (TeenTaniEngine.legalMovesForPiece(state, index).isNotEmpty()) {
                    _teenSelectedIndex.value = index
                    soundEngine.play(SoundEffect.PIECE_SELECT)
                }
            }
            return
        }

        if (tappedOwner == state.currentPlayer) {
            if (index == selected) {
                _teenSelectedIndex.value = null
            } else if (TeenTaniEngine.legalMovesForPiece(state, index).isNotEmpty()) {
                _teenSelectedIndex.value = index
                soundEngine.play(SoundEffect.PIECE_SELECT)
            }
            return
        }

        val move = TeenTaniEngine.legalMovesForPiece(state, selected).firstOrNull { it.to == index }
        if (move != null) {
            applyTeenMove(move)
        }
    }

    private fun applyTeenMove(move: TeenMove) {
        val prev = _teenState.value
        val next = TeenTaniEngine.applyMove(prev, move)
        if (next == prev) return

        _teenState.value = next
        _teenSelectedIndex.value = null

        if (next.outcome == GameOutcome.PLAYER_ONE_WIN || next.outcome == GameOutcome.PLAYER_TWO_WIN) {
            soundEngine.play(SoundEffect.WINNING_MOVE)
        } else if (move.isPlacement) {
            soundEngine.play(SoundEffect.PIECE_PLACE)
        } else {
            soundEngine.play(SoundEffect.PIECE_MOVE)
        }

        if (next.isGameOver) {
            handleTeenFinished(next)
            return
        }

        persistTeenState(next)
        if (_setupConfig.value.gameMode == GameMode.VS_BOT && next.currentPlayer == Player.TWO) {
            triggerTeenBotTurn()
        }
    }

    private fun triggerTeenBotTurn() {
        botJob?.cancel()
        botJob = viewModelScope.launch {
            _isBotThinking.value = true
            soundEngine.play(SoundEffect.BOT_THINK)
            // Natural 2.1 to 2.8 second thinking pause before the bot decides
            val thinkDelayMs = kotlin.random.Random.nextLong(2150L, 2850L)
            delay(thinkDelayMs)

            val state = _teenState.value
            if (!_isPaused.value && !state.isGameOver && state.currentPlayer == Player.TWO) {
                val move = withContext(Dispatchers.Default) {
                    TeenTaniAi.chooseMove(state, _setupConfig.value.difficulty)
                }
                if (move != null) {
                    applyTeenMove(move)
                }
            }
            _isBotThinking.value = false
        }
    }

    private fun handleTeenFinished(state: TeenGameState) {
        stopLoops()
        val cfg = _setupConfig.value
        val winnerName = when (state.outcome) {
            GameOutcome.PLAYER_ONE_WIN -> cfg.p1Name
            GameOutcome.PLAYER_TWO_WIN -> cfg.p2Name
            else -> "Draw"
        }
        val summary = MatchResultSummary(
            gameType = GameType.TEEN_TANI,
            gameMode = cfg.gameMode,
            difficulty = cfg.difficulty,
            outcome = state.outcome,
            winnerName = winnerName,
            durationSeconds = _elapsedSeconds.value,
            totalMoves = state.totalMoves,
            p1Remaining = state.p1OnBoard + state.p1InHand,
            p2Remaining = state.p2OnBoard + state.p2InHand,
            p1Name = cfg.p1Name,
            p2Name = cfg.p2Name
        )
        _matchResult.value = summary
        playOutcomeSound(state.outcome, cfg.gameMode)
        viewModelScope.launch { repository.recordMatchResult(summary) }
    }

    private fun persistTeenState(state: TeenGameState) {
        val cfg = _setupConfig.value
        viewModelScope.launch {
            repository.saveActiveMatch(
                gameType = GameType.TEEN_TANI,
                gameModeId = cfg.gameMode.id,
                difficultyId = cfg.difficulty.id,
                p1Name = cfg.p1Name,
                p2Name = cfg.p2Name,
                elapsedSeconds = _elapsedSeconds.value,
                serializedState = TeenTaniEngine.serialize(state)
            )
        }
    }

    private fun playOutcomeSound(outcome: GameOutcome, mode: GameMode) {
        when (outcome) {
            GameOutcome.PLAYER_ONE_WIN -> soundEngine.play(SoundEffect.VICTORY)
            GameOutcome.PLAYER_TWO_WIN -> {
                if (mode == GameMode.LOCAL_PVP) soundEngine.play(SoundEffect.VICTORY)
                else soundEngine.play(SoundEffect.GAME_OVER)
            }
            GameOutcome.DRAW -> soundEngine.play(SoundEffect.DRAW)
            GameOutcome.ONGOING -> Unit
        }
    }

    // --- Settings & Progress ---

    fun updateSettings(transform: (GameSettingsEntity) -> GameSettingsEntity) {
        val updated = transform(settings.value)
        viewModelScope.launch {
            repository.saveSettings(updated)
        }
    }

    fun toggleSoundQuick() {
        val curr = settings.value
        updateSettings { it.copy(soundEnabled = !curr.soundEnabled) }
        if (!curr.soundEnabled) soundEngine.play(SoundEffect.BUTTON_CLICK)
    }

    fun resetAllProgress() {
        soundEngine.play(SoundEffect.BUTTON_CLICK)
        viewModelScope.launch {
            repository.resetAllProgress()
        }
    }
}
