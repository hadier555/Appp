package com.example.tanimasters.game.common

enum class GameType(val id: String, val displayName: String) {
    BARAH_TANI("barah_tani", "Barah Tani"),
    TEEN_TANI("teen_tani", "Teen Tani")
}

enum class GameMode(val id: String, val label: String) {
    VS_BOT("vs_bot", "Player vs Bot"),
    LOCAL_PVP("local_pvp", "Local 2-Player")
}

enum class BotDifficulty(val id: String, val label: String) {
    EASY("easy", "Easy"),
    MEDIUM("medium", "Medium"),
    HARD("hard", "Hard")
}

enum class Player(val value: Int) {
    NONE(0),
    ONE(1),
    TWO(2);

    fun opponent(): Player = when (this) {
        ONE -> TWO
        TWO -> ONE
        NONE -> NONE
    }

    companion object {
        fun fromValue(v: Int): Player = when (v) {
            1 -> ONE
            2 -> TWO
            else -> NONE
        }
    }
}

enum class GameOutcome {
    ONGOING,
    PLAYER_ONE_WIN,
    PLAYER_TWO_WIN,
    DRAW
}

enum class AppLanguage(val code: String, val label: String, val nativeName: String) {
    EN("en", "English", "English"),
    UR("ur", "Urdu", "اردو"),
    PA("pa", "Punjabi", "پنجابی"),
    HI("hi", "Hindi", "हिन्दी")
}

data class MatchResultSummary(
    val gameType: GameType,
    val gameMode: GameMode,
    val difficulty: BotDifficulty,
    val outcome: GameOutcome,
    val winnerName: String,
    val durationSeconds: Long,
    val totalMoves: Int,
    val p1Remaining: Int,
    val p2Remaining: Int,
    val p1Name: String,
    val p2Name: String
)
