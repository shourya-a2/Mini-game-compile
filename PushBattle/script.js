/**
 * Push Battle - Pixel Art Sumo Game
 * Answer questions between rounds to power up!
 */

// ===== CONFIGURATION =====
const CONFIG = {
  // Match settings
  matchDuration: 60,
  roundsToWin: 2,
  
  // Lives system
  startingLives: 3,
  respawnInvincibilityTime: 1500, // ms
  
  // Arena
  arenaRadius: 0.4,
  dangerZoneThreshold: 0.75,
  
  // Player physics (tweaked for longer matches)
  playerRadius: 20,
  turnSpeed: 4,
  maxSpeed: 6, // Reduced from 8
  friction: 0.92, // Increased from 0.96 (stops faster)
  bumpForce: 10, // Reduced from 12
  bumpCooldown: 600, // Reduced from 800
  baseMass: 1.5, // Increased base mass
  
  // Collision (tweaked)
  pushStrength: 0.8, // Reduced from 1.2
  collisionBounciness: 0.6, // Reduced from 0.8
  
  // Stamina system
  maxStamina: 100,
  bumpStaminaCost: 35,
  staminaRegenRate: 25, // per second
  
  // Power-ups
  speedMultiplier: 1.4,
  massMultiplier: 0.6,
  superBumpForce: 20, // Reduced from 25
  
  // Intermission
  intermissionQuestions: 3,
  
  // Obstacles
  obstacleCount: 3,
  obstacleMinRadius: 15,
  obstacleMaxRadius: 25,
};

// ===== BOT CONFIGURATION =====
const BOT_CONFIG = {
  easy: {
    turnSpeedScale: 0.5,
    aimNoise: 0.8,
    bumpDistance: 80,
    bumpAngleTolerance: 0.6,
    reactionCooldown: 1200,
    bumpChance: 0.5,
  },
  normal: {
    turnSpeedScale: 0.75,
    aimNoise: 0.4,
    bumpDistance: 100,
    bumpAngleTolerance: 0.4,
    reactionCooldown: 800,
    bumpChance: 0.65,
  },
  spicy: {
    turnSpeedScale: 1.0,
    aimNoise: 0.2,
    bumpDistance: 120,
    bumpAngleTolerance: 0.25,
    reactionCooldown: 500,
    bumpChance: 0.8,
  },
};

// ===== PIXEL SPRITES =====
const PLAYER_SPRITE = [
  [0,0,2,2,2,2,2,2,0,0],
  [0,2,4,4,1,1,1,1,2,0],
  [2,4,1,1,1,1,1,1,1,2],
  [2,1,1,3,1,1,3,1,1,2],
  [2,1,1,1,1,1,1,1,1,2],
  [2,1,1,1,1,1,1,1,1,2],
  [2,1,1,1,1,1,1,1,1,2],
  [2,1,1,1,1,1,1,1,1,2],
  [0,2,1,1,1,1,1,1,2,0],
  [0,0,2,2,2,2,2,2,0,0],
];

const BOT_SPRITE = [
  [0,0,2,2,2,2,2,2,0,0],
  [0,2,1,1,1,1,1,1,2,0],
  [2,1,1,1,1,1,1,1,1,2],
  [2,1,3,3,1,1,3,3,1,2],
  [2,1,3,3,1,1,3,3,1,2],
  [2,1,1,1,1,1,1,1,1,2],
  [2,1,1,4,4,4,4,1,1,2],
  [2,1,1,1,1,1,1,1,1,2],
  [0,2,1,1,1,1,1,1,2,0],
  [0,0,2,2,2,2,2,2,0,0],
];

// ===== OBSTACLE SPRITE =====
const OBSTACLE_SPRITE = [
  [0,2,2,2,2,0],
  [2,1,1,1,1,2],
  [2,1,3,3,1,2],
  [2,1,3,3,1,2],
  [2,1,1,1,1,2],
  [0,2,2,2,2,0],
];

