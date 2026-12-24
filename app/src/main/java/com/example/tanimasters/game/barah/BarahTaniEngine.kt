package com.example.tanimasters.game.barah

import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.Player

/**
 * Pure, immutable rules engine for traditional Barah Tani (12 Tani / Bara Guti / Alquerque 5x5).
 *
 * Board indexing: 5x5 grid, index = row * 5 + col (0..24).
 * Connectivity: Orthogonal neighbors for all intersections, plus diagonal neighbors
 * where (row + col) is even, matching the classic 5x5 Barah Tani / Alquerque crisscross board.
 */
object BarahTaniEngine {

    const val SIZE = 5
    const val TOTAL_NODES = SIZE * SIZE
    const val PIECES_PER_PLAYER = 12
    const val CENTER_INDEX = 12

    data class JumpSpec(val mid: Int, val land: Int)

    /** Adjacency list for simple 1-step moves. */
    val neighbors: Array<IntArray> = Array(TOTAL_NODES) { idx ->
        val r = idx / SIZE
        val c = idx % SIZE
        val list = mutableListOf<Int>()
        for (dr in -1..1) {
            for (dc in -1..1) {
                if (dr == 0 && dc == 0) continue
                val nr = r + dr
                val nc = c + dc
                if (nr !in 0 until SIZE || nc !in 0 until SIZE) continue
                val isDiagonal = dr != 0 && dc != 0
                if (isDiagonal && (r + c) % 2 != 0) continue
                list.add(nr * SIZE + nc)
            }
        }
        list.toIntArray()
    }

    /** Valid straight-line capture jumps starting from each intersection. */
    val jumps: Array<List<JumpSpec>> = Array(TOTAL_NODES) { idx ->
        val r = idx / SIZE
        val c = idx % SIZE
        val list = mutableListOf<JumpSpec>()
        for (dr in -1..1) {
            for (dc in -1..1) {
                if (dr == 0 && dc == 0) continue
                val isDiagonal = dr != 0 && dc != 0
                if (isDiagonal && (r + c) % 2 != 0) continue
                val mr = r + dr
                val mc = c + dc
                val lr = r + 2 * dr
                val lc = c + 2 * dc
                if (lr in 0 until SIZE && lc in 0 until SIZE) {
                    list.add(JumpSpec(mid = mr * SIZE + mc, land = lr * SIZE + lc))
                }
            }
        }
        list
    }

    /** Unique undirected edges for rendering the board cleanly. */
    val boardEdges: List<Pair<Int, Int>> = buildList {
        for (a in 0 until TOTAL_NODES) {
            for (b in neighbors[a]) {
                if (a < b) add(a to b)
            }
        }
    }

    fun initialState(rules: BarahTaniRules = BarahTaniRules()): BarahGameState {
        val board = MutableList(TOTAL_NODES) { Player.NONE }
        val phase: BarahPhase
        val p1Hand: Int
        val p2Hand: Int

        if (rules.setupMode == BarahSetupMode.PRE_PLACED) {
            // Player 2 (Golden / Bot) at top (0..11)
            for (i in 0..11) board[i] = Player.TWO
            // Center (12) empty
            board[CENTER_INDEX] = Player.NONE
            // Player 1 (Royal Purple) at bottom (13..24)
            for (i in 13..24) board[i] = Player.ONE
            phase = BarahPhase.MOVEMENT
            p1Hand = 0
            p2Hand = 0
        } else {
            phase = BarahPhase.PLACEMENT
            p1Hand = PIECES_PER_PLAYER
            p2Hand = PIECES_PER_PLAYER
        }

        val initialKey = positionKey(board, Player.ONE, phase, null)
        return BarahGameState(
            board = board,
            currentPlayer = Player.ONE,
            phase = phase,
            rules = rules,
            p1InHand = p1Hand,
            p2InHand = p2Hand,
            p1CapturedCount = 0,
            p2CapturedCount = 0,
            totalMoves = 0,
            pliesSinceCaptureOrPlace = 0,
            chainPieceIndex = null,
            lastMove = null,
            outcome = GameOutcome.ONGOING,
            positionCounts = mapOf(initialKey to 1),
            statusNote = if (phase == BarahPhase.PLACEMENT) "Place your pieces on the board" else "Select a piece to move"
        )
    }

    fun positionKey(
        board: List<Player>,
        turn: Player,
        phase: BarahPhase,
        chainPieceIndex: Int?
    ): String {
        val sb = StringBuilder(TOTAL_NODES + 8)
        for (p in board) sb.append(p.value)
        sb.append('|').append(turn.value)
        sb.append('|').append(if (phase == BarahPhase.PLACEMENT) 'P' else 'M')
        sb.append('|').append(chainPieceIndex ?: -1)
        return sb.toString()
    }

