from __future__ import annotations

import os
import secrets
import time
from typing import Any

from flask import Flask, jsonify, render_template, request, session

from game_logic import Board, available_moves, choose_move, is_draw, winning_line

app = Flask(__name__)
app.config["SECRET_KEY"] = secrets.token_hex(32)

EMPTY_BOARD: Board = [""] * 9
VALID_MARKS = {"X", "O"}
VALID_DIFFICULTIES = {"easy", "medium", "hard"}


def error_response(message: str, status: int = 400):
    return jsonify({"error": message}), status


def current_game() -> dict[str, Any] | None:
    return session.get("game")


def public_state(game: dict[str, Any]) -> dict[str, Any]:
    result = winning_line(game["board"])
    return {
        "board": game["board"],
        "player": game["player"],
        "bot": game["bot"],
        "difficulty": game["difficulty"],
        "turn": game["turn"],
        "game_over": game["game_over"],
        "winner": result[0] if result else None,
        "winning_line": list(result[1]) if result else [],
        "scores": game["scores"],
    }


def finish_game(game: dict[str, Any]) -> None:
    result = winning_line(game["board"])
    if result:
        game["game_over"] = True
        game["turn"] = None
        game["scores"]["player" if result[0] == game["player"] else "bot"] += 1
    elif is_draw(game["board"]):
        game["game_over"] = True
        game["turn"] = None
        game["scores"]["draw"] += 1


def make_game(player: str, difficulty: str, scores: dict[str, int] | None = None) -> dict[str, Any]:
    return {
        "board": EMPTY_BOARD.copy(),
        "player": player,
        "bot": "O" if player == "X" else "X",
        "difficulty": difficulty,
        "turn": "player" if player == "X" else "bot",
        "game_over": False,
        "scores": scores or {"player": 0, "bot": 0, "draw": 0},
    }


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/new_game")
def new_game():
    payload = request.get_json(silent=True) or {}
    player = payload.get("player", "X")
    difficulty = payload.get("difficulty", "easy")
    if player not in VALID_MARKS:
        return error_response("player must be X or O")
    if difficulty not in VALID_DIFFICULTIES:
        return error_response("difficulty must be easy, medium, or hard")

    previous = current_game()
    scores = previous.get("scores") if previous else None
    game = make_game(player, difficulty, scores)
    if game["turn"] == "bot":
        game["board"][choose_move(game["board"], game["player"], game["bot"], difficulty)] = game["bot"]
        game["turn"] = "player"
    session["game"] = game
    return jsonify(public_state(game))


@app.post("/api/move")
def move():
    game = current_game()
    if not game:
        return error_response("Start a new game first", 409)
    payload = request.get_json(silent=True) or {}
    index = payload.get("index")
    if not isinstance(index, int) or isinstance(index, bool) or index not in range(9):
        return error_response("index must be an integer from 0 to 8")
    if game["game_over"]:
        return error_response("This round is already over", 409)
    if game["turn"] != "player":
        return error_response("It is not your turn", 409)
    if game["board"][index]:
        return error_response("That cell is already occupied")

    game["board"][index] = game["player"]
    finish_game(game)
    if not game["game_over"]:
        game["turn"] = "bot"
        bot_index = choose_move(game["board"], game["player"], game["bot"], game["difficulty"])
        game["board"][bot_index] = game["bot"]
        finish_game(game)
        if not game["game_over"]:
            game["turn"] = "player"
    session.modified = True
    return jsonify(public_state(game))


@app.get("/api/state")
def state():
    game = current_game()
    if not game:
        return jsonify({"game": None})
    return jsonify(public_state(game))


if __name__ == "__main__":
    # Production-ready configuration
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_ENV") == "development"
    app.run(host=host, port=port, debug=debug)