// ===== GAME STATE =====
let state = {
  screen: 'start',
  matchActive: false,
  paused: false,
  
  // Bot settings
  botDifficulty: 'normal',
  
  // Intermission (between rounds)
  intermissionRound: 0,
  powerCharges: 0,
  
  // Power-ups earned
  hasSpeed: false,
  hasMass: false,
  hasSuperBump: false,
  superBumpUsed: false,
  
  // Time
  timeRemaining: CONFIG.matchDuration,
  deltaTime: 0,
  lastTime: 0,
  
  // Scores (rounds won)
  p1Score: 0,
  p2Score: 0,
  
  // Round tracking
  currentRound: 0,
  
  // Players
  players: [
    { // Player
      x: 0, y: 0,
      vx: 0, vy: 0,
      angle: 0,
      radius: CONFIG.playerRadius,
      bumpReady: true,
      lastBump: 0,
      alive: true,
      mass: CONFIG.baseMass,
      speedMult: 1,
      lives: CONFIG.startingLives,
      stamina: CONFIG.maxStamina,
      invincible: false,
      invincibleUntil: 0,
    },
    { // Bot
      x: 0, y: 0,
      vx: 0, vy: 0,
      angle: Math.PI,
      radius: CONFIG.playerRadius,
      bumpReady: true,
      lastBump: 0,
      alive: true,
      mass: CONFIG.baseMass,
      speedMult: 1,
      lives: CONFIG.startingLives,
      stamina: CONFIG.maxStamina,
      invincible: false,
      invincibleUntil: 0,
    },
  ],
  
  // Bot AI
  bot: {
    lastActionTime: 0,
  },
  
  // Arena
  arena: {
    x: 0, y: 0,
    radius: 0,
    baseRadius: 0,
  },
  
  // Obstacles
  obstacles: [],
  
  // Input
  keys: {},
  
  // Effects
  particles: [],
  
  // Current question
  currentQuestion: null,
  
  // Intervals
  gameLoop: null,
  timerInterval: null,
};

// ===== DOM ELEMENTS =====
const DOM = {
  // Screens
  startScreen: document.getElementById('start-screen'),
  intermissionScreen: document.getElementById('training-screen'),
  powerupScreen: document.getElementById('powerup-screen'),
  gameScreen: document.getElementById('game-screen'),
  endScreen: document.getElementById('end-screen'),
  
  // Start
  startBtn: document.getElementById('start-btn'),
  difficultyRadios: document.querySelectorAll('input[name="bot-diff"]'),
  
  // Intermission
  intermissionCurrent: document.getElementById('training-current'),
  intermissionQuestion: document.getElementById('training-question'),
  intermissionOptions: document.getElementById('training-options'),
  intermissionFeedback: document.getElementById('training-feedback'),
  intermissionResult: document.getElementById('training-result'),
  intermissionFact: document.getElementById('training-fact'),
  chargeSlots: [
    document.getElementById('charge-1'),
    document.getElementById('charge-2'),
    document.getElementById('charge-3'),
  ],
  
  // Power-up
  powerupList: document.getElementById('powerup-list'),
  fightBtn: document.getElementById('fight-btn'),
  
  // Game
  canvas: document.getElementById('game-canvas'),
  canvasWrapper: document.getElementById('canvas-wrapper'),
  ctx: null,
  timer: document.getElementById('timer'),
  p1Score: document.getElementById('p1-score'),
  p2Score: document.getElementById('p2-score'),
  p1Lives: document.getElementById('p1-lives'),
  p2Lives: document.getElementById('p2-lives'),
  powerBar: document.getElementById('power-bar'),
  superIndicator: document.getElementById('super-indicator'),
  actionFeedback: document.getElementById('action-feedback'),
  feedbackText: document.getElementById('feedback-text'),
  roundMessage: document.getElementById('round-message'),
  roundText: document.getElementById('round-text'),
  
  // End
  winnerText: document.getElementById('winner-text'),
  endReason: document.getElementById('end-reason'),
  p1FinalScore: document.getElementById('p1-final-score'),
  p2FinalScore: document.getElementById('p2-final-score'),
  restartBtn: document.getElementById('restart-btn'),
  
  // Confetti
  confettiContainer: document.getElementById('confetti-container'),
};

// ===== UTILITY FUNCTIONS =====

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min, max) {
  return Math.random() * (max - min) + min;
}

