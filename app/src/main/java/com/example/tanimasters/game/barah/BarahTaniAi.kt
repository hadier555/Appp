package com.example.tanimasters.game.barah

import com.example.tanimasters.game.common.BotDifficulty
import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.Player
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.random.Random

/**
 * Intelligent Barah Tani AI with three distinct, authentic difficulty tiers:
 * - EASY: Randomized legal moves with mild strategic preference (beginner friendly).
 * - MEDIUM: Limited-depth minimax (depth 2) with occasional controlled imperfection.
 * - HARD: Deeper alpha-beta pruning minimax (depth 4) with move ordering, safety eval, and time budget.
 */
object BarahTaniAi {

    private const val WIN_SCORE = 100_000
    private const val HARD_TIME_BUDGET_MS = 450L

    fun chooseMove(
        state: BarahGameState,
        difficulty: BotDifficulty,
        rng: Random = Random.Default
    ): BarahMove? {
        val legal = BarahTaniEngine.legalMoves(state)
        if (legal.isEmpty()) return null
        if (legal.size == 1) return legal.first()

        val bot = state.currentPlayer
        return when (difficulty) {
            BotDifficulty.EASY -> chooseEasyMove(state, legal, bot, rng)
            BotDifficulty.MEDIUM -> chooseMediumMove(state, legal, bot, rng)
            BotDifficulty.HARD -> chooseHardMove(state, legal, bot, rng)
        }
    }

    private fun chooseEasyMove(
        state: BarahGameState,
        legal: List<BarahMove>,
        bot: Player,
        rng: Random
    ): BarahMove {
        // 35% chance pick a random legal move completely; otherwise slightly prefer captures or center
        if (rng.nextFloat() < 0.35f) {
            return legal[rng.nextInt(legal.size)]
        }
        val captures = legal.filter { it.isCapture }
        if (captures.isNotEmpty() && rng.nextFloat() < 0.70f) {
            return captures[rng.nextInt(captures.size)]
        }
        val scored = legal.map { move ->
            val next = BarahTaniEngine.applyMove(state, move)
            val s = evaluateQuick(next, bot) + rng.nextInt(-30, 31)
            move to s
        }
        return scored.maxByOrNull { it.second }?.first ?: legal.first()
    }

    private fun chooseMediumMove(
        state: BarahGameState,
        legal: List<BarahMove>,
        bot: Player,
        rng: Random
    ): BarahMove {
        val ordered = orderMoves(state, legal)
        val deadline = System.currentTimeMillis() + 260L
        val scoredMoves = mutableListOf<Pair<BarahMove, Int>>()
        val depth = if (state.phase == BarahPhase.PLACEMENT) 1 else 2

        for (move in ordered) {
            val next = BarahTaniEngine.applyMove(state, move)
            val nextDepth = if (next.chainPieceIndex != null) depth else depth - 1
            val score = alphaBeta(
                state = next,
                depth = max(0, nextDepth),
                alpha = Int.MIN_VALUE / 2,
                beta = Int.MAX_VALUE / 2,
                maximizingFor = bot,
                deadline = deadline
            )
            scoredMoves.add(move to score)
            if (System.currentTimeMillis() > deadline) break
        }

        scoredMoves.sortByDescending { it.second }
        // Occasionally pick 2nd best move if close so Medium feels human & fair
        if (scoredMoves.size >= 2 && rng.nextFloat() < 0.22f) {
            val bestScore = scoredMoves[0].second
            val secondScore = scoredMoves[1].second
            if (bestScore < WIN_SCORE / 2 && bestScore - secondScore <= 90) {
                return scoredMoves[1].first
            }
        }
        return scoredMoves.firstOrNull()?.first ?: legal.first()
    }

