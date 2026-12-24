package com.example.tanimasters.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "game_settings")
data class GameSettingsEntity(
    @PrimaryKey val id: Int = 1,
    val musicEnabled: Boolean = true,
    val soundEnabled: Boolean = true,
    val vibrationEnabled: Boolean = true,
    val musicVolume: Float = 0.35f,
    val soundVolume: Float = 0.85f,
    val defaultDifficulty: String = "medium",
    val languageCode: String = "en",
    val player1Name: String = "Player 1",
    val player2Name: String = "Player 2"
)

@Entity(tableName = "game_stats")
data class GameStatsEntity(
    @PrimaryKey val gameTypeId: String,
    val totalMatches: Int = 0,
    val wins: Int = 0,
    val losses: Int = 0,
    val draws: Int = 0,
    val currentStreak: Int = 0,
    val bestStreak: Int = 0,
    val vsBotMatches: Int = 0,
    val vsFriendMatches: Int = 0
)

@Entity(tableName = "match_history")
data class MatchHistoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val gameTypeId: String,
    val gameModeId: String,
    val difficultyId: String,
    val outcomeName: String,
    val winnerName: String,
    val totalMoves: Int,
    val durationSeconds: Long,
    val playedAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "saved_matches")
data class SavedMatchEntity(
    @PrimaryKey val gameTypeId: String,
    val gameModeId: String,
    val difficultyId: String,
    val p1Name: String,
    val p2Name: String,
    val elapsedSeconds: Long,
    val serializedState: String,
    val updatedAtMillis: Long = System.currentTimeMillis()
)