    fun capturesFrom(board: List<Player>, from: Int, player: Player): List<BarahMove> {
        if (from !in 0 until TOTAL_NODES || board[from] != player) return emptyList()
        val opponent = player.opponent()
        val result = mutableListOf<BarahMove>()
        for (j in jumps[from]) {
            if (board[j.mid] == opponent && board[j.land] == Player.NONE) {
                result.add(BarahMove(isPlacement = false, from = from, to = j.land, captured = j.mid))
            }
        }
        return result
    }

    fun stepsFrom(board: List<Player>, from: Int, player: Player): List<BarahMove> {
        if (from !in 0 until TOTAL_NODES || board[from] != player) return emptyList()
        val result = mutableListOf<BarahMove>()
        for (to in neighbors[from]) {
            if (board[to] == Player.NONE) {
                result.add(BarahMove(isPlacement = false, from = from, to = to, captured = -1))
            }
        }
        return result
    }

    fun legalMoves(state: BarahGameState): List<BarahMove> {
        if (state.isGameOver) return emptyList()

        if (state.phase == BarahPhase.PLACEMENT) {
            return buildList {
                for (i in 0 until TOTAL_NODES) {
                    if (state.board[i] == Player.NONE) {
                        add(BarahMove(isPlacement = true, from = -1, to = i))
                    }
                }
            }
        }

        // If continuing a multi-jump chain, only jumps from chainPieceIndex are allowed.
        val chainIdx = state.chainPieceIndex
        if (chainIdx != null) {
            return capturesFrom(state.board, chainIdx, state.currentPlayer)
        }

        val allCaptures = mutableListOf<BarahMove>()
        val allSteps = mutableListOf<BarahMove>()
        for (i in 0 until TOTAL_NODES) {
            if (state.board[i] == state.currentPlayer) {
                allCaptures.addAll(capturesFrom(state.board, i, state.currentPlayer))
                allSteps.addAll(stepsFrom(state.board, i, state.currentPlayer))
            }
        }

        return if (state.rules.forcedCapture && allCaptures.isNotEmpty()) {
            allCaptures
        } else {
            allCaptures + allSteps
        }
    }

    fun legalMovesForPiece(state: BarahGameState, from: Int): List<BarahMove> {
        if (state.phase != BarahPhase.MOVEMENT || state.isGameOver) return emptyList()
        return legalMoves(state).filter { it.from == from }
    }

    fun canEndChain(state: BarahGameState): Boolean {
        return state.phase == BarahPhase.MOVEMENT && state.chainPieceIndex != null && !state.isGameOver
    }

    fun isMoveLegal(state: BarahGameState, move: BarahMove): Boolean {
        return legalMoves(state).any {
            it.isPlacement == move.isPlacement &&
                it.from == move.from &&
                it.to == move.to &&
                it.captured == move.captured
        }
    }

    fun endChainTurn(state: BarahGameState): BarahGameState {
        if (!canEndChain(state)) return state
        val nextPlayer = state.currentPlayer.opponent()
        val key = positionKey(state.board, nextPlayer, state.phase, null)
        val counts = state.positionCounts.toMutableMap()
        val seen = (counts[key] ?: 0) + 1
        counts[key] = seen

        val provisional = state.copy(
            currentPlayer = nextPlayer,
            chainPieceIndex = null,
            positionCounts = counts,
            statusNote = "Turn switched"
        )
        return resolveOutcome(provisional, repeated = seen >= 3)
    }

    fun applyMove(state: BarahGameState, move: BarahMove): BarahGameState {
        if (!isMoveLegal(state, move)) return state

        val newBoard = state.board.toMutableList()
        var p1Hand = state.p1InHand
        var p2Hand = state.p2InHand
        var p1Captured = state.p1CapturedCount
        var p2Captured = state.p2CapturedCount
        var nextPhase = state.phase
        var nextPlayer = state.currentPlayer.opponent()
        var nextChainIndex: Int? = null
        var pliesSinceAction = state.pliesSinceCaptureOrPlace + 1
        var note = ""

        if (move.isPlacement) {
            newBoard[move.to] = state.currentPlayer
            if (state.currentPlayer == Player.ONE) p1Hand-- else p2Hand--
            pliesSinceAction = 0
            if (p1Hand == 0 && p2Hand == 0) {
                nextPhase = BarahPhase.MOVEMENT
                note = "All pieces placed! Movement phase begins"
            } else {
                note = "Piece placed"
            }
        } else {
            newBoard[move.from] = Player.NONE
            newBoard[move.to] = state.currentPlayer

            if (move.isCapture) {
                newBoard[move.captured] = Player.NONE
                if (state.currentPlayer == Player.ONE) p1Captured++ else p2Captured++
                pliesSinceAction = 0

                val followUpJumps = if (state.rules.multiJumpEnabled) {
                    capturesFrom(newBoard, move.to, state.currentPlayer)
                } else {
                    emptyList()
                }
                if (followUpJumps.isNotEmpty()) {
                    nextPlayer = state.currentPlayer
                    nextChainIndex = move.to
                    note = "Chain capture available!"
                } else {
                    note = "Captured opponent piece!"
                }
            } else {
                note = "Moved piece"
            }
        }

        val key = positionKey(newBoard, nextPlayer, nextPhase, nextChainIndex)
        val newCounts = if (move.isCapture || move.isPlacement) {
            mapOf(key to 1)
        } else {
            val m = state.positionCounts.toMutableMap()
            m[key] = (m[key] ?: 0) + 1
            m
        }
        val repeated = (newCounts[key] ?: 0) >= 3

        val provisional = state.copy(
            board = newBoard,
            currentPlayer = nextPlayer,
            phase = nextPhase,
            p1InHand = p1Hand,
            p2InHand = p2Hand,
            p1CapturedCount = p1Captured,
            p2CapturedCount = p2Captured,
            totalMoves = state.totalMoves + 1,
            pliesSinceCaptureOrPlace = pliesSinceAction,
            chainPieceIndex = nextChainIndex,
            lastMove = move,
            positionCounts = newCounts,
            statusNote = note
        )

        return resolveOutcome(provisional, repeated = repeated)
    }

