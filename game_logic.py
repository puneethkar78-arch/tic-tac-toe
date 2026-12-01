"""Core Tic-Tac-Toe rules and adversarial-search computer player."""

from __future__ import annotations

import random
from typing import Iterable

Board = list[str]
WIN_LINES = (
    (0, 1, 2),
    (3, 4, 5),
    (6, 7, 8),
    (0, 3, 6),
    (1, 4, 7),
    (2, 5, 8),
    (0, 4, 8),
    (2, 4, 6),
)


def winning_line(board: Iterable[str]) -> tuple[str, tuple[int, int, int]] | None:
    cells = list(board)
    for line in WIN_LINES:
        first, second, third = line
        if cells[first] and cells[first] == cells[second] == cells[third]:
            return cells[first], line
    return None


def is_draw(board: Iterable[str]) -> bool:
    cells = list(board)
    return winning_line(cells) is None and all(cells)


def available_moves(board: Board) -> list[int]:
    return [index for index, mark in enumerate(board) if not mark]


def _minimax(
    board: Board,
    depth: int,
    maximizing: bool,
    bot: str,
    player: str,
    alpha: int,
    beta: int,
) -> int:
    result = winning_line(board)
    if result:
        return 10 + depth if result[0] == bot else depth - 10
    if is_draw(board) or depth == 0:
        return 0

    if maximizing:
        best = -float("inf")
        for index in available_moves(board):
            board[index] = bot
            best = max(best, _minimax(board, depth - 1, False, bot, player, alpha, beta))
            board[index] = ""
            alpha = max(alpha, best)
            if beta <= alpha:
                break
        return int(best)

    best = float("inf")
    for index in available_moves(board):
        board[index] = player
        best = min(best, _minimax(board, depth - 1, True, bot, player, alpha, beta))
        board[index] = ""
        beta = min(beta, best)
        if beta <= alpha:
            break
    return int(best)


def choose_move(board: Board, player: str, bot: str, difficulty: str) -> int:
    """Choose a legal move using random, depth-limited, or full search."""
    open_moves = available_moves(board)
    if not open_moves:
        raise ValueError("No legal moves remain")
    if difficulty == "easy":
        return random.choice(open_moves)
    if difficulty not in {"medium", "hard"}:
        raise ValueError("Unknown difficulty")

    depth = 2 if difficulty == "medium" else len(open_moves)
    best_score = -float("inf")
    best_moves: list[int] = []
    for index in open_moves:
        board[index] = bot
        score = _minimax(board, depth - 1, False, bot, player, -float("inf"), float("inf"))
        board[index] = ""
        if score > best_score:
            best_score = score
            best_moves = [index]
        elif score == best_score:
            best_moves.append(index)
    return random.choice(best_moves)
