# Pop & Play Tic-Tac-Toe

A friendly Tic-Tac-Toe game with a Flask backend and a playful vanilla HTML/CSS/JavaScript frontend.

## Run locally

From this folder:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Open <http://127.0.0.1:5000> in your browser.

On macOS/Linux, activate the environment with `source .venv/bin/activate`.

## How the bot thinks

The bot explores possible future moves with Minimax. It treats its own wins as good outcomes and your wins as bad outcomes, then chooses the move with the best worst-case result. Alpha-Beta pruning skips branches that cannot improve the decision, which keeps the full Hard search quick without changing its answer.

- **Chill:** random legal moves.
- **Spicy:** Minimax limited to a small search depth.
- **Serious:** full Minimax with Alpha-Beta pruning and no avoidable losses.

Game state and scores are kept in the Flask session cookie, so each browser session has its own game.

