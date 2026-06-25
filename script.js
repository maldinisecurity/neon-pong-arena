const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const playerScoreEl = document.getElementById("player-score");
const aiScoreEl = document.getElementById("ai-score");
const roundEl = document.getElementById("round");
const paceEl = document.getElementById("pace");
const messageEl = document.getElementById("message");
const overlayEl = document.getElementById("overlay");
const overlayTitleEl = document.getElementById("overlay-title");
const overlayCopyEl = document.getElementById("overlay-copy");
const startBtn = document.getElementById("start-btn");
const pauseBtn = document.getElementById("pause-btn");
const resetBtn = document.getElementById("reset-btn");
const moveUpBtn = document.getElementById("move-up-btn");
const moveDownBtn = document.getElementById("move-down-btn");

const isEntryMenuOpen = () => document.body.classList.contains("entry-menu-open");

function injectEntryMenuStyles() {
  if (document.getElementById("entryMenuStyles")) {
    return;
  }

  const style = document.createElement("style");
  style.id = "entryMenuStyles";
  style.textContent = `
    body.entry-menu-open {
      overflow: hidden;
    }

    .entry-shell {
      position: fixed;
      inset: 0;
      z-index: 120;
      display: grid;
      place-items: center;
      padding: 16px;
      padding-top: max(16px, env(safe-area-inset-top));
      padding-right: max(16px, env(safe-area-inset-right));
      padding-bottom: max(16px, env(safe-area-inset-bottom));
      padding-left: max(16px, env(safe-area-inset-left));
      background: rgba(2, 8, 23, 0.54);
      backdrop-filter: blur(16px);
      opacity: 1;
      visibility: visible;
      transition: opacity 220ms ease, visibility 220ms ease;
    }

    .entry-shell.is-hidden {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }

    .entry-shell::before,
    .entry-shell::after {
      content: "";
      position: absolute;
      width: clamp(180px, 28vw, 320px);
      aspect-ratio: 1;
      border-radius: 50%;
      filter: blur(10px);
      opacity: 0.22;
      animation: entryFloat 7s ease-in-out infinite;
    }

    .entry-shell::before {
      top: 8%;
      left: 6%;
      background: radial-gradient(circle, var(--accent, #00c8ff), transparent 62%);
    }

    .entry-shell::after {
      right: 8%;
      bottom: 6%;
      animation-delay: -3s;
      background: radial-gradient(circle, rgba(255, 95, 162, 0.9), transparent 62%);
    }

    .entry-panel {
      position: relative;
      width: min(540px, 100%);
      padding: clamp(20px, 4vw, 30px);
      border-radius: 30px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: linear-gradient(180deg, rgba(14, 32, 53, 0.96), rgba(5, 18, 32, 0.96));
      box-shadow: 0 30px 80px rgba(2, 8, 23, 0.46);
      overflow: hidden;
      animation: entryRise 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .entry-panel::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 120px;
      background: radial-gradient(circle at top, rgba(255, 255, 255, 0.12), transparent 70%);
      pointer-events: none;
    }

    .entry-screen {
      position: relative;
      z-index: 1;
      display: none;
      gap: 14px;
    }

    .entry-screen.is-active {
      display: grid;
      animation: entryCopy 0.24s ease;
    }

    .entry-kicker {
      margin: 0;
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent, #00c8ff);
    }

    .entry-panel h2 {
      margin: 0;
      font-size: clamp(1.8rem, 4vw, 2.6rem);
      line-height: 1;
      color: var(--text, #e8f5ff);
    }

    .entry-copy {
      margin: 0;
      color: var(--muted, #a7c9de);
      font-weight: 700;
      line-height: 1.6;
    }

    .entry-guide {
      display: grid;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 18px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .entry-guide p {
      margin: 0;
      color: var(--muted, #a7c9de);
      font-weight: 600;
      line-height: 1.55;
    }

    .entry-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 8px;
    }

    .entry-actions button {
      flex: 1 1 180px;
    }

    .entry-secondary {
      background: transparent !important;
      color: var(--text, #e8f5ff) !important;
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: none !important;
    }

    @media (max-width: 480px) {
      .entry-panel {
        border-radius: 24px;
        padding: 18px;
      }

      .entry-actions button {
        flex-basis: 100%;
      }
    }

    @keyframes entryFloat {
      0%, 100% { transform: translateY(0px) scale(1); }
      50% { transform: translateY(-14px) scale(1.06); }
    }

    @keyframes entryRise {
      from { transform: translateY(24px) scale(0.98); opacity: 0; }
      to { transform: translateY(0) scale(1); opacity: 1; }
    }

    @keyframes entryCopy {
      from { transform: translateY(10px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
  `;
  document.head.append(style);
}