    private fun resolveOutcome(state: BarahGameState, repeated: Boolean): BarahGameState {
        if (state.phase == BarahPhase.PLACEMENT) return state

        val p1Count = state.p1OnBoard
        val p2Count = state.p2OnBoard
        if (p2Count == 0) {
            return state.copy(
                outcome = GameOutcome.PLAYER_ONE_WIN,
                statusNote = "All opponent pieces captured!"
            )
        }
        if (p1Count == 0) {
            return state.copy(
                outcome = GameOutcome.PLAYER_TWO_WIN,
                statusNote = "All opponent pieces captured!"
            )
        }

        // No legal moves means current player loses (blocked)
        if (state.chainPieceIndex == null && legalMoves(state).isEmpty()) {
            val outcome = if (state.currentPlayer == Player.ONE) {
                GameOutcome.PLAYER_TWO_WIN
            } else {
                GameOutcome.PLAYER_ONE_WIN
            }
            return state.copy(
                outcome = outcome,
                statusNote = "Opponent blocked with no legal moves!"
            )
        }

        if (repeated || state.pliesSinceCaptureOrPlace >= state.rules.noCaptureDrawPlies) {
            return state.copy(
                outcome = GameOutcome.DRAW,
                statusNote = if (repeated) "Draw by threefold repetition" else "Draw by move limit"
            )
        }

        return state
    }

    fun hasAnyCapture(state: BarahGameState): Boolean {
        return legalMoves(state).any { it.isCapture }
    }

    fun serialize(state: BarahGameState): String {
        val boardStr = state.board.joinToString("") { it.value.toString() }
        return listOf(
            boardStr,
            state.currentPlayer.value,
            state.phase.name,
            state.rules.setupMode.name,
            state.rules.multiJumpEnabled,
            state.rules.forcedCapture,
            state.rules.noCaptureDrawPlies,
            state.p1InHand,
            state.p2InHand,
            state.p1CapturedCount,
            state.p2CapturedCount,
            state.totalMoves,
            state.pliesSinceCaptureOrPlace,
            state.chainPieceIndex ?: -1
        ).joinToString(";")
    }

    fun deserialize(raw: String): BarahGameState? {
        return try {
            val parts = raw.split(";")
            if (parts.size < 14) return null
            val board = parts[0].map { Player.fromValue(it.digitToInt()) }
            if (board.size != TOTAL_NODES) return null
            val currentPlayer = Player.fromValue(parts[1].toInt())
            val phase = BarahPhase.valueOf(parts[2])
            val rules = BarahTaniRules(
                setupMode = BarahSetupMode.valueOf(parts[3]),
                multiJumpEnabled = parts[4].toBoolean(),
                forcedCapture = parts[5].toBoolean(),
                noCaptureDrawPlies = parts[6].toInt()
            )
            val chainIdx = parts[13].toInt().takeIf { it >= 0 }
            val key = positionKey(board, currentPlayer, phase, chainIdx)
            BarahGameState(
                board = board,
                currentPlayer = currentPlayer,
                phase = phase,
                rules = rules,
                p1InHand = parts[7].toInt(),
                p2InHand = parts[8].toInt(),
                p1CapturedCount = parts[9].toInt(),
                p2CapturedCount = parts[10].toInt(),
                totalMoves = parts[11].toInt(),
                pliesSinceCaptureOrPlace = parts[12].toInt(),
                chainPieceIndex = chainIdx,
                positionCounts = mapOf(key to 1)
            )
        } catch (_: Exception) {
            null
        }
    }
}
