package com.example.tanimasters.data

import com.example.tanimasters.game.common.GameMode
import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.game.common.MatchResultSummary
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class GameRepository(private val dao: GameDao) {

    val settingsFlow: Flow<GameSettingsEntity> = dao.observeSettings().map {
        it ?: GameSettingsEntity()
    }

    val allStatsFlow: Flow<List<GameStatsEntity>> = dao.observeAllStats()

    val recentMatchesFlow: Flow<List<MatchHistoryEntity>> = dao.observeRecentMatches()

    val savedMatchesFlow: Flow<List<SavedMatchEntity>> = dao.observeSavedMatches()

    suspend fun saveSettings(settings: GameSettingsEntity) {
        dao.upsertSettings(settings)
    }

    suspend fun recordMatchResult(summary: MatchResultSummary) {
        val current = dao.getStatsOnce(summary.gameType.id) ?: GameStatsEntity(summary.gameType.id)
        val isVsBot = summary.gameMode == GameMode.VS_BOT

        val updated = when (summary.outcome) {
            GameOutcome.PLAYER_ONE_WIN -> {
                val newStreak = current.currentStreak + 1
                current.copy(
                    totalMatches = current.totalMatches + 1,
                    wins = current.wins + 1,
                    currentStreak = newStreak,
                    bestStreak = maxOf(current.bestStreak, newStreak),
                    vsBotMatches = current.vsBotMatches + if (isVsBot) 1 else 0,
                    vsFriendMatches = current.vsFriendMatches + if (!isVsBot) 1 else 0
                )
            }
            GameOutcome.PLAYER_TWO_WIN -> {
                current.copy(
                    totalMatches = current.totalMatches + 1,
                    losses = current.losses + 1,
                    currentStreak = 0,
                    vsBotMatches = current.vsBotMatches + if (isVsBot) 1 else 0,
                    vsFriendMatches = current.vsFriendMatches + if (!isVsBot) 1 else 0
                )
            }
            GameOutcome.DRAW -> {
                current.copy(
                    totalMatches = current.totalMatches + 1,
                    draws = current.draws + 1,
                    vsBotMatches = current.vsBotMatches + if (isVsBot) 1 else 0,
                    vsFriendMatches = current.vsFriendMatches + if (!isVsBot) 1 else 0
                )
            }
            GameOutcome.ONGOING -> current
        }

        dao.upsertStats(updated)
        dao.insertMatch(
            MatchHistoryEntity(
                gameTypeId = summary.gameType.id,
                gameModeId = summary.gameMode.id,
                difficultyId = summary.difficulty.id,
                outcomeName = summary.outcome.name,
                winnerName = summary.winnerName,
                totalMoves = summary.totalMoves,
                durationSeconds = summary.durationSeconds
            )
        )
        dao.deleteSavedMatch(summary.gameType.id)
    }

    suspend fun saveActiveMatch(
        gameType: GameType,
        gameModeId: String,
        difficultyId: String,
        p1Name: String,
        p2Name: String,
        elapsedSeconds: Long,
        serializedState: String
    ) {
        dao.upsertSavedMatch(
            SavedMatchEntity(
                gameTypeId = gameType.id,
                gameModeId = gameModeId,
                difficultyId = difficultyId,
                p1Name = p1Name,
                p2Name = p2Name,
                elapsedSeconds = elapsedSeconds,
                serializedState = serializedState,
                updatedAtMillis = System.currentTimeMillis()
            )
        )
    }

    suspend fun clearSavedMatch(gameType: GameType) {
        dao.deleteSavedMatch(gameType.id)
    }

    suspend fun resetAllProgress() {
        dao.clearAllStats()
        dao.clearHistory()
        dao.clearSavedMatches()
    }
}