function createEntryMenu({ title, kicker, description, tutorial, onStart }) {
  injectEntryMenuStyles();

  const shell = document.createElement("section");
  shell.className = "entry-shell is-hidden";
  shell.hidden = true;
  shell.innerHTML = `
    <article class="entry-panel" aria-label="${title} start screen">
      <section class="entry-screen is-active" data-entry-screen="home">
        <p class="entry-kicker">${kicker}</p>
        <h2>${title}</h2>
        <p class="entry-copy">${description}</p>
        <div class="entry-actions">
          <button type="button" data-entry-start>Start New Game</button>
          <button type="button" class="entry-secondary" data-entry-tutorial>Tutorial / Help</button>
        </div>
      </section>
      <section class="entry-screen" data-entry-screen="tutorial" hidden>
        <p class="entry-kicker">Tutorial</p>
        <h2>How To Play</h2>
        <div class="entry-guide">${tutorial.map((item) => `<p>${item}</p>`).join("")}</div>
        <div class="entry-actions">
          <button type="button" class="entry-secondary" data-entry-back>Back</button>
          <button type="button" data-entry-start>Start Game</button>
        </div>
      </section>
    </article>
  `;
  document.body.append(shell);

  const screens = [...shell.querySelectorAll(".entry-screen")];

  const showScreen = (name) => {
    screens.forEach((screen) => {
      const active = screen.dataset.entryScreen === name;
      screen.hidden = !active;
      screen.classList.toggle("is-active", active);
    });
  };

  const close = () => {
    shell.classList.add("is-hidden");
    document.body.classList.remove("entry-menu-open");
    window.setTimeout(() => {
      shell.hidden = true;
    }, 220);
  };

  const open = (screen = "home") => {
    showScreen(screen);
    shell.hidden = false;
    document.body.classList.add("entry-menu-open");
    requestAnimationFrame(() => {
      shell.classList.remove("is-hidden");
    });
  };

  shell.querySelectorAll("[data-entry-start]").forEach((button) => {
    button.addEventListener("click", () => {
      onStart();
      close();
    });
  });
  shell.querySelector("[data-entry-tutorial]").addEventListener("click", () => {
    showScreen("tutorial");
  });
  shell.querySelector("[data-entry-back]").addEventListener("click", () => {
    showScreen("home");
  });

  open();
}

const COURT_W = canvas.width;
const COURT_H = canvas.height;
const WIN_SCORE = 7;
const PADDLE_W = 14;
const PADDLE_H = 96;
const BALL_R = 10;
const PLAYER_SPEED = 480;
const AI_BASE_SPEED = 350;
const BALL_BASE_SPEED = 360;
const MAX_DT = 1 / 30;

const leftPaddle = { x: 26, y: COURT_H / 2 - PADDLE_H / 2, vy: 0 };
const rightPaddle = { x: COURT_W - 40, y: COURT_H / 2 - PADDLE_H / 2, vy: 0 };

const ball = {
  x: COURT_W / 2,
  y: COURT_H / 2,
  vx: 0,
  vy: 0,
  speed: BALL_BASE_SPEED,
  trail: [],
};

let playerScore = 0;
let aiScore = 0;
let round = 1;
let running = false;
let paused = false;
let ended = false;
let awaitingServe = true;
let animationId = null;
let lastFrame = null;
let dragPointerId = null;
let rally = 0;
let powerOrb = null;
let playerBoostTimer = 0;

const keys = new Set();
const touchState = { up: false, down: false };

function setMessage(text) {
  messageEl.textContent = text;
}

function setOverlay(title, copy, hidden = false) {
  overlayTitleEl.textContent = title;
  overlayCopyEl.textContent = copy;
  overlayEl.classList.toggle("hidden", hidden);
}

function updateHud() {
  playerScoreEl.textContent = String(playerScore);
  aiScoreEl.textContent = String(aiScore);
  roundEl.textContent = String(round);
  paceEl.textContent = `${(ball.speed / BALL_BASE_SPEED).toFixed(1)}x`;
}

