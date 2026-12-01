const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const thinkingEl = document.getElementById('thinking');
const setupModal = document.getElementById('setupModal');
const toastEl = document.getElementById('toast');
const soundToggleEl = document.getElementById('soundToggle');
let game = null;
let player = 'X';
let difficulty = 'easy';
let requestInFlight = false;
let previousBoardState = null; // Track previous board state to detect moves

function setStatus(title, detail) { statusEl.innerHTML = `${title}<small>${detail}</small>`; }

// Sound toggle handler
function initSoundToggle() {
  // Set initial icon state
  updateSoundToggleIcon();
  
  soundToggleEl.addEventListener('click', () => {
    const isEnabled = gameAudio.toggleSound();
    updateSoundToggleIcon();
    showToast(isEnabled ? 'Sound enabled 🔊' : 'Sound muted 🔇');
  });
}

function updateSoundToggleIcon() {
  if (gameAudio.soundsEnabled) {
    soundToggleEl.classList.remove('muted');
    soundToggleEl.setAttribute('aria-label', 'Mute sound');
    soundToggleEl.querySelector('.sound-icon').textContent = '🔊';
  } else {
    soundToggleEl.classList.add('muted');
    soundToggleEl.setAttribute('aria-label', 'Unmute sound');
    soundToggleEl.querySelector('.sound-icon').textContent = '🔇';
  }
}

/**
 * Detect moves between two board states and play appropriate sounds
 */
function detectAndPlayMoveSounds(oldBoard, newBoard) {
  if (!oldBoard) return; // Skip on first move
  
  // Find what changed
  for (let i = 0; i < newBoard.length; i++) {
    if (oldBoard[i] !== newBoard[i] && newBoard[i]) {
      // A move was made at position i
      gameAudio.playMoveSound();
      
      // Play appropriate placement sound
      if (newBoard[i] === 'X') {
        setTimeout(() => gameAudio.playXSound(), 80);
      } else if (newBoard[i] === 'O') {
        setTimeout(() => gameAudio.playOSound(), 80);
      }
      break; // Only play sounds for one move per state change
    }
  }
}

function render() {
  const board = game?.board || Array(9).fill('');
  boardEl.innerHTML = '';
  board.forEach((mark, index) => {
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.type = 'button';
    cell.role = 'gridcell';
    cell.disabled = Boolean(mark) || requestInFlight || !game || game.game_over || game.turn !== 'player';
    cell.setAttribute('aria-label', mark ? `Cell ${index + 1}, ${mark}` : `Cell ${index + 1}, empty`);
    cell.addEventListener('click', () => makeMove(index));
    if (mark) {
      const piece = document.createElement('span');
      piece.className = `piece ${mark.toLowerCase()}`;
      piece.textContent = mark === 'X' ? '✕' : '◯';
      cell.appendChild(piece);
    }
    if (game?.winning_line?.includes(index)) cell.classList.add('winner');
    boardEl.appendChild(cell);
  });
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function celebrate() {
  const colors = ['#ff8066', '#ffc857', '#42d6c5', '#f15485', '#fff7e8'];
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < 70; index += 1) {
    const piece = document.createElement('i');
    piece.className = 'confetto';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[index % colors.length];
    piece.style.setProperty('--fall', `${1.3 + Math.random() * 1.8}s`);
    piece.style.setProperty('--drift', `${-140 + Math.random() * 280}px`);
    fragment.appendChild(piece);
  }
  const confetti = document.getElementById('confetti');
  confetti.replaceChildren(fragment);
  setTimeout(() => confetti.replaceChildren(), 3400);
}

