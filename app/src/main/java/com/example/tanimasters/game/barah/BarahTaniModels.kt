package com.example.tanimasters.game.barah

import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.Player

enum class BarahSetupMode(val id: String, val label: String, val description: String) {
    PRE_PLACED(
        id = "pre_placed",
        label = "Classic Pre-Placed",
        description = "12 vs 12 start with empty center"
    ),
    PLACEMENT_FIRST(
        id = "placement_first",
        label = "Place Then Play",
        description = "Take turns placing all 12 pieces first"
    )
}

enum class BarahPhase {
    PLACEMENT,
    MOVEMENT
}

data class BarahTaniRules(
    val setupMode: BarahSetupMode = BarahSetupMode.PRE_PLACED,
    val multiJumpEnabled: Boolean = true,
    val forcedCapture: Boolean = true,
    val noCaptureDrawPlies: Int = 40
)

data class BarahMove(
    val isPlacement: Boolean = false,
    val from: Int = -1,
    val to: Int,
    val captured: Int = -1
) {
    val isCapture: Boolean get() = captured >= 0
}

data class BarahGameState(
    val board: List<Player>,
    val currentPlayer: Player,
    val phase: BarahPhase,
    val rules: BarahTaniRules,
    val p1InHand: Int,
    val p2InHand: Int,
    val p1CapturedCount: Int,
    val p2CapturedCount: Int,
    val totalMoves: Int,
    val pliesSinceCaptureOrPlace: Int,
    val chainPieceIndex: Int? = null,
    val lastMove: BarahMove? = null,
    val outcome: GameOutcome = GameOutcome.ONGOING,
    val positionCounts: Map<String, Int> = emptyMap(),
    val statusNote: String = ""
) {
    val p1OnBoard: Int get() = board.count { it == Player.ONE }
    val p2OnBoard: Int get() = board.count { it == Player.TWO }
    val p1TotalPieces: Int get() = p1OnBoard + p1InHand
    val p2TotalPieces: Int get() = p2OnBoard + p2InHand
    val isGameOver: Boolean get() = outcome != GameOutcome.ONGOING
}