function resetBall(direction = 1) {
  ball.x = COURT_W / 2;
  ball.y = COURT_H / 2;
  ball.speed = Math.min(620, BALL_BASE_SPEED + (round - 1) * 20);
  ball.trail = [];

  const angle = (Math.random() * 0.8 - 0.4) * Math.PI;
  ball.vx = Math.cos(angle) * ball.speed * direction;
  ball.vy = Math.sin(angle) * ball.speed;
  awaitingServe = false;
  rally = 0;
  powerOrb = null;
  updateHud();
}

function stopBall() {
  ball.x = COURT_W / 2;
  ball.y = COURT_H / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.speed = BALL_BASE_SPEED;
  ball.trail = [];
  awaitingServe = true;
  updateHud();
}

function clampPaddle(paddle) {
  if (paddle.y < 0) paddle.y = 0;
  if (paddle.y + PADDLE_H > COURT_H) paddle.y = COURT_H - PADDLE_H;
}

function updatePlayerVelocity() {
  const movingUp = keys.has("w") || keys.has("W") || keys.has("ArrowUp") || touchState.up;
  const movingDown = keys.has("s") || keys.has("S") || keys.has("ArrowDown") || touchState.down;

  if (movingUp && !movingDown) {
    leftPaddle.vy = -PLAYER_SPEED;
  } else if (movingDown && !movingUp) {
    leftPaddle.vy = PLAYER_SPEED;
  } else {
    leftPaddle.vy = 0;
  }
}

function updatePaddles(dt) {
  playerBoostTimer = Math.max(0, playerBoostTimer - dt);
  updatePlayerVelocity();
  leftPaddle.y += leftPaddle.vy * dt;
  clampPaddle(leftPaddle);

  const aiTarget = ball.y - PADDLE_H / 2;
  const aiSpeed = Math.min(560, AI_BASE_SPEED + (round - 1) * 18) * (playerBoostTimer > 0 ? 0.74 : 1);
  const diff = aiTarget - rightPaddle.y;
  const react = Math.max(-aiSpeed, Math.min(aiSpeed, diff * 6.5));
  rightPaddle.y += react * dt;
  clampPaddle(rightPaddle);
}

function paddleBounce(paddle, isLeft) {
  const paddleCenter = paddle.y + PADDLE_H / 2;
  const impact = Math.max(-1, Math.min(1, (ball.y - paddleCenter) / (PADDLE_H / 2)));
  const angle = impact * (Math.PI / 3);
  const dir = isLeft ? 1 : -1;
  ball.speed = Math.min(700, ball.speed + 18);
  ball.vx = Math.cos(angle) * ball.speed * dir;
  ball.vy = Math.sin(angle) * ball.speed + paddle.vy * 0.18;
  rally += 1;
  if (rally >= 4 && !powerOrb) {
    powerOrb = {
      x: COURT_W / 2 + (Math.random() * 160 - 80),
      y: 76 + Math.random() * (COURT_H - 152),
      radius: 13,
      pulse: 0,
    };
  }
}

function checkWallCollision() {
  if (ball.y - BALL_R <= 0) {
    ball.y = BALL_R;
    ball.vy = Math.abs(ball.vy);
  }

  if (ball.y + BALL_R >= COURT_H) {
    ball.y = COURT_H - BALL_R;
    ball.vy = -Math.abs(ball.vy);
  }
}

function checkPaddleCollision() {
  const overlapsLeft =
    ball.x - BALL_R <= leftPaddle.x + PADDLE_W &&
    ball.x + BALL_R >= leftPaddle.x &&
    ball.y + BALL_R >= leftPaddle.y &&
    ball.y - BALL_R <= leftPaddle.y + PADDLE_H &&
    ball.vx < 0;

  if (overlapsLeft) {
    ball.x = leftPaddle.x + PADDLE_W + BALL_R;
    paddleBounce(leftPaddle, true);
    return;
  }

  const overlapsRight =
    ball.x + BALL_R >= rightPaddle.x &&
    ball.x - BALL_R <= rightPaddle.x + PADDLE_W &&
    ball.y + BALL_R >= rightPaddle.y &&
    ball.y - BALL_R <= rightPaddle.y + PADDLE_H &&
    ball.vx > 0;

  if (overlapsRight) {
    ball.x = rightPaddle.x - BALL_R;
    paddleBounce(rightPaddle, false);
  }
}

