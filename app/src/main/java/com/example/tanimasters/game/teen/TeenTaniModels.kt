package com.example.tanimasters.game.teen

import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.Player

enum class TeenBoardVariant(val id: String, val label: String, val description: String) {
    CLASSIC_DIAGONAL(
        id = "classic_diagonal",
        label = "Classic Diagonal",
        description = "Rows, columns & both diagonals connected"
    ),
    ORTHOGONAL_ONLY(
        id = "orthogonal_only",
        label = "Orthogonal Lines",
        description = "Horizontal & vertical lines only (no diagonals)"
    )
}

enum class TeenPhase {
    PLACEMENT,
    MOVEMENT
}

data class TeenTaniRules(
    val boardVariant: TeenBoardVariant = TeenBoardVariant.CLASSIC_DIAGONAL,
    val centerRestrictedFirstTurn: Boolean = false,
    val allowWinDuringPlacement: Boolean = true,
    val drawMoveLimit: Int = 30
)

data class TeenMove(
    val isPlacement: Boolean,
    val from: Int = -1,
    val to: Int
)

data class TeenGameState(
    val board: List<Player>,
    val currentPlayer: Player,
    val phase: TeenPhase,
    val rules: TeenTaniRules,
    val p1InHand: Int,
    val p2InHand: Int,
    val totalMoves: Int,
    val movementPlies: Int,
    val lastMove: TeenMove? = null,
    val winningLine: List<Int> = emptyList(),
    val outcome: GameOutcome = GameOutcome.ONGOING,
    val positionCounts: Map<String, Int> = emptyMap(),
    val statusNote: String = ""
) {
    val p1OnBoard: Int get() = board.count { it == Player.ONE }
    val p2OnBoard: Int get() = board.count { it == Player.TWO }
    val isGameOver: Boolean get() = outcome != GameOutcome.ONGOING
}