    private fun chooseHardMove(
        state: BarahGameState,
        legal: List<BarahMove>,
        bot: Player,
        rng: Random
    ): BarahMove {
        val deadline = System.currentTimeMillis() + HARD_TIME_BUDGET_MS
        val ordered = orderMoves(state, legal)
        val maxDepth = if (state.phase == BarahPhase.PLACEMENT) 2 else 4

        var bestMove = ordered.first()
        var bestScore = Int.MIN_VALUE / 2

        // Iterative deepening for responsive hard AI
        for (depth in 1..maxDepth) {
            if (System.currentTimeMillis() > deadline) break
            var iterBestMove = bestMove
            var iterBestScore = Int.MIN_VALUE / 2
            var alpha = Int.MIN_VALUE / 2
            val beta = Int.MAX_VALUE / 2
            var completed = true

            val searchList = buildList {
                add(bestMove)
                for (m in ordered) if (m != bestMove) add(m)
            }

            for (move in searchList) {
                if (System.currentTimeMillis() > deadline) {
                    completed = false
                    break
                }
                val next = BarahTaniEngine.applyMove(state, move)
                // Extend slightly when a multi-jump chain is active
                val childDepth = if (next.chainPieceIndex != null) depth else depth - 1
                val score = alphaBeta(
                    state = next,
                    depth = max(0, childDepth),
                    alpha = alpha,
                    beta = beta,
                    maximizingFor = bot,
                    deadline = deadline
                )
                if (score > iterBestScore || (score == iterBestScore && rng.nextBoolean())) {
                    iterBestScore = score
                    iterBestMove = move
                }
                alpha = max(alpha, iterBestScore)
            }

            if (completed || depth == 1) {
                bestMove = iterBestMove
                bestScore = iterBestScore
                if (bestScore >= WIN_SCORE - 10) break
            }
        }
        return bestMove
    }

    private fun alphaBeta(
        state: BarahGameState,
        depth: Int,
        alpha: Int,
        beta: Int,
        maximizingFor: Player,
        deadline: Long
    ): Int {
        if (state.isGameOver) {
            return when (state.outcome) {
                GameOutcome.PLAYER_ONE_WIN -> if (maximizingFor == Player.ONE) WIN_SCORE - state.totalMoves else -WIN_SCORE + state.totalMoves
                GameOutcome.PLAYER_TWO_WIN -> if (maximizingFor == Player.TWO) WIN_SCORE - state.totalMoves else -WIN_SCORE + state.totalMoves
                GameOutcome.DRAW -> 0
                GameOutcome.ONGOING -> 0
            }
        }
        if (depth == 0 || System.currentTimeMillis() > deadline) {
            return evaluate(state, maximizingFor)
        }

        val legal = orderMoves(state, BarahTaniEngine.legalMoves(state))
        if (legal.isEmpty()) return evaluate(state, maximizingFor)

        val isMax = state.currentPlayer == maximizingFor
        var a = alpha
        var b = beta

        if (isMax) {
            var value = Int.MIN_VALUE / 2
            for (move in legal) {
                val next = BarahTaniEngine.applyMove(state, move)
                val nextDepth = if (next.chainPieceIndex != null && depth <= 2) depth else depth - 1
                value = max(value, alphaBeta(next, max(0, nextDepth), a, b, maximizingFor, deadline))
                a = max(a, value)
                if (a >= b || System.currentTimeMillis() > deadline) break
            }
            return value
        } else {
            var value = Int.MAX_VALUE / 2
            for (move in legal) {
                val next = BarahTaniEngine.applyMove(state, move)
                val nextDepth = if (next.chainPieceIndex != null && depth <= 2) depth else depth - 1
                value = min(value, alphaBeta(next, max(0, nextDepth), a, b, maximizingFor, deadline))
                b = min(b, value)
                if (a >= b || System.currentTimeMillis() > deadline) break
            }
            return value
        }
    }

    private fun orderMoves(state: BarahGameState, moves: List<BarahMove>): List<BarahMove> {
        if (moves.size <= 1) return moves
        return moves.sortedByDescending { move ->
            var priority = 0
            if (move.isCapture) {
                priority += 500
                // Prefer jumps that continue into another capture
                val nextBoard = state.board.toMutableList()
                nextBoard[move.from] = Player.NONE
                nextBoard[move.captured] = Player.NONE
                nextBoard[move.to] = state.currentPlayer
                if (state.rules.multiJumpEnabled) {
                    priority += BarahTaniEngine.capturesFrom(nextBoard, move.to, state.currentPlayer).size * 180
                }
            }
            val r = move.to / BarahTaniEngine.SIZE
            val c = move.to % BarahTaniEngine.SIZE
            // Diagonal hubs & center control are high-value intersections in Barah Tani
            if ((r + c) % 2 == 0) priority += 20
            priority += (4 - (abs(r - 2) + abs(c - 2))) * 8
            priority
        }
    }