function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function distance(x1, y1, x2, y2) {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

function normalizeAngle(angle) {
  while (angle < 0) angle += Math.PI * 2;
  while (angle >= Math.PI * 2) angle -= Math.PI * 2;
  return angle;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// ===== MULTIPLICATION FACT GENERATOR =====
function generateMultiplicationFact() {
  const a = randInt(2, 9);
  const b = randInt(2, 9);
  const correct = a * b;
  
  let wrong;
  do {
    const offset = randChoice([-9, -8, -7, -5, -3, -2, -1, 1, 2, 3, 5, 7, 8, 9]);
    wrong = correct + offset;
  } while (wrong === correct || wrong < 4 || wrong > 81);
  
  return {
    q: `${a} x ${b} = ?`,
    a: String(correct),
    wrong: String(wrong),
    factA: a,
    factB: b,
  };
}

// ===== SCREEN MANAGEMENT =====

function showScreen(screenId) {
  state.screen = screenId;
  DOM.startScreen.classList.remove('active');
  DOM.intermissionScreen.classList.remove('active');
  DOM.powerupScreen.classList.remove('active');
  DOM.gameScreen.classList.remove('active');
  DOM.endScreen.classList.remove('active');
  
  if (screenId === 'start') DOM.startScreen.classList.add('active');
  else if (screenId === 'intermission') DOM.intermissionScreen.classList.add('active');
  else if (screenId === 'powerup') DOM.powerupScreen.classList.add('active');
  else if (screenId === 'game') DOM.gameScreen.classList.add('active');
  else if (screenId === 'end') DOM.endScreen.classList.add('active');
}

// ===== CANVAS SETUP =====

function setupCanvas() {
  DOM.ctx = DOM.canvas.getContext('2d');
  DOM.ctx.imageSmoothingEnabled = false;
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  const wrapper = DOM.canvasWrapper;
  const size = Math.min(wrapper.clientWidth, wrapper.clientHeight, 500);
  DOM.canvas.width = size;
  DOM.canvas.height = size;
  
  state.arena.x = size / 2;
  state.arena.y = size / 2;
  state.arena.baseRadius = size * CONFIG.arenaRadius;
  state.arena.radius = state.arena.baseRadius;
  
  if (DOM.ctx) {
    DOM.ctx.imageSmoothingEnabled = false;
  }
}

// ===== OBSTACLE GENERATION =====

function generateObstacles() {
  state.obstacles = [];
  const arena = state.arena;
  const safeZone = arena.radius * 0.3; // Don't place obstacles near spawn points
  
  for (let i = 0; i < CONFIG.obstacleCount; i++) {
    let attempts = 0;
    let validPosition = false;
    let obs = null;
    
    while (!validPosition && attempts < 50) {
      attempts++;
      
      // Random position within arena (but not too close to edge)
      const angle = Math.random() * Math.PI * 2;
      const dist = randFloat(safeZone, arena.radius * 0.7);
      const x = arena.x + Math.cos(angle) * dist;
      const y = arena.y + Math.sin(angle) * dist;
      const radius = randInt(CONFIG.obstacleMinRadius, CONFIG.obstacleMaxRadius);
      
      obs = { x, y, radius };
      
      // Check if it overlaps with other obstacles
      validPosition = true;
      for (const existing of state.obstacles) {
        if (distance(x, y, existing.x, existing.y) < radius + existing.radius + 20) {
          validPosition = false;
          break;
        }
      }
      
      // Check if it's too close to player spawn points
      const spawnOffset = arena.radius * 0.5;
      if (distance(x, y, arena.x - spawnOffset, arena.y) < radius + CONFIG.playerRadius + 30 ||
          distance(x, y, arena.x + spawnOffset, arena.y) < radius + CONFIG.playerRadius + 30) {
        validPosition = false;
      }
    }
    
    if (obs && validPosition) {
      state.obstacles.push(obs);
    }
  }
}

// ===== GAME START =====

function startMatch() {
  const selectedDiff = document.querySelector('input[name="bot-diff"]:checked');
  state.botDifficulty = selectedDiff ? selectedDiff.value : 'normal';
  
  state.p1Score = 0;
  state.p2Score = 0;
  state.currentRound = 0;
  updateScoreDisplay();
  
  state.hasSpeed = false;
  state.hasMass = false;
  state.hasSuperBump = false;
  state.superBumpUsed = false;
  state.powerCharges = 0;
  
  startRound();
}

// ===== INTERMISSION (Between Rounds) =====

function startIntermission() {
  state.intermissionRound = 0;
  state.powerCharges = 0;
  
  DOM.chargeSlots.forEach(slot => slot.classList.remove('filled'));
  
  showScreen('intermission');
  showIntermissionQuestion();
}

function showIntermissionQuestion() {
  state.intermissionRound++;
  DOM.intermissionCurrent.textContent = state.intermissionRound;
  
  const q = generateMultiplicationFact();
  state.currentQuestion = q;
  
  DOM.intermissionQuestion.textContent = q.q;
  DOM.intermissionFeedback.classList.add('hidden');
  
  const options = shuffle([q.a, q.wrong]);
  DOM.intermissionOptions.innerHTML = '';
  
  options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleIntermissionAnswer(opt === q.a));
    DOM.intermissionOptions.appendChild(btn);
  });
}

function handleIntermissionAnswer(isCorrect) {
  const buttons = DOM.intermissionOptions.querySelectorAll('.option-btn');
  buttons.forEach((btn) => {
    btn.disabled = true;
    if (btn.textContent === state.currentQuestion.a) {
      btn.classList.add('correct');
    } else {
      btn.classList.add('incorrect');
    }
  });
  
  if (isCorrect) {
    state.powerCharges++;
    DOM.chargeSlots[state.powerCharges - 1].classList.add('filled');
  }
  
  const q = state.currentQuestion;
  DOM.intermissionResult.textContent = isCorrect ? 'CORRECT!' : 'WRONG!';
  DOM.intermissionFact.textContent = `${q.factA} x ${q.factB} = ${q.a}`;
  DOM.intermissionFeedback.classList.remove('hidden', 'correct', 'wrong');
  DOM.intermissionFeedback.classList.add(isCorrect ? 'correct' : 'wrong');
  
  setTimeout(() => {
    if (state.intermissionRound < CONFIG.intermissionQuestions) {
      showIntermissionQuestion();
    } else {
      showPowerUps();
    }
  }, 1200);
}

