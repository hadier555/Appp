package com.example.tanimasters.game.teen

import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.Player

/**
 * Pure immutable rules engine for traditional Teen Tani (3 Tani / Three Men's Morris / Tapatan).
 *
 * Board indexing (3x3):
 * 0 1 2
 * 3 4 5
 * 6 7 8
 */
object TeenTaniEngine {

    const val SIZE = 3
    const val TOTAL_NODES = 9
    const val PIECES_PER_PLAYER = 3
    const val CENTER_INDEX = 4

    private val orthogonalNeighbors = arrayOf(
        intArrayOf(1, 3),          // 0
        intArrayOf(0, 2, 4),       // 1
        intArrayOf(1, 5),          // 2
        intArrayOf(0, 4, 6),       // 3
        intArrayOf(1, 3, 5, 7),    // 4
        intArrayOf(2, 4, 8),       // 5
        intArrayOf(3, 7),          // 6
        intArrayOf(4, 6, 8),       // 7
        intArrayOf(5, 7)           // 8
    )

    private val diagonalNeighbors = arrayOf(
        intArrayOf(1, 3, 4),                   // 0
        intArrayOf(0, 2, 4),                   // 1
        intArrayOf(1, 4, 5),                   // 2
        intArrayOf(0, 4, 6),                   // 3
        intArrayOf(0, 1, 2, 3, 5, 6, 7, 8),    // 4
        intArrayOf(2, 4, 8),                   // 5
        intArrayOf(3, 4, 7),                   // 6
        intArrayOf(4, 6, 8),                   // 7
        intArrayOf(4, 5, 7)                    // 8
    )

    private val orthogonalLines = listOf(
        listOf(0, 1, 2),
        listOf(3, 4, 5),
        listOf(6, 7, 8),
        listOf(0, 3, 6),
        listOf(1, 4, 7),
        listOf(2, 5, 8)
    )

    private val allLines = orthogonalLines + listOf(
        listOf(0, 4, 8),
        listOf(2, 4, 6)
    )

    fun neighborsOf(idx: Int, variant: TeenBoardVariant): IntArray {
        return when (variant) {
            TeenBoardVariant.CLASSIC_DIAGONAL -> diagonalNeighbors[idx]
            TeenBoardVariant.ORTHOGONAL_ONLY -> orthogonalNeighbors[idx]
        }
    }

    fun winningLinesFor(variant: TeenBoardVariant): List<List<Int>> {
        return when (variant) {
            TeenBoardVariant.CLASSIC_DIAGONAL -> allLines
            TeenBoardVariant.ORTHOGONAL_ONLY -> orthogonalLines
        }
    }

    fun boardEdges(variant: TeenBoardVariant): List<Pair<Int, Int>> = buildList {
        for (a in 0 until TOTAL_NODES) {
            for (b in neighborsOf(a, variant)) {
                if (a < b) add(a to b)
            }
        }
    }

    fun initialState(rules: TeenTaniRules = TeenTaniRules()): TeenGameState {
        val board = List(TOTAL_NODES) { Player.NONE }
        val key = positionKey(board, Player.ONE, TeenPhase.PLACEMENT)
        return TeenGameState(
            board = board,
            currentPlayer = Player.ONE,
            phase = TeenPhase.PLACEMENT,
            rules = rules,
            p1InHand = PIECES_PER_PLAYER,
            p2InHand = PIECES_PER_PLAYER,
            totalMoves = 0,
            movementPlies = 0,
            lastMove = null,
            winningLine = emptyList(),
            outcome = GameOutcome.ONGOING,
            positionCounts = mapOf(key to 1),
            statusNote = if (rules.centerRestrictedFirstTurn) {
                "First move must avoid the center!"
            } else {
                "Place your 3 pieces to align a row"
            }
        )
    }

    fun positionKey(board: List<Player>, turn: Player, phase: TeenPhase): String {
        val sb = StringBuilder(TOTAL_NODES + 4)
        for (p in board) sb.append(p.value)
        sb.append('|').append(turn.value)
        sb.append('|').append(if (phase == TeenPhase.PLACEMENT) 'P' else 'M')
        return sb.toString()
    }

    fun findWinningLine(board: List<Player>, player: Player, variant: TeenBoardVariant): List<Int> {
        if (player == Player.NONE) return emptyList()
        for (line in winningLinesFor(variant)) {
            if (board[line[0]] == player && board[line[1]] == player && board[line[2]] == player) {
                return line
            }
        }
        return emptyList()
    }

    fun legalMoves(state: TeenGameState): List<TeenMove> {
        if (state.isGameOver) return emptyList()

        if (state.phase == TeenPhase.PLACEMENT) {
            val blockCenter = state.rules.centerRestrictedFirstTurn && state.totalMoves == 0
            return buildList {
                for (i in 0 until TOTAL_NODES) {
                    if (state.board[i] == Player.NONE) {
                        if (blockCenter && i == CENTER_INDEX) continue
                        add(TeenMove(isPlacement = true, from = -1, to = i))
                    }
                }
            }
        }

        return buildList {
            for (from in 0 until TOTAL_NODES) {
                if (state.board[from] == state.currentPlayer) {
                    for (to in neighborsOf(from, state.rules.boardVariant)) {
                        if (state.board[to] == Player.NONE) {
                            add(TeenMove(isPlacement = false, from = from, to = to))
                        }
                    }
                }
            }
        }
    }

