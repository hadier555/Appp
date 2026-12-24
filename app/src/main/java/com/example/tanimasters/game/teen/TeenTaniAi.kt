package com.example.tanimasters.game.teen

import com.example.tanimasters.game.common.BotDifficulty
import com.example.tanimasters.game.common.GameOutcome
import com.example.tanimasters.game.common.Player
import kotlin.math.max
import kotlin.math.min
import kotlin.random.Random

/**
 * Intelligent Teen Tani AI with three authentic levels:
 * - EASY: Friendly beginner bot that occasionally takes wins or blocks, mostly casual legal moves.
 * - MEDIUM: Depth-3 alpha-beta minimax with occasional slight human-like imperfection.
 * - HARD: Depth-7 alpha-beta minimax with move ordering, fork creation & blocking, and time budget.
 */
object TeenTaniAi {

    private const val WIN_SCORE = 10_000
    private const val HARD_TIME_BUDGET_MS = 350L

    fun chooseMove(
        state: TeenGameState,
        difficulty: BotDifficulty,
        rng: Random = Random.Default
    ): TeenMove? {
        val legal = TeenTaniEngine.legalMoves(state)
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
        state: TeenGameState,
        legal: List<TeenMove>,
        bot: Player,
        rng: Random
    ): TeenMove {
        // 40% chance to spot an immediate win
        if (rng.nextFloat() < 0.40f) {
            val winMove = legal.firstOrNull {
                val next = TeenTaniEngine.applyMove(state, it)
                (bot == Player.ONE && next.outcome == GameOutcome.PLAYER_ONE_WIN) ||
                    (bot == Player.TWO && next.outcome == GameOutcome.PLAYER_TWO_WIN)
            }
            if (winMove != null) return winMove
        }
        // 25% chance to block opponent's immediate win
        if (rng.nextFloat() < 0.25f) {
            val blockTarget = immediateThreatSquare(state, bot.opponent())
            if (blockTarget != null) {
                val blocker = legal.firstOrNull { it.to == blockTarget }
                if (blocker != null) return blocker
            }
        }
        return legal[rng.nextInt(legal.size)]
    }

    private fun chooseMediumMove(
        state: TeenGameState,
        legal: List<TeenMove>,
        bot: Player,
        rng: Random
    ): TeenMove {
        val deadline = System.currentTimeMillis() + 220L
        val ordered = orderMoves(state, legal, bot)
        val scored = ordered.map { move ->
            val next = TeenTaniEngine.applyMove(state, move)
            move to alphaBeta(next, depth = 3, alpha = -WIN_SCORE * 2, beta = WIN_SCORE * 2, maximizingFor = bot, ply = 1, deadline = deadline)
        }.sortedByDescending { it.second }

        // Always take forced win on medium
        if (scored.isNotEmpty() && scored[0].second >= WIN_SCORE - 5) {
            return scored[0].first
        }
        if (scored.size >= 2 && rng.nextFloat() < 0.18f) {
            val gap = scored[0].second - scored[1].second
            if (gap <= 120) return scored[1].first
        }
        return scored.firstOrNull()?.first ?: legal.first()
    }