// ===== POWER-UP SCREEN =====

function showPowerUps() {
  state.hasSpeed = state.powerCharges >= 1;
  state.hasMass = state.powerCharges >= 2;
  state.hasSuperBump = state.powerCharges >= 3;
  state.superBumpUsed = false;
  
  const powers = [
    { name: 'SPEED UP', desc: 'MOVE 40% FASTER', active: state.hasSpeed },
    { name: 'HEAVYWEIGHT', desc: 'HARDER TO PUSH', active: state.hasMass },
    { name: 'SUPER BUMP', desc: 'PRESS SPACE FOR MEGA HIT', active: state.hasSuperBump },
  ];
  
  DOM.powerupList.innerHTML = '';
  powers.forEach((p, i) => {
    const div = document.createElement('div');
    div.className = 'powerup-item ' + (p.active ? 'active' : 'inactive');
    div.innerHTML = `
      <div class="powerup-name">${i + 1}. ${p.name}</div>
      <div class="powerup-desc">${p.active ? p.desc : 'NOT EARNED'}</div>
    `;
    DOM.powerupList.appendChild(div);
  });
  
  showScreen('powerup');
}

function startBattle() {
  showScreen('game');
  
  state.players[0].speedMult = state.hasSpeed ? CONFIG.speedMultiplier : 1;
  state.players[0].mass = state.hasMass ? CONFIG.baseMass * CONFIG.massMultiplier : CONFIG.baseMass;
  
  updateSuperIndicator();
  startRound();
}

function updateSuperIndicator() {
  if (state.hasSuperBump && !state.superBumpUsed) {
    DOM.superIndicator.textContent = 'READY';
    DOM.superIndicator.classList.add('ready');
    DOM.superIndicator.classList.remove('used');
  } else if (state.hasSuperBump && state.superBumpUsed) {
    DOM.superIndicator.textContent = 'USED';
    DOM.superIndicator.classList.remove('ready');
    DOM.superIndicator.classList.add('used');
  } else {
    DOM.superIndicator.textContent = 'NONE';
    DOM.superIndicator.classList.remove('ready', 'used');
  }
}

function startRound() {
  state.currentRound++;
  state.matchActive = true;
  state.paused = false;
  state.timeRemaining = CONFIG.matchDuration;
  state.lastTime = performance.now();
  
  state.arena.radius = state.arena.baseRadius;
  
  // Generate new obstacles for this round
  generateObstacles();
  
  resetPlayers();
  updateSuperIndicator();
  
  showScreen('game');
  
  DOM.timer.textContent = state.timeRemaining;
  DOM.timer.classList.remove('warning');
  
  updateLivesDisplay();
  
  showRoundMessage(`ROUND ${state.currentRound}`);
  
  startTimers();
  
  if (state.gameLoop) cancelAnimationFrame(state.gameLoop);
  state.gameLoop = requestAnimationFrame(gameLoop);
}

function resetPlayers() {
  const cx = state.arena.x;
  const cy = state.arena.y;
  const offset = state.arena.radius * 0.5;
  
  // Player on left
  state.players[0].x = cx - offset;
  state.players[0].y = cy;
  state.players[0].vx = 0;
  state.players[0].vy = 0;
  state.players[0].angle = 0;
  state.players[0].radius = CONFIG.playerRadius;
  state.players[0].bumpReady = true;
  state.players[0].alive = true;
  state.players[0].lives = CONFIG.startingLives;
  state.players[0].stamina = CONFIG.maxStamina;
  state.players[0].invincible = false;
  
  // Bot on right
  state.players[1].x = cx + offset;
  state.players[1].y = cy;
  state.players[1].vx = 0;
  state.players[1].vy = 0;
  state.players[1].angle = Math.PI;
  state.players[1].radius = CONFIG.playerRadius;
  state.players[1].bumpReady = true;
  state.players[1].alive = true;
  state.players[1].mass = CONFIG.baseMass;
  state.players[1].speedMult = 1;
  state.players[1].lives = CONFIG.startingLives;
  state.players[1].stamina = CONFIG.maxStamina;
  state.players[1].invincible = false;
}

function respawnPlayer(playerIndex) {
  const p = state.players[playerIndex];
  const cx = state.arena.x;
  const cy = state.arena.y;
  const offset = state.arena.radius * 0.5;
  
  // Respawn at original position
  if (playerIndex === 0) {
    p.x = cx - offset;
    p.y = cy;
    p.angle = 0;
  } else {
    p.x = cx + offset;
    p.y = cy;
    p.angle = Math.PI;
  }
  
  p.vx = 0;
  p.vy = 0;
  p.alive = true;
  p.stamina = CONFIG.maxStamina;
  
  // Grant brief invincibility
  p.invincible = true;
  p.invincibleUntil = performance.now() + CONFIG.respawnInvincibilityTime;
}

