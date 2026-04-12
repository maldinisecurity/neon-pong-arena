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
  updatePlayerVelocity();
  leftPaddle.y += leftPaddle.vy * dt;
  clampPaddle(leftPaddle);

  const aiTarget = ball.y - PADDLE_H / 2;
  const aiSpeed = Math.min(560, AI_BASE_SPEED + (round - 1) * 18);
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
  updateHud();

  if (playerScore >= WIN_SCORE || aiScore >= WIN_SCORE) {
    endGame(playerScore >= WIN_SCORE);
    return;
  }

  stopBall();
  setMessage(playerWonPoint ? "You score. Tap Start for the next serve." : "AI scores. Tap Start to answer back.");
  setOverlay("Point Over", "Press Start or tap the arena for the next serve.");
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