function scorePoint(playerWonPoint) {
  if (playerWonPoint) {
    playerScore += 1;
  } else {
    aiScore += 1;
  }
  round += 1;
  rally = 0;
  powerOrb = null;
  updateHud();

  if (playerScore >= WIN_SCORE || aiScore >= WIN_SCORE) {
    endGame(playerScore >= WIN_SCORE);
    return;
  }

  stopBall();
  setMessage(playerWonPoint ? "You score. Tap Start for the next serve." : "AI scores. Tap Start to answer back.");
  setOverlay("Point Over", "Press Start or tap the arena for the next serve.");
}

function checkPowerOrb(dt) {
  if (!powerOrb) {
    return;
  }
  powerOrb.pulse += dt * 5;
  if (Math.hypot(ball.x - powerOrb.x, ball.y - powerOrb.y) <= BALL_R + powerOrb.radius) {
    powerOrb = null;
    playerBoostTimer = 5;
    ball.speed = Math.min(740, ball.speed + 44);
    setMessage("Power rally. AI reaction slowed for five seconds.");
  }
}

function checkScore() {
  if (ball.x + BALL_R < 0) {
    scorePoint(false);
  } else if (ball.x - BALL_R > COURT_W) {
    scorePoint(true);
  }
}

function drawCenterLine() {
  ctx.strokeStyle = "#9ed8ff66";
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(COURT_W / 2, 0);
  ctx.lineTo(COURT_W / 2, COURT_H);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCrowdGlow() {
  const topGlow = ctx.createLinearGradient(0, 0, 0, 90);
  topGlow.addColorStop(0, "rgba(0, 200, 255, 0.14)");
  topGlow.addColorStop(1, "rgba(0, 200, 255, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, COURT_W, 90);
}

function drawPaddle(paddle, color) {
  ctx.fillStyle = color;
  ctx.fillRect(paddle.x, paddle.y, PADDLE_W, PADDLE_H);
}

function drawBall() {
  for (let i = 0; i < ball.trail.length; i += 1) {
    const part = ball.trail[i];
    const alpha = (i + 1) / ball.trail.length / 3;
    ctx.fillStyle = `rgba(168,247,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(part.x, part.y, BALL_R - 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const glow = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 2, ball.x, ball.y, 16);
  glow.addColorStop(0, "#ffffff");
  glow.addColorStop(0.4, "#a8f7ff");
  glow.addColorStop(1, "#00c8ff");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
}

function drawPowerOrb() {
  if (!powerOrb) {
    return;
  }
  const radius = powerOrb.radius + Math.sin(powerOrb.pulse) * 3;
  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = "rgba(251, 191, 36, 0.65)";
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(powerOrb.x, powerOrb.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawServeHint() {
  if (!awaitingServe || ended) {
    return;
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "700 22px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.fillText("Serve Ready", COURT_W / 2, COURT_H / 2 - 16);
  ctx.fillStyle = "rgba(231,245,255,0.75)";
  ctx.font = "600 14px Trebuchet MS";
  ctx.fillText("Press Start or tap the arena", COURT_W / 2, COURT_H / 2 + 14);
}

function draw() {
  ctx.clearRect(0, 0, COURT_W, COURT_H);
  drawCrowdGlow();
  drawCenterLine();
  drawPowerOrb();
  drawPaddle(leftPaddle, "#00e1ff");
  drawPaddle(rightPaddle, "#ff6fab");
  drawBall();
  drawServeHint();
}

function updateBall(dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 6) {
    ball.trail.shift();
  }

  checkWallCollision();
  checkPaddleCollision();
  checkPowerOrb(dt);
  checkScore();
}

function update(dt) {
  if (awaitingServe) {
    return;
  }
  updatePaddles(dt);
  updateBall(dt);
}

function loop(timestamp) {
  if (!running || paused) {
    return;
  }

  if (lastFrame == null) {
    lastFrame = timestamp;
  }

  const dt = Math.min(MAX_DT, (timestamp - lastFrame) / 1000);
  lastFrame = timestamp;

  update(dt);
  draw();
  animationId = requestAnimationFrame(loop);
}

function beginLoop() {
  if (animationId) {
    cancelAnimationFrame(animationId);
  }
  lastFrame = null;
  animationId = requestAnimationFrame(loop);
}

function startServe() {
  hideOverlay();
  setMessage("Game on. First to 7 wins.");
  resetBall(Math.random() > 0.5 ? 1 : -1);
}

function startGame() {
  if (ended) {
    resetGame();
  }

  if (!running) {
    running = true;
    paused = false;
    if (awaitingServe) {
      startServe();
    }
    beginLoop();
    return;
  }

  if (paused) {
    paused = false;
    hideOverlay();
    setMessage("Resumed.");
    beginLoop();
    return;
  }

  if (awaitingServe) {
    startServe();
  }
}

function hideOverlay() {
  overlayEl.classList.add("hidden");
}

function togglePause() {
  if (!running || ended) {
    return;
  }

  paused = !paused;
  if (paused) {
    setMessage("Paused.");
    setOverlay("Paused", "Press Pause again or hit Start to resume.");
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  } else {
    hideOverlay();
    setMessage("Resumed.");
    beginLoop();
  }
}

function resetGame() {
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  running = false;
  paused = false;
  ended = false;
  playerScore = 0;
  aiScore = 0;
  round = 1;
  keys.clear();
  touchState.up = false;
  touchState.down = false;
  rally = 0;
  powerOrb = null;
  playerBoostTimer = 0;

  leftPaddle.y = COURT_H / 2 - PADDLE_H / 2;
  leftPaddle.vy = 0;
  rightPaddle.y = COURT_H / 2 - PADDLE_H / 2;
  rightPaddle.vy = 0;

  stopBall();
  updateHud();
  draw();
  setMessage("Reset complete. Press Start.");
  setOverlay("Ready?", "Press Start or tap the arena to begin.");
}

function endGame(playerWon) {
  ended = true;
  running = false;
  paused = false;
  awaitingServe = true;
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  stopBall();
  setMessage(playerWon ? "You win the match. Press Reset to play again." : "AI wins. Press Reset and try again.");
  setOverlay(playerWon ? "Victory" : "Defeat", playerWon ? "You reached 7 first. Reset for a rematch." : "The AI reached 7 first. Reset and run it back.");
}

function setTouchDirection(direction, active) {
  touchState[direction] = active;
}

function setPlayerPaddleFromClientY(clientY) {
  const rect = canvas.getBoundingClientRect();
  const normalizedY = ((clientY - rect.top) / rect.height) * COURT_H;
  leftPaddle.y = normalizedY - PADDLE_H / 2;
  clampPaddle(leftPaddle);
}

function bindHoldButton(button, direction) {
  const onPress = (event) => {
    event.preventDefault();
    setTouchDirection(direction, true);
  };
  const onRelease = () => setTouchDirection(direction, false);

  button.addEventListener("pointerdown", onPress);
  button.addEventListener("pointerup", onRelease);
  button.addEventListener("pointerleave", onRelease);
  button.addEventListener("pointercancel", onRelease);
}

window.addEventListener("keydown", (event) => {
  if (isEntryMenuOpen()) {
    return;
  }
  if (["ArrowUp", "ArrowDown", " "].includes(event.key)) {
    event.preventDefault();
  }
  keys.add(event.key);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key);
});

window.addEventListener("blur", () => {
  keys.clear();
  touchState.up = false;
  touchState.down = false;
  dragPointerId = null;
});

canvas.addEventListener("pointerdown", (event) => {
  dragPointerId = event.pointerId;
  setPlayerPaddleFromClientY(event.clientY);
  if (canvas.setPointerCapture) {
    canvas.setPointerCapture(event.pointerId);
  }
  if (!running || paused || awaitingServe) {
    startGame();
  }
});

canvas.addEventListener("pointermove", (event) => {
  if (dragPointerId !== event.pointerId) {
    return;
  }
  setPlayerPaddleFromClientY(event.clientY);
});

canvas.addEventListener("pointerup", (event) => {
  if (dragPointerId !== event.pointerId) {
    return;
  }
  dragPointerId = null;
});

canvas.addEventListener("pointercancel", () => {
  dragPointerId = null;
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);
resetBtn.addEventListener("click", resetGame);

bindHoldButton(moveUpBtn, "up");
bindHoldButton(moveDownBtn, "down");

updateHud();
draw();
setOverlay("Ready?", "Press Start or tap the arena to begin.");
createEntryMenu({
  title: "Neon Pong Arena",
  kicker: "Arcade Duel",
  description: "Open with a clean serve, learn the paddle angles, and race the AI to seven points.",
  tutorial: [
    "Move your paddle with W/S, Arrow Up/Down, the touch buttons, or by dragging on the arena.",
    "Rebounds change angle based on where the ball hits the paddle, so aim your returns.",
    "Each point resets the serve. Press Start again or tap the arena to send the next ball.",
    "The first side to reach 7 points wins the match.",
  ],
  onStart: () => {
    resetGame();
    startGame();
  },
});