function startTimers() {
  clearInterval(state.timerInterval);
  
  state.timerInterval = setInterval(() => {
    if (!state.matchActive || state.paused) return;
    
    state.timeRemaining--;
    DOM.timer.textContent = Math.max(0, state.timeRemaining);
    
    if (state.timeRemaining <= 10) {
      DOM.timer.classList.add('warning');
    }
    
    if (state.timeRemaining <= 0) {
      endRound('time');
    }
  }, 1000);
}

function stopTimers() {
  clearInterval(state.timerInterval);
}

// ===== GAME LOOP =====

function gameLoop(timestamp) {
  if (!state.matchActive) return;
  
  state.deltaTime = (timestamp - state.lastTime) / 1000;
  state.lastTime = timestamp;
  state.deltaTime = Math.min(state.deltaTime, 0.1);
  
  if (!state.paused) {
    updateInput();
    updateBotAI();
    updateStamina();
    updateInvincibility();
    updatePlayers();
    checkCollisions();
    checkObstacleCollisions();
    checkBoundary();
    updateParticles();
  }
  
  render();
  
  state.gameLoop = requestAnimationFrame(gameLoop);
}

// ===== INPUT HANDLING =====

function setupInput() {
  document.addEventListener('keydown', (e) => {
    state.keys[e.code] = true;
    
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });
  
  document.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
  });
}

function updateInput() {
  const p1 = state.players[0];
  
  if (state.keys['ArrowLeft']) {
    p1.angle -= CONFIG.turnSpeed * 0.05;
  }
  if (state.keys['ArrowRight']) {
    p1.angle += CONFIG.turnSpeed * 0.05;
  }
  if (state.keys['ArrowUp']) {
    bump(0);
  }
  
  if (state.keys['Space']) {
    superBump();
    state.keys['Space'] = false;
  }
}

function bump(playerIndex) {
  const player = state.players[playerIndex];
  const now = performance.now();
  
  if (!player.bumpReady || now - player.lastBump < CONFIG.bumpCooldown) return;
  if (player.stamina < CONFIG.bumpStaminaCost) return; // Not enough stamina!
  
  player.bumpReady = false;
  player.lastBump = now;
  player.stamina -= CONFIG.bumpStaminaCost;
  
  let force = CONFIG.bumpForce * player.speedMult;
  
  player.vx += Math.cos(player.angle) * force;
  player.vy += Math.sin(player.angle) * force;
  
  showActionFeedback('BUMP!', playerIndex === 0 ? '#00ffff' : '#ff00ff');
  spawnBumpParticles(player.x, player.y, player.angle, playerIndex === 0 ? '#00ffff' : '#ff00ff');
  
  setTimeout(() => {
    player.bumpReady = true;
  }, CONFIG.bumpCooldown);
}

function superBump() {
  if (!state.hasSuperBump || state.superBumpUsed) return;
  
  const player = state.players[0];
  state.superBumpUsed = true;
  
  updateSuperIndicator();
  
  player.vx += Math.cos(player.angle) * CONFIG.superBumpForce;
  player.vy += Math.sin(player.angle) * CONFIG.superBumpForce;
  
  showActionFeedback('SUPER!', '#ffff00');
  
  for (let i = 0; i < 20; i++) {
    const angle = (Math.PI * 2 / 20) * i;
    state.particles.push({
      x: player.x,
      y: player.y,
      vx: Math.cos(angle) * 5,
      vy: Math.sin(angle) * 5,
      life: 1,
      decay: 0.03,
      size: 6,
      color: '#ffff00',
    });
  }
}

// ===== STAMINA SYSTEM =====

function updateStamina() {
  for (const p of state.players) {
    if (p.stamina < CONFIG.maxStamina) {
      p.stamina = Math.min(CONFIG.maxStamina, p.stamina + CONFIG.staminaRegenRate * state.deltaTime);
    }
  }
}

// ===== INVINCIBILITY =====

function updateInvincibility() {
  const now = performance.now();
  for (const p of state.players) {
    if (p.invincible && now >= p.invincibleUntil) {
      p.invincible = false;
    }
  }
}

// ===== BOT AI =====

function updateBotAI() {
  const bot = state.players[1];
  const player = state.players[0];
  const config = BOT_CONFIG[state.botDifficulty];
  const now = performance.now();
  
  if (!bot.alive || !player.alive) return;
  
  // Check stamina before considering bump
  if (bot.stamina < CONFIG.bumpStaminaCost * 0.8) return; // Save some stamina
  
  const dx = player.x - bot.x;
  const dy = player.y - bot.y;
  const targetAngle = Math.atan2(dy, dx);
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  const noisyTarget = targetAngle + (Math.random() - 0.5) * config.aimNoise;
  
  let angleDiff = noisyTarget - bot.angle;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
  
  const turnAmount = CONFIG.turnSpeed * 0.05 * config.turnSpeedScale;
  if (angleDiff > 0.05) {
    bot.angle += turnAmount;
  } else if (angleDiff < -0.05) {
    bot.angle -= turnAmount;
  }
  
  const alignmentOK = Math.abs(angleDiff) < config.bumpAngleTolerance;
  const closeEnough = dist < config.bumpDistance;
  const cooldownOK = now - state.bot.lastActionTime > config.reactionCooldown;
  
  if (alignmentOK && closeEnough && cooldownOK && Math.random() < config.bumpChance) {
    bump(1);
    state.bot.lastActionTime = now;
  }
}

