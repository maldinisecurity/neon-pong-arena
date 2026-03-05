const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const playerScoreEl = document.getElementById("player-score");
const aiScoreEl = document.getElementById("ai-score");
const roundEl = document.getElementById("round");
const messageEl = document.getElementById("message");
const startBtn = document.getElementById("start-btn");
const pauseBtn = document.getElementById("pause-btn");
const resetBtn = document.getElementById("reset-btn");

const WIN_SCORE = 7;
const PADDLE_W = 14;
const PADDLE_H = 96;
const BALL_R = 10;

const leftPaddle = { x: 26, y: canvas.height / 2 - PADDLE_H / 2, vy: 0, speed: 7 };
const rightPaddle = { x: canvas.width - 40, y: canvas.height / 2 - PADDLE_H / 2, vy: 0, speed: 6.1 };

const ball = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  vx: 0,
  vy: 0,
  speed: 6.2,
};

let playerScore = 0;
let aiScore = 0;
let round = 1;
let running = false;
let paused = false;
let animationId = null;

const keys = new Set();

function setMessage(text) {
  messageEl.textContent = text;
}

function updateHud() {
  playerScoreEl.textContent = String(playerScore);
  aiScoreEl.textContent = String(aiScore);
  roundEl.textContent = String(round);
}

function resetBall(direction = 1) {
  ball.x = canvas.width / 2;
  ball.y = canvas.height / 2;
  ball.speed = Math.min(11, 6.2 + (round - 1) * 0.4);

  const angle = (Math.random() * 0.8 - 0.4) * Math.PI;
  ball.vx = Math.cos(angle) * ball.speed * direction;
  ball.vy = Math.sin(angle) * ball.speed;
}

function clampPaddle(paddle) {
  if (paddle.y < 0) paddle.y = 0;
  if (paddle.y + PADDLE_H > canvas.height) paddle.y = canvas.height - PADDLE_H;
}

function handleInput() {
  if (keys.has("w") || keys.has("ArrowUp")) {
    leftPaddle.vy = -leftPaddle.speed;
  } else if (keys.has("s") || keys.has("ArrowDown")) {
    leftPaddle.vy = leftPaddle.speed;
  } else {
    leftPaddle.vy = 0;
  }
}

function updatePaddles() {
  leftPaddle.y += leftPaddle.vy;
  clampPaddle(leftPaddle);

  const aiTarget = ball.y - PADDLE_H / 2;
  const diff = aiTarget - rightPaddle.y;
  const react = Math.max(-rightPaddle.speed, Math.min(rightPaddle.speed, diff * 0.08));
  rightPaddle.y += react;
  clampPaddle(rightPaddle);
}

function paddleBounce(paddle, isLeft) {
  const paddleCenter = paddle.y + PADDLE_H / 2;
  const impact = (ball.y - paddleCenter) / (PADDLE_H / 2);
  const angle = impact * (Math.PI / 3);
  const dir = isLeft ? 1 : -1;
  ball.speed = Math.min(12, ball.speed + 0.25);
  ball.vx = Math.cos(angle) * ball.speed * dir;
  ball.vy = Math.sin(angle) * ball.speed;
}

function checkCollisions() {
  if (ball.y - BALL_R <= 0 || ball.y + BALL_R >= canvas.height) {
    ball.vy *= -1;
  }

  if (
    ball.x - BALL_R <= leftPaddle.x + PADDLE_W &&
    ball.y >= leftPaddle.y &&
    ball.y <= leftPaddle.y + PADDLE_H &&
    ball.vx < 0
  ) {
    ball.x = leftPaddle.x + PADDLE_W + BALL_R;
    paddleBounce(leftPaddle, true);
  }

  if (
    ball.x + BALL_R >= rightPaddle.x &&
    ball.y >= rightPaddle.y &&
    ball.y <= rightPaddle.y + PADDLE_H &&
    ball.vx > 0
  ) {
    ball.x = rightPaddle.x - BALL_R;
    paddleBounce(rightPaddle, false);
  }
}

function checkScore() {
  if (ball.x + BALL_R < 0) {
    aiScore += 1;
    round += 1;
    updateHud();
    if (aiScore >= WIN_SCORE) return endGame(false);
    setMessage("AI scores. Next serve.");
    resetBall(-1);
  }

  if (ball.x - BALL_R > canvas.width) {
    playerScore += 1;
    round += 1;
    updateHud();
    if (playerScore >= WIN_SCORE) return endGame(true);
    setMessage("You score. Keep pressure on.");
    resetBall(1);
  }
}

function drawCenterLine() {
  ctx.strokeStyle = "#9ed8ff66";
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPaddle(paddle, color) {
  ctx.fillStyle = color;
  ctx.fillRect(paddle.x, paddle.y, PADDLE_W, PADDLE_H);
}

function drawBall() {
  const glow = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 2, ball.x, ball.y, 16);
  glow.addColorStop(0, "#ffffff");
  glow.addColorStop(0.4, "#a8f7ff");
  glow.addColorStop(1, "#00c8ff");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawCenterLine();
  drawPaddle(leftPaddle, "#00e1ff");
  drawPaddle(rightPaddle, "#ff6fab");
  drawBall();
}

function update() {
  handleInput();
  updatePaddles();

  ball.x += ball.vx;
  ball.y += ball.vy;

  checkCollisions();
  checkScore();
}

function loop() {
  if (!running || paused) return;
  update();
  draw();
  animationId = requestAnimationFrame(loop);
}

function startGame() {
  if (!running) {
    running = true;
    paused = false;
    setMessage("Game on. First to 7 wins.");
    resetBall(Math.random() > 0.5 ? 1 : -1);
    draw();
    loop();
    return;
  }

  if (paused) {
    paused = false;
    setMessage("Resumed.");
    loop();
  }
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  if (paused) {
    setMessage("Paused.");
    if (animationId) cancelAnimationFrame(animationId);
  } else {
    setMessage("Resumed.");
    loop();
  }
}

function resetGame() {
  if (animationId) cancelAnimationFrame(animationId);
  running = false;
  paused = false;
  playerScore = 0;
  aiScore = 0;
  round = 1;

  leftPaddle.y = canvas.height / 2 - PADDLE_H / 2;
  leftPaddle.vy = 0;
  rightPaddle.y = canvas.height / 2 - PADDLE_H / 2;

  ball.x = canvas.width / 2;
  ball.y = canvas.height / 2;
  ball.vx = 0;
  ball.vy = 0;

  updateHud();
  draw();
  setMessage("Reset complete. Press Start.");
}

function endGame(playerWon) {
  running = false;
  paused = false;
  if (animationId) cancelAnimationFrame(animationId);
  setMessage(playerWon ? "You win the match. Press Reset to play again." : "AI wins. Press Reset and try again.");
}

window.addEventListener("keydown", (event) => {
  keys.add(event.key);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key);
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);
resetBtn.addEventListener("click", resetGame);

updateHud();
draw();