    private fun chooseHardMove(
        state: TeenGameState,
        legal: List<TeenMove>,
        bot: Player,
        rng: Random
    ): TeenMove {
        val deadline = System.currentTimeMillis() + HARD_TIME_BUDGET_MS
        val ordered = orderMoves(state, legal, bot)
        var bestMove = ordered.first()

        for (depth in 2..7) {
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
                val next = TeenTaniEngine.applyMove(state, move)
                val score = alphaBeta(
                    state = next,
                    depth = depth - 1,
                    alpha = alpha,
                    beta = beta,
                    maximizingFor = bot,
                    ply = 1,
                    deadline = deadline
                )
                if (score > iterBestScore || (score == iterBestScore && rng.nextFloat() < 0.25f)) {
                    iterBestScore = score
                    iterBestMove = move
                }
                alpha = max(alpha, iterBestScore)
            }

            if (completed || depth == 2) {
                bestMove = iterBestMove
                if (iterBestScore >= WIN_SCORE - 2) break
            }
        }
        return bestMove
    }

    private fun alphaBeta(
        state: TeenGameState,
        depth: Int,
        alpha: Int,
        beta: Int,
        maximizingFor: Player,
        ply: Int,
        deadline: Long
    ): Int {
        if (state.isGameOver) {
            return when (state.outcome) {
                GameOutcome.PLAYER_ONE_WIN -> if (maximizingFor == Player.ONE) WIN_SCORE - ply else -WIN_SCORE + ply
                GameOutcome.PLAYER_TWO_WIN -> if (maximizingFor == Player.TWO) WIN_SCORE - ply else -WIN_SCORE + ply
                GameOutcome.DRAW -> 0
                GameOutcome.ONGOING -> 0
            }
        }
        if (depth == 0 || System.currentTimeMillis() > deadline) {
            return evaluate(state, maximizingFor)
        }

        val legal = orderMoves(state, TeenTaniEngine.legalMoves(state), state.currentPlayer)
        if (legal.isEmpty()) return 0

        val isMax = state.currentPlayer == maximizingFor
        var a = alpha
        var b = beta

        if (isMax) {
            var value = Int.MIN_VALUE / 2
            for (move in legal) {
                val next = TeenTaniEngine.applyMove(state, move)
                value = max(value, alphaBeta(next, depth - 1, a, b, maximizingFor, ply + 1, deadline))
                a = max(a, value)
                if (a >= b || System.currentTimeMillis() > deadline) break
            }
            return value
        } else {
            var value = Int.MAX_VALUE / 2
            for (move in legal) {
                val next = TeenTaniEngine.applyMove(state, move)
                value = min(value, alphaBeta(next, depth - 1, a, b, maximizingFor, ply + 1, deadline))
                b = min(b, value)
                if (a >= b || System.currentTimeMillis() > deadline) break
            }
            return value
        }
    }

    private fun orderMoves(state: TeenGameState, moves: List<TeenMove>, player: Player): List<TeenMove> {
        if (moves.size <= 1) return moves
        return moves.sortedByDescending { move ->
            val next = TeenTaniEngine.applyMove(state, move)
            var p = 0
            if (next.outcome == GameOutcome.PLAYER_ONE_WIN && player == Player.ONE) p += 2000
            if (next.outcome == GameOutcome.PLAYER_TWO_WIN && player == Player.TWO) p += 2000
            if (move.to == TeenTaniEngine.CENTER_INDEX) p += 120
            else if (move.to % 2 == 0) p += 40
            p
        }
    }

    private fun immediateThreatSquare(state: TeenGameState, player: Player): Int? {
        for (line in TeenTaniEngine.winningLinesFor(state.rules.boardVariant)) {
            val owners = line.map { state.board[it] }
            if (owners.count { it == player } == 2 && owners.count { it == Player.NONE } == 1) {
                return line[owners.indexOf(Player.NONE)]
            }
        }
        return null
    }

    private fun evaluate(state: TeenGameState, forPlayer: Player): Int {
        val opp = forPlayer.opponent()
        val lines = TeenTaniEngine.winningLinesFor(state.rules.boardVariant)
        var score = 0

        if (state.board[TeenTaniEngine.CENTER_INDEX] == forPlayer) score += 65
        else if (state.board[TeenTaniEngine.CENTER_INDEX] == opp) score -= 65

        var myTwo = 0
        var oppTwo = 0
        for (line in lines) {
            val myCount = line.count { state.board[it] == forPlayer }
            val oppCount = line.count { state.board[it] == opp }
            if (myCount == 2 && oppCount == 0) {
                myTwo++
                score += 110
            } else if (oppCount == 2 && myCount == 0) {
                oppTwo++
                score -= 115
            } else if (myCount == 1 && oppCount == 0) {
                score += 18
            } else if (oppCount == 1 && myCount == 0) {
                score -= 18
            }
        }
        // Fork threats (two simultaneous winning lines)
        if (myTwo >= 2) score += 160
        if (oppTwo >= 2) score -= 170

        return score
    }
}
