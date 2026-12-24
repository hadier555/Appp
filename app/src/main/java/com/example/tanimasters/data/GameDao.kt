package com.example.tanimasters.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface GameDao {
    @Query("SELECT * FROM game_settings WHERE id = 1")
    fun observeSettings(): Flow<GameSettingsEntity?>

    @Query("SELECT * FROM game_settings WHERE id = 1")
    suspend fun getSettingsOnce(): GameSettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSettings(settings: GameSettingsEntity)

    @Query("SELECT * FROM game_stats")
    fun observeAllStats(): Flow<List<GameStatsEntity>>

    @Query("SELECT * FROM game_stats WHERE gameTypeId = :gameTypeId")
    suspend fun getStatsOnce(gameTypeId: String): GameStatsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertStats(stats: GameStatsEntity)

    @Query("DELETE FROM game_stats")
    suspend fun clearAllStats()

    @Query("SELECT * FROM match_history ORDER BY playedAtMillis DESC LIMIT 40")
    fun observeRecentMatches(): Flow<List<MatchHistoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMatch(match: MatchHistoryEntity)

    @Query("DELETE FROM match_history")
    suspend fun clearHistory()

    @Query("SELECT * FROM saved_matches")
    fun observeSavedMatches(): Flow<List<SavedMatchEntity>>

    @Query("SELECT * FROM saved_matches WHERE gameTypeId = :gameTypeId")
    suspend fun getSavedMatch(gameTypeId: String): SavedMatchEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSavedMatch(saved: SavedMatchEntity)

    @Query("DELETE FROM saved_matches WHERE gameTypeId = :gameTypeId")
    suspend fun deleteSavedMatch(gameTypeId: String)

    @Query("DELETE FROM saved_matches")
    suspend fun clearSavedMatches()
}