// ===== PLAYER UPDATE =====

function updatePlayers() {
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (!p.alive) continue;
    
    p.vx *= CONFIG.friction;
    p.vy *= CONFIG.friction;
    
    const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    const maxSpeed = CONFIG.maxSpeed * p.speedMult;
    if (speed > maxSpeed) {
      const scale = maxSpeed / speed;
      p.vx *= scale;
      p.vy *= scale;
    }
    
    p.x += p.vx;
    p.y += p.vy;
    p.angle = normalizeAngle(p.angle);
  }
}

// ===== COLLISION =====

function checkCollisions() {
  const p1 = state.players[0];
  const p2 = state.players[1];
  
  if (!p1.alive || !p2.alive) return;
  
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const minDist = p1.radius + p2.radius;
  
  if (dist < minDist && dist > 0) {
    const overlap = minDist - dist;
    const nx = dx / dist;
    const ny = dy / dist;
    
    const sep = overlap / 2;
    p1.x -= nx * sep;
    p1.y -= ny * sep;
    p2.x += nx * sep;
    p2.y += ny * sep;
    
    const relVx = p1.vx - p2.vx;
    const relVy = p1.vy - p2.vy;
    const relVelAlongNormal = relVx * nx + relVy * ny;
    
    if (relVelAlongNormal > 0) return;
    
    const bounce = CONFIG.collisionBounciness;
    
    const totalMass = p1.mass + p2.mass;
    const p1Ratio = p2.mass / totalMass;
    const p2Ratio = p1.mass / totalMass;
    
    const impulse = -(1 + bounce) * relVelAlongNormal;
    
    p1.vx += impulse * nx * CONFIG.pushStrength * p1Ratio;
    p1.vy += impulse * ny * CONFIG.pushStrength * p1Ratio;
    p2.vx -= impulse * nx * CONFIG.pushStrength * p2Ratio;
    p2.vy -= impulse * ny * CONFIG.pushStrength * p2Ratio;
    
    const collisionX = (p1.x + p2.x) / 2;
    const collisionY = (p1.y + p2.y) / 2;
    spawnCollisionParticles(collisionX, collisionY);
  }
}

function checkObstacleCollisions() {
  for (const p of state.players) {
    if (!p.alive) continue;
    
    for (const obs of state.obstacles) {
      const dx = p.x - obs.x;
      const dy = p.y - obs.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDist = p.radius + obs.radius;
      
      if (dist < minDist && dist > 0) {
        // Push player out of obstacle
        const overlap = minDist - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        
        p.x += nx * overlap;
        p.y += ny * overlap;
        
        // Bounce off obstacle
        const dot = p.vx * nx + p.vy * ny;
        p.vx -= 1.5 * dot * nx;
        p.vy -= 1.5 * dot * ny;
        
        // Reduce velocity (energy loss)
        p.vx *= 0.7;
        p.vy *= 0.7;
      }
    }
  }
}

function checkBoundary() {
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (!p.alive) continue;
    
    const dx = p.x - state.arena.x;
    const dy = p.y - state.arena.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = state.arena.radius - p.radius;
    
    if (dist > maxDist) {
      // Player fell out! Lose a life
      p.lives--;
      updateLivesDisplay();
      
      if (p.lives <= 0) {
        // Player is eliminated
        p.alive = false;
        showActionFeedback('K.O.!', '#ff4444');
        
        const winner = i === 0 ? 1 : 0;
        setTimeout(() => endRound('knockout', winner), 500);
      } else {
        // Respawn with remaining lives
        showActionFeedback('-1 LIFE!', '#ff8800');
        respawnPlayer(i);
      }
    }
  }
}

// ===== PARTICLES =====

function spawnBumpParticles(x, y, angle, color) {
  for (let i = 0; i < 6; i++) {
    const spread = (Math.random() - 0.5) * 1.5;
    const speed = 2 + Math.random() * 3;
    state.particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle + Math.PI + spread) * speed,
      vy: Math.sin(angle + Math.PI + spread) * speed,
      life: 1,
      decay: 0.04,
      size: 4,
      color: color,
    });
  }
}

function spawnCollisionParticles(x, y) {
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 / 8) * i;
    const speed = 3 + Math.random() * 2;
    state.particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.05,
      size: 5,
      color: '#ffffff',
    });
  }
}

function updateParticles() {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;
    p.vx *= 0.95;
    p.vy *= 0.95;
    
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }
}