    private fun evaluateQuick(state: BarahGameState, forPlayer: Player): Int {
        val myPieces = if (forPlayer == Player.ONE) state.p1TotalPieces else state.p2TotalPieces
        val oppPieces = if (forPlayer == Player.ONE) state.p2TotalPieces else state.p1TotalPieces
        val centerBonus = if (state.board[BarahTaniEngine.CENTER_INDEX] == forPlayer) 18 else 0
        return (myPieces - oppPieces) * 120 + centerBonus
    }

    private fun evaluate(state: BarahGameState, forPlayer: Player): Int {
        if (state.isGameOver) {
            return when (state.outcome) {
                GameOutcome.PLAYER_ONE_WIN -> if (forPlayer == Player.ONE) WIN_SCORE else -WIN_SCORE
                GameOutcome.PLAYER_TWO_WIN -> if (forPlayer == Player.TWO) WIN_SCORE else -WIN_SCORE
                else -> 0
            }
        }

        val opp = forPlayer.opponent()
        val myTotal = if (forPlayer == Player.ONE) state.p1TotalPieces else state.p2TotalPieces
        val oppTotal = if (forPlayer == Player.ONE) state.p2TotalPieces else state.p1TotalPieces
        var score = (myTotal - oppTotal) * 220

        var myPos = 0
        var oppPos = 0
        var myThreats = 0
        var oppThreats = 0
        var myMobility = 0
        var oppMobility = 0
        var myExposed = 0
        var oppExposed = 0

        for (i in 0 until BarahTaniEngine.TOTAL_NODES) {
            val owner = state.board[i]
            if (owner == Player.NONE) continue
            val r = i / BarahTaniEngine.SIZE
            val c = i % BarahTaniEngine.SIZE
            val isHub = (r + c) % 2 == 0
            val centerDist = abs(r - 2) + abs(c - 2)
            val posVal = (if (isHub) 16 else 6) + (4 - centerDist) * 7

            val capCount = BarahTaniEngine.capturesFrom(state.board, i, owner).size
            val stepCount = BarahTaniEngine.stepsFrom(state.board, i, owner).size

            // Exact vulnerability scan (checks if any enemy piece can jump over this piece)
            var isVulnerable = false
            val enemy = owner.opponent()
            for (n in BarahTaniEngine.neighbors[i]) {
                if (state.board[n] == enemy) {
                    val nr = n / BarahTaniEngine.SIZE
                    val nc = n % BarahTaniEngine.SIZE
                    val dr = r - nr
                    val dc = c - nc
                    val lr = r + dr
                    val lc = c + dc
                    if (lr in 0 until BarahTaniEngine.SIZE && lc in 0 until BarahTaniEngine.SIZE) {
                        val landIdx = lr * BarahTaniEngine.SIZE + lc
                        val isDiag = dr != 0 && dc != 0
                        if ((!isDiag || (nr + nc) % 2 == 0) && state.board[landIdx] == Player.NONE) {
                            isVulnerable = true
                            break
                        }
                    }
                }
            }

            if (owner == forPlayer) {
                myPos += posVal
                myThreats += capCount * 35
                myMobility += stepCount * 6
                if (isVulnerable) myExposed += 48
            } else {
                oppPos += posVal
                oppThreats += capCount * 35
                oppMobility += stepCount * 6
                if (isVulnerable) oppExposed += 48
            }
        }

        score += (myPos - oppPos)
        score += (myMobility - oppMobility)
        // Slight weight on own jump threats minus opponent jump threats
        score += (myThreats - oppThreats)
        score += (oppExposed - myExposed)

        if (state.chainPieceIndex != null) {
            score += if (state.currentPlayer == forPlayer) 95 else -95
        }

        return score
    }
}