    fun legalMovesForPiece(state: TeenGameState, from: Int): List<TeenMove> {
        if (state.phase != TeenPhase.MOVEMENT || state.isGameOver) return emptyList()
        return legalMoves(state).filter { it.from == from }
    }

    fun isMoveLegal(state: TeenGameState, move: TeenMove): Boolean {
        return legalMoves(state).any {
            it.isPlacement == move.isPlacement && it.from == move.from && it.to == move.to
        }
    }

    fun applyMove(state: TeenGameState, move: TeenMove): TeenGameState {
        if (!isMoveLegal(state, move)) return state

        val newBoard = state.board.toMutableList()
        var p1Hand = state.p1InHand
        var p2Hand = state.p2InHand
        var nextPhase = state.phase
        var movePlies = state.movementPlies
        val mover = state.currentPlayer
        val nextPlayer = mover.opponent()
        val note: String

        if (move.isPlacement) {
            newBoard[move.to] = mover
            if (mover == Player.ONE) p1Hand-- else p2Hand--
            if (p1Hand == 0 && p2Hand == 0) {
                nextPhase = TeenPhase.MOVEMENT
                note = "All pieces placed! Slide along lines"
            } else {
                note = "Piece placed"
            }
        } else {
            newBoard[move.from] = Player.NONE
            newBoard[move.to] = mover
            movePlies++
            note = "Piece moved"
        }

        val checkWin = state.phase == TeenPhase.MOVEMENT || state.rules.allowWinDuringPlacement
        val winLine = if (checkWin) {
            findWinningLine(newBoard, mover, state.rules.boardVariant)
        } else {
            emptyList()
        }

        if (winLine.isNotEmpty()) {
            val outcome = if (mover == Player.ONE) GameOutcome.PLAYER_ONE_WIN else GameOutcome.PLAYER_TWO_WIN
            return state.copy(
                board = newBoard,
                currentPlayer = nextPlayer,
                phase = nextPhase,
                p1InHand = p1Hand,
                p2InHand = p2Hand,
                totalMoves = state.totalMoves + 1,
                movementPlies = movePlies,
                lastMove = move,
                winningLine = winLine,
                outcome = outcome,
                statusNote = "Three in a row!"
            )
        }

        // In rare case placement ends with a line already formed (when allowWinDuringPlacement == false)
        // we still switch into movement cleanly so player must slide into a win.
        val key = positionKey(newBoard, nextPlayer, nextPhase)
        val newCounts = if (move.isPlacement) {
            mapOf(key to 1)
        } else {
            val m = state.positionCounts.toMutableMap()
            m[key] = (m[key] ?: 0) + 1
            m
        }
        val repeated = nextPhase == TeenPhase.MOVEMENT && (newCounts[key] ?: 0) >= 3

        val provisional = state.copy(
            board = newBoard,
            currentPlayer = nextPlayer,
            phase = nextPhase,
            p1InHand = p1Hand,
            p2InHand = p2Hand,
            totalMoves = state.totalMoves + 1,
            movementPlies = movePlies,
            lastMove = move,
            winningLine = emptyList(),
            positionCounts = newCounts,
            statusNote = note
        )

        if (nextPhase == TeenPhase.MOVEMENT && legalMoves(provisional).isEmpty()) {
            return provisional.copy(
                outcome = GameOutcome.DRAW,
                statusNote = "Stalemate — no legal moves"
            )
        }

        if (repeated || movePlies >= state.rules.drawMoveLimit) {
            return provisional.copy(
                outcome = GameOutcome.DRAW,
                statusNote = if (repeated) "Draw by threefold repetition" else "Draw by move limit"
            )
        }

        return provisional
    }

    fun serialize(state: TeenGameState): String {
        val boardStr = state.board.joinToString("") { it.value.toString() }
        return listOf(
            boardStr,
            state.currentPlayer.value,
            state.phase.name,
            state.rules.boardVariant.name,
            state.rules.centerRestrictedFirstTurn,
            state.rules.allowWinDuringPlacement,
            state.rules.drawMoveLimit,
            state.p1InHand,
            state.p2InHand,
            state.totalMoves,
            state.movementPlies
        ).joinToString(";")
    }

    fun deserialize(raw: String): TeenGameState? {
        return try {
            val parts = raw.split(";")
            if (parts.size < 11) return null
            val board = parts[0].map { Player.fromValue(it.digitToInt()) }
            if (board.size != TOTAL_NODES) return null
            val currentPlayer = Player.fromValue(parts[1].toInt())
            val phase = TeenPhase.valueOf(parts[2])
            val rules = TeenTaniRules(
                boardVariant = TeenBoardVariant.valueOf(parts[3]),
                centerRestrictedFirstTurn = parts[4].toBoolean(),
                allowWinDuringPlacement = parts[5].toBoolean(),
                drawMoveLimit = parts[6].toInt()
            )
            val key = positionKey(board, currentPlayer, phase)
            TeenGameState(
                board = board,
                currentPlayer = currentPlayer,
                phase = phase,
                rules = rules,
                p1InHand = parts[7].toInt(),
                p2InHand = parts[8].toInt(),
                totalMoves = parts[9].toInt(),
                movementPlies = parts[10].toInt(),
                positionCounts = mapOf(key to 1)
            )
        } catch (_: Exception) {
            null
        }
    }
}