// ===== RENDERING =====

function render() {
  const ctx = DOM.ctx;
  const canvas = DOM.canvas;
  
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  drawArena(ctx);
  drawObstacles(ctx);
  drawParticles(ctx);
  drawPlayers(ctx);
}

function drawArena(ctx) {
  const arena = state.arena;
  const player = state.players[0];
  
  const playerDist = distance(player.x, player.y, arena.x, arena.y);
  const dangerThreshold = arena.radius * CONFIG.dangerZoneThreshold;
  const inDanger = player.alive && playerDist > dangerThreshold;
  
  let dangerIntensity = 0;
  if (inDanger) {
    const maxDist = arena.radius - player.radius;
    dangerIntensity = Math.min(1, (playerDist - dangerThreshold) / (maxDist - dangerThreshold));
  }
  
  ctx.fillStyle = '#2d2d44';
  ctx.beginPath();
  ctx.arc(arena.x, arena.y, arena.radius, 0, Math.PI * 2);
  ctx.fill();
  
  if (inDanger) {
    const pulse = Math.sin(performance.now() * 0.01) * 0.3 + 0.7;
    const red = Math.floor(255 * pulse);
    ctx.strokeStyle = `rgb(${red}, ${Math.floor(68 * (1 - dangerIntensity))}, ${Math.floor(68 * (1 - dangerIntensity))})`;
    ctx.lineWidth = 4 + dangerIntensity * 4;
  } else {
    ctx.strokeStyle = '#444466';
    ctx.lineWidth = 4;
  }
  ctx.stroke();
  
  if (dangerIntensity > 0) {
    ctx.beginPath();
    ctx.arc(arena.x, arena.y, dangerThreshold, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 68, 68, ${dangerIntensity * 0.5})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  ctx.strokeStyle = '#333355';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(arena.x - 15, arena.y);
  ctx.lineTo(arena.x + 15, arena.y);
  ctx.moveTo(arena.x, arena.y - 15);
  ctx.lineTo(arena.x, arena.y + 15);
  ctx.stroke();
}

function drawObstacles(ctx) {
  const colors = { 1: '#555577', 2: '#333355', 3: '#666688' };
  
  for (const obs of state.obstacles) {
    const pixelSize = Math.max(2, Math.floor(obs.radius / 3));
    const spriteSize = OBSTACLE_SPRITE.length * pixelSize;
    const startX = obs.x - spriteSize / 2;
    const startY = obs.y - spriteSize / 2;
    
    for (let row = 0; row < OBSTACLE_SPRITE.length; row++) {
      for (let col = 0; col < OBSTACLE_SPRITE[row].length; col++) {
        const pixel = OBSTACLE_SPRITE[row][col];
        if (pixel !== 0) {
          ctx.fillStyle = colors[pixel];
          ctx.fillRect(
            startX + col * pixelSize,
            startY + row * pixelSize,
            pixelSize,
            pixelSize
          );
        }
      }
    }
  }
}

function drawPlayers(ctx) {
  state.players.forEach((p, i) => {
    if (!p.alive) return;
    
    const sprite = i === 0 ? PLAYER_SPRITE : BOT_SPRITE;
    const colors = i === 0 
      ? { 1: '#00cccc', 2: '#006666', 3: '#ffffff', 4: '#00ffff' }
      : { 1: '#cc00cc', 2: '#660066', 3: '#ff0000', 4: '#ff00ff' };
    
    const pixelSize = Math.max(3, Math.floor(p.radius / 5));
    const spriteSize = sprite.length * pixelSize;
    
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle + Math.PI / 2);
    
    // Invincibility flash effect
    if (p.invincible) {
      const flash = Math.sin(performance.now() * 0.02) > 0;
      if (!flash) {
        ctx.globalAlpha = 0.4;
      }
    }
    
    const startX = -spriteSize / 2;
    const startY = -spriteSize / 2;
    
    for (let row = 0; row < sprite.length; row++) {
      for (let col = 0; col < sprite[row].length; col++) {
        const pixel = sprite[row][col];
        if (pixel !== 0) {
          ctx.fillStyle = colors[pixel];
          ctx.fillRect(
            startX + col * pixelSize,
            startY + row * pixelSize,
            pixelSize,
            pixelSize
          );
        }
      }
    }
    
    ctx.restore();
    
    // Stamina bar under player
    const barWidth = 30;
    const barHeight = 4;
    const barX = p.x - barWidth / 2;
    const barY = p.y + p.radius + 8;
    
    // Background
    ctx.fillStyle = '#333355';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    
    // Stamina fill
    const staminaPercent = p.stamina / CONFIG.maxStamina;
    ctx.fillStyle = staminaPercent > 0.3 ? '#00ff00' : '#ff8800';
    ctx.fillRect(barX, barY, barWidth * staminaPercent, barHeight);
    
    // Bump ready indicator (only show if has stamina)
    if (p.bumpReady && p.stamina >= CONFIG.bumpStaminaCost) {
      ctx.fillStyle = '#00ff00';
      ctx.fillRect(p.x - 3, p.y - p.radius - 10, 6, 6);
    }
  });
}