function applyState(nextGame) {
  game = nextGame;
  
  // Detect and play move sounds if board changed
  detectAndPlayMoveSounds(previousBoardState, game.board);
  previousBoardState = [...game.board]; // Store current board state for next comparison
  
  document.getElementById('playerLabel').textContent = `You (${game.player})`;
  document.getElementById('playerScore').textContent = game.scores.player;
  document.getElementById('botScore').textContent = game.scores.bot;
  document.getElementById('drawScore').textContent = game.scores.draw;
  render();
  if (!game.game_over) {
    setStatus(game.turn === 'player' ? 'Your turn!' : 'Bot is thinking...', `You are ${game.player}`);
    return;
  }
  
  // Game is over - play appropriate end game sound
  if (game.winner === game.player) {
    setStatus('You win! 🎉', 'That was a beautiful little victory.');
    celebrate();
    showToast('The bot is taking notes...');
    // Delay win sound slightly to let move sounds play first
    setTimeout(() => gameAudio.playWinSound(), 200);
  } else if (game.winner) {
    setStatus('Bot wins!', 'A suspiciously smug little victory.');
    showToast('Plot twist! Rematch?');
    // Delay lose sound slightly to let move sounds play first
    setTimeout(() => gameAudio.playLoseSound(), 200);
  } else {
    setStatus('A draw!', 'A tidy little tie. Nobody blinked.');
    showToast('The board remains undefeated.');
    // Delay draw sound slightly to let move sounds play first
    setTimeout(() => gameAudio.playDrawSound(), 200);
  }
}

async function api(path, options = {}) {
  const response = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Something went wrong');
  return body;
}

async function startRound() {
  requestInFlight = true;
  thinkingEl.classList.toggle('active', player === 'O');
  render();
  gameAudio.playRestartSound(); // Play restart sound
  previousBoardState = null; // Reset board state tracking
  try {
    const startedAt = performance.now();
    const result = await api('/api/new_game', { method: 'POST', body: JSON.stringify({ player, difficulty }) });
    const remaining = Math.max(0, 450 - (performance.now() - startedAt));
    await new Promise(resolve => setTimeout(resolve, remaining));
    applyState(result);
    setupModal.classList.add('hidden');
  } catch (error) {
    showToast(error.message);
  } finally {
    requestInFlight = false;
    thinkingEl.classList.remove('active');
    render();
  }
}

async function makeMove(index) {
  if (requestInFlight || !game || game.game_over || game.turn !== 'player') return;
  requestInFlight = true;
  thinkingEl.classList.add('active');
  setStatus('Your move landed!', 'The bot is cooking up a reply...');
  render();
  try {
    const startedAt = performance.now();
    const result = await api('/api/move', { method: 'POST', body: JSON.stringify({ index }) });
    const remaining = Math.max(0, 550 - (performance.now() - startedAt));
    await new Promise(resolve => setTimeout(resolve, remaining));
    applyState(result);
  } catch (error) {
    showToast(error.message);
  } finally {
    requestInFlight = false;
    thinkingEl.classList.remove('active');
    render();
  }
}

function selectOption(group, value) {
  document.querySelectorAll(`#${group} .choice`).forEach(button => {
    const selected = button.dataset.value === value;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', selected);
  });
}

document.querySelectorAll('#markChoices .choice').forEach(button => button.addEventListener('click', () => {
  player = button.dataset.value;
  selectOption('markChoices', player);
}));
document.querySelectorAll('#difficultyChoices .choice').forEach(button => button.addEventListener('click', () => {
  difficulty = button.dataset.value;
  selectOption('difficultyChoices', difficulty);
}));
document.getElementById('startGame').addEventListener('click', startRound);
document.getElementById('newRound').addEventListener('click', startRound);
document.getElementById('changeSetup').addEventListener('click', () => {
  setupModal.classList.remove('hidden');
  document.getElementById('startGame').focus();
});
document.getElementById('themeToggle').addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const dark = document.body.classList.contains('dark');
  document.querySelector('.theme-icon').textContent = dark ? '🌙' : '☀️';
  document.querySelector('.theme-text').textContent = dark ? 'Dark' : 'Light';
  document.getElementById('themeToggle').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
});

render();
initSoundToggle();