function drawParticles(ctx) {
  state.particles.forEach((p) => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
  });
  ctx.globalAlpha = 1;
}

// ===== UI FEEDBACK =====

function showActionFeedback(text, color = '#ffff00') {
  DOM.feedbackText.textContent = text;
  DOM.feedbackText.style.color = color;
  DOM.actionFeedback.classList.remove('hidden');
  
  DOM.actionFeedback.style.animation = 'none';
  void DOM.actionFeedback.offsetWidth;
  DOM.actionFeedback.style.animation = 'feedback-pop 0.4s ease-out forwards';
  
  setTimeout(() => {
    DOM.actionFeedback.classList.add('hidden');
  }, 400);
}

function showRoundMessage(text) {
  DOM.roundText.textContent = text;
  DOM.roundMessage.classList.remove('hidden');
  
  setTimeout(() => {
    DOM.roundMessage.classList.add('hidden');
  }, 1200);
}

function updateScoreDisplay() {
  DOM.p1Score.textContent = state.p1Score;
  DOM.p2Score.textContent = state.p2Score;
}

function updateLivesDisplay() {
  if (DOM.p1Lives) {
    DOM.p1Lives.textContent = '♥'.repeat(state.players[0].lives);
  }
  if (DOM.p2Lives) {
    DOM.p2Lives.textContent = '♥'.repeat(state.players[1].lives);
  }
}

// ===== ROUND/MATCH END =====

function endRound(reason, winner = null) {
  state.matchActive = false;
  stopTimers();
  
  if (reason === 'time') {
    // Compare lives first, then distance to center
    const p1Lives = state.players[0].lives;
    const p2Lives = state.players[1].lives;
    
    if (p1Lives > p2Lives) winner = 0;
    else if (p2Lives > p1Lives) winner = 1;
    else {
      const p1Dist = distance(state.players[0].x, state.players[0].y, state.arena.x, state.arena.y);
      const p2Dist = distance(state.players[1].x, state.players[1].y, state.arena.x, state.arena.y);
      
      if (p1Dist < p2Dist) winner = 0;
      else if (p2Dist < p1Dist) winner = 1;
      else winner = null;
    }
  }
  
  if (winner === 0) state.p1Score++;
  else if (winner === 1) state.p2Score++;
  
  updateScoreDisplay();
  
  if (state.p1Score >= CONFIG.roundsToWin || state.p2Score >= CONFIG.roundsToWin) {
    setTimeout(() => endMatch(winner, reason), 1000);
  } else {
    let roundMsg = 'DRAW!';
    if (winner === 0) roundMsg = 'YOU WIN!';
    else if (winner === 1) roundMsg = 'BOT WINS!';
    
    showRoundMessage(roundMsg);
    
    setTimeout(() => startIntermission(), 2000);
  }
}

function endMatch(winner, reason) {
  state.matchActive = false;
  cancelAnimationFrame(state.gameLoop);
  
  let finalWinner = null;
  if (state.p1Score > state.p2Score) finalWinner = 0;
  else if (state.p2Score > state.p1Score) finalWinner = 1;
  
  if (finalWinner === 0) {
    DOM.winnerText.textContent = 'YOU WIN!';
    DOM.winnerText.className = 'winner-text p1-win';
  } else if (finalWinner === 1) {
    DOM.winnerText.textContent = 'BOT WINS!';
    DOM.winnerText.className = 'winner-text p2-win';
  } else {
    DOM.winnerText.textContent = 'DRAW!';
    DOM.winnerText.className = 'winner-text draw';
  }
  
  DOM.endReason.textContent = reason === 'knockout' ? 'K.O.!' : 'TIME UP!';
  DOM.p1FinalScore.textContent = state.p1Score;
  DOM.p2FinalScore.textContent = state.p2Score;
  
  showScreen('end');
  
  if (finalWinner !== null) {
    spawnConfetti();
  }
}

function spawnConfetti() {
  const colors = ['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff0000', '#ff8800'];
  
  for (let i = 0; i < 50; i++) {
    setTimeout(() => {
      const confetti = document.createElement('div');
      confetti.className = 'confetti';
      confetti.style.left = Math.random() * 100 + '%';
      confetti.style.background = randChoice(colors);
      DOM.confettiContainer.appendChild(confetti);
      
      setTimeout(() => confetti.remove(), 3000);
    }, i * 40);
  }
}

// ===== EVENT LISTENERS =====

DOM.startBtn.addEventListener('click', startMatch);
DOM.fightBtn.addEventListener('click', startBattle);
DOM.restartBtn.addEventListener('click', startMatch);

// ===== INITIALIZATION =====

function init() {
  setupCanvas();
  setupInput();
  showScreen('start');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
