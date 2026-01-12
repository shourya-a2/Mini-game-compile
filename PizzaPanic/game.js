/**
 * Pizza Panic - The Pizza Shop is EXPLODING!
 * A chaotic slice-shoving game with multiplication math unlocks
 * 
 * Features:
 * - Physics-based slice pushing
 * - AI bot opponent
 * - Zone-based scoring
 * - Multiplication questions (2-12)
 * - Unlock tiers with effects
 * - Escalating chaos/mess
 */

// ===== CONFIGURATION =====
const CONFIG = {
  // Arena
  arenaWidth: 800,
  arenaHeight: 500,
  
  // Zones (as fractions of width)
  zoneYouEnd: 0.25,      // Left 25% is your zone
  zoneBotStart: 0.75,    // Right 25% is bot zone
  
  // Match
  matchDuration: 60,     // seconds
  
  // Player/Bot
  playerRadius: 22,
  playerAccel: 1.4,
  playerMaxSpeed: 9,
  playerFriction: 0.88,
  playerMass: 2,
  
  // Grab/Throw
  grabRadius: 80,
  grabOffset: 35,
  throwStrength: 18,
  grabCooldown: 700, // ms
  
  // Bot AI
  botReactionDelay: 150, // ms between decisions
  botSkill: 0.7,         // 0-1, affects targeting accuracy
  
  // Slices
  sliceBaseRadius: 18,
  sliceBigRadius: 28,
  sliceMegaRadius: 40,
  sliceMass: 1,
  sliceFriction: 0.96,
  sliceSpawnInterval: 2000,  // ms, decreases over time
  sliceMinSpawnInterval: 600,
  maxSlices: 30,
  
  // Physics
  pushForce: 1.2,
  bounceRestitution: 0.7,
  
  // Questions
  questionInterval: 12000,  // ms between questions
  questionDuration: 8000,   // ms to answer
  
  // Chaos
  messAccumulationRate: 0.5,  // per second
  ovenBoomInterval: 20000,    // ms
  ovenBoomChance: 0.4,
  
  // Effects duration (ms)
  effectDurations: {
    turboShoes: 5000,
    bigShove: 4000,
    zoneShield: 3000,
    magnetHands: 4000,
    cheeseFloor: 5000,
    reverseControls: 4000,
    windGust: 3000,
  },
};

// ===== COLORS =====
const COLORS = {
  arena: '#f5e6c8',
  zoneYou: 'rgba(46, 204, 113, 0.2)',
  zoneBot: 'rgba(155, 89, 182, 0.2)',
  zoneNeutral: 'rgba(0, 0, 0, 0.03)',
  
  player: {
    fill: '#2ecc71',
    stroke: '#27ae60',
    glow: 'rgba(46, 204, 113, 0.5)',
  },
  bot: {
    fill: '#9b59b6',
    stroke: '#8e44ad',
    glow: 'rgba(155, 89, 182, 0.5)',
  },
  
  slice: {
    crust: '#e8c170',
    crustDark: '#c9a050',
    cheese: '#fdcb6e',
    sauce: '#d63031',
    toppings: ['#8b0000', '#2d3436', '#00b894', '#b2bec3'], // pepperoni, olive, basil, mushroom
  },
  
  splat: 'rgba(214, 48, 49, 0.15)',
};

// ===== MULTIPLICATION QUESTIONS (2-12) =====
function generateQuestion() {
  const a = Math.floor(Math.random() * 11) + 2; // 2-12
  const b = Math.floor(Math.random() * 11) + 2; // 2-12
  const correct = a * b;
  
  // Generate 3 wrong answers close to correct
  const wrongAnswers = new Set();
  while (wrongAnswers.size < 3) {
    const offset = Math.floor(Math.random() * 20) - 10;
    const wrong = correct + offset;
    if (wrong !== correct && wrong > 0 && !wrongAnswers.has(wrong)) {
      wrongAnswers.add(wrong);
    }
  }
  
  const options = [correct, ...wrongAnswers];
  // Shuffle options
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  
  return {
    text: `${a} × ${b} = ?`,
    options: options.map(String),
    correctIndex: options.indexOf(correct),
  };
}

// ===== CHAOS EFFECTS =====
const EFFECTS = {
  helpful: [
    { id: 'turboShoes', name: 'TURBO SHOES!', icon: '👟', desc: 'Move faster!' },
    { id: 'bigShove', name: 'BIG SHOVE!', icon: '💪', desc: 'Push harder!' },
    { id: 'zoneShield', name: 'ZONE SHIELD!', icon: '🛡️', desc: 'Protected!' },
    { id: 'magnetHands', name: 'MAGNET HANDS!', icon: '🧲', desc: 'Pull slices!' },
  ],
  silly: [
    { id: 'cheeseFloor', name: 'CHEESE FLOOR!', icon: '🧀', desc: 'Slippery!' },
    { id: 'reverseControls', name: 'REVERSE!', icon: '🔄', desc: 'Backwards!' },
    { id: 'windGust', name: 'WIND GUST!', icon: '💨', desc: 'Whoooosh!' },
    { id: 'toppingExplosion', name: 'TOPPING BLAST!', icon: '💥', desc: 'Confetti!' },
  ],
};

const UNLOCK_TIERS = [
  { tier: 1, name: 'Bigger Slices', icon: '🍕' },
  { tier: 2, name: 'Topping Pickups', icon: '🌶️' },
  { tier: 3, name: 'Mega Slice', icon: '🔥' },
];

// ===== GAME STATE =====
let state = {
  matchActive: false,
  paused: false,
  timeRemaining: CONFIG.matchDuration,
  
  // Scores
  playerScore: 0,
  botScore: 0,
  
  // Entities
  player: null,
  bot: null,
  slices: [],
  splats: [],
  particles: [],
  
  // Chaos
  chaosLevel: 0,  // 0-100
  activeEffects: {},
  unlockTier: 0,
  correctAnswers: 0,
  
  // Timers
  timerInterval: null,
  lastSliceSpawn: 0,
  lastOvenBoom: 0,
  nextQuestionTime: 0,
  botLastDecision: 0,
  botTarget: null,
  
  // Question state
  questionActive: false,
  currentQuestion: null,
  questionTimeout: null,
  questionStartTime: 0,
  
  // Input
  keys: {},
  
  // Grab/Throw
  grabbedSlice: null,
  grabCooldownEnd: 0,
  lastMoveDir: { x: 1, y: 0 }, // Default aim toward bot zone (right)
  
  // Canvas
  canvas: null,
  ctx: null,
};

// ===== DOM ELEMENTS =====
const DOM = {};

// ===== UTILITY FUNCTIONS =====
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min, max) {
  return Math.random() * (max - min) + min;
}

function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function dist(x1, y1, x2, y2) {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

function normalize(x, y) {
  const len = Math.sqrt(x * x + y * y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

// ===== SCREEN MANAGEMENT =====
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`${screenId}-screen`)?.classList.add('active');
}

// ===== ENTITY CREATION =====
function createPlayer(x, y, isBot = false) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    radius: CONFIG.playerRadius,
    mass: CONFIG.playerMass,
    isBot,
  };
}

function createSlice(x, y, size = 'normal') {
  let radius = CONFIG.sliceBaseRadius;
  let mass = CONFIG.sliceMass;
  
  if (size === 'big') {
    radius = CONFIG.sliceBigRadius;
    mass = CONFIG.sliceMass * 1.5;
  } else if (size === 'mega') {
    radius = CONFIG.sliceMegaRadius;
    mass = CONFIG.sliceMass * 2.5;
  }
  
  return {
    x,
    y,
    vx: randFloat(-1, 1),
    vy: randFloat(-1, 1),
    radius,
    mass,
    size,
    rotation: Math.random() * Math.PI * 2,
    toppings: [
      randChoice(COLORS.slice.toppings),
      randChoice(COLORS.slice.toppings),
    ],
    inZone: null, // 'you', 'bot', or null
    scored: false,
  };
}

function createSplat(x, y) {
  return {
    x,
    y,
    radius: randInt(15, 35),
    alpha: 0.15,
  };
}

function createParticle(x, y, color) {
  return {
    x,
    y,
    vx: randFloat(-4, 4),
    vy: randFloat(-6, -2),
    radius: randInt(3, 8),
    color,
    life: 1,
  };
}

// ===== PHYSICS =====
function applyFriction(entity, friction) {
  entity.vx *= friction;
  entity.vy *= friction;
}

function integrateEntity(entity, dt) {
  entity.x += entity.vx;
  entity.y += entity.vy;
}

function bounceOffWalls(entity) {
  const r = entity.radius;
  
  if (entity.x - r < 0) {
    entity.x = r;
    entity.vx *= -CONFIG.bounceRestitution;
  }
  if (entity.x + r > CONFIG.arenaWidth) {
    entity.x = CONFIG.arenaWidth - r;
    entity.vx *= -CONFIG.bounceRestitution;
  }
  if (entity.y - r < 0) {
    entity.y = r;
    entity.vy *= -CONFIG.bounceRestitution;
  }
  if (entity.y + r > CONFIG.arenaHeight) {
    entity.y = CONFIG.arenaHeight - r;
    entity.vy *= -CONFIG.bounceRestitution;
  }
}

function circleCollision(a, b) {
  const d = dist(a.x, a.y, b.x, b.y);
  return d < a.radius + b.radius;
}

function resolveCollision(a, b, pushMultiplier = 1) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = dist(a.x, a.y, b.x, b.y);
  
  if (d === 0) return;
  
  // Separate overlapping circles
  const overlap = (a.radius + b.radius) - d;
  if (overlap > 0) {
    const nx = dx / d;
    const ny = dy / d;
    const separation = overlap / 2;
    a.x -= nx * separation;
    a.y -= ny * separation;
    b.x += nx * separation;
    b.y += ny * separation;
  }
  
  // Calculate collision response
  const nx = dx / d;
  const ny = dy / d;
  
  const dvx = a.vx - b.vx;
  const dvy = a.vy - b.vy;
  const dvn = dvx * nx + dvy * ny;
  
  if (dvn > 0) return; // Moving apart
  
  const restitution = CONFIG.bounceRestitution;
  const totalMass = a.mass + b.mass;
  
  const impulse = (-(1 + restitution) * dvn) / totalMass;
  const pushForce = CONFIG.pushForce * pushMultiplier;
  
  a.vx -= impulse * b.mass * nx * pushForce;
  a.vy -= impulse * b.mass * ny * pushForce;
  b.vx += impulse * a.mass * nx * pushForce;
  b.vy += impulse * a.mass * ny * pushForce;
}

// ===== ZONE DETECTION =====
function getZone(x) {
  const youEnd = CONFIG.arenaWidth * CONFIG.zoneYouEnd;
  const botStart = CONFIG.arenaWidth * CONFIG.zoneBotStart;
  
  if (x < youEnd) return 'you';
  if (x > botStart) return 'bot';
  return null;
}

function updateSliceZones() {
  for (const slice of state.slices) {
    const zone = getZone(slice.x);
    
    // Check if fully inside a zone
    const youEnd = CONFIG.arenaWidth * CONFIG.zoneYouEnd;
    const botStart = CONFIG.arenaWidth * CONFIG.zoneBotStart;
    
    if (slice.x + slice.radius < youEnd) {
      slice.inZone = 'you';
    } else if (slice.x - slice.radius > botStart) {
      slice.inZone = 'bot';
    } else {
      slice.inZone = null;
    }
  }
}

function updateScores() {
  let playerScore = 0;
  let botScore = 0;
  
  for (const slice of state.slices) {
    if (slice.inZone === 'bot') {
      playerScore++;
    } else if (slice.inZone === 'you') {
      botScore++;
    }
  }
  
  state.playerScore = playerScore;
  state.botScore = botScore;
}

// ===== BOT AI =====
function updateBot() {
  const now = Date.now();
  if (now - state.botLastDecision < CONFIG.botReactionDelay) return;
  state.botLastDecision = now;
  
  const bot = state.bot;
  
  // Find best slice to push
  let bestSlice = null;
  let bestScore = -Infinity;
  
  for (const slice of state.slices) {
    // Prefer slices in neutral or our zone
    let score = 0;
    
    // Distance to slice
    const d = dist(bot.x, bot.y, slice.x, slice.y);
    score -= d * 0.5;
    
    // Prefer slices closer to player zone (we want to push them there)
    score -= slice.x * 0.3;
    
    // Avoid slices already in bot zone
    if (slice.inZone === 'bot') {
      score -= 500;
    }
    
    // Prefer slices in player zone (defend!)
    if (slice.inZone === 'you') {
      score += 200;
    }
    
    if (score > bestScore) {
      bestScore = score;
      bestSlice = slice;
    }
  }
  
  state.botTarget = bestSlice;
  
  // Move toward target
  if (bestSlice) {
    // Add some skill-based inaccuracy
    const accuracy = CONFIG.botSkill + Math.random() * (1 - CONFIG.botSkill);
    
    // Position to push slice toward player zone (left)
    const pushAngle = Math.PI; // Push left
    const offsetX = Math.cos(pushAngle) * (bestSlice.radius + bot.radius + 5);
    const offsetY = Math.sin(pushAngle) * (bestSlice.radius + bot.radius + 5);
    
    let targetX = bestSlice.x - offsetX;
    let targetY = bestSlice.y - offsetY;
    
    // Add inaccuracy
    targetX += (Math.random() - 0.5) * 50 * (1 - accuracy);
    targetY += (Math.random() - 0.5) * 50 * (1 - accuracy);
    
    // Clamp to arena
    targetX = clamp(targetX, bot.radius, CONFIG.arenaWidth - bot.radius);
    targetY = clamp(targetY, bot.radius, CONFIG.arenaHeight - bot.radius);
    
    // Calculate direction
    const dx = targetX - bot.x;
    const dy = targetY - bot.y;
    const dir = normalize(dx, dy);
    
    // Apply acceleration
    let accel = CONFIG.playerAccel;
    if (isEffectActive('cheeseFloor')) {
      accel *= 0.5;
    }
    
    bot.vx += dir.x * accel * accuracy;
    bot.vy += dir.y * accel * accuracy;
  }
  
  // Clamp speed
  const speed = Math.sqrt(bot.vx * bot.vx + bot.vy * bot.vy);
  if (speed > CONFIG.playerMaxSpeed) {
    bot.vx = (bot.vx / speed) * CONFIG.playerMaxSpeed;
    bot.vy = (bot.vy / speed) * CONFIG.playerMaxSpeed;
  }
}

// ===== PLAYER INPUT =====
function handlePlayerInput() {
  const player = state.player;
  let dx = 0;
  let dy = 0;
  
  const reverse = isEffectActive('reverseControls');
  
  if (state.keys['KeyW'] || state.keys['ArrowUp']) dy -= 1;
  if (state.keys['KeyS'] || state.keys['ArrowDown']) dy += 1;
  if (state.keys['KeyA'] || state.keys['ArrowLeft']) dx -= 1;
  if (state.keys['KeyD'] || state.keys['ArrowRight']) dx += 1;
  
  if (reverse) {
    dx = -dx;
    dy = -dy;
  }
  
  if (dx !== 0 || dy !== 0) {
    const dir = normalize(dx, dy);
    let accel = CONFIG.playerAccel;
    
    if (isEffectActive('turboShoes')) {
      accel *= 1.6;
    }
    if (isEffectActive('cheeseFloor')) {
      accel *= 0.5;
    }
    
    player.vx += dir.x * accel;
    player.vy += dir.y * accel;
    
    // Track last move direction for throw aiming
    state.lastMoveDir = { x: dir.x, y: dir.y };
  }
  
  // Clamp speed
  let maxSpeed = CONFIG.playerMaxSpeed;
  if (isEffectActive('turboShoes')) {
    maxSpeed *= 1.4;
  }
  
  const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
  if (speed > maxSpeed) {
    player.vx = (player.vx / speed) * maxSpeed;
    player.vy = (player.vy / speed) * maxSpeed;
  }
}

// ===== GRAB/THROW MECHANIC =====
function tryGrabSlice() {
  const now = Date.now();
  if (state.grabbedSlice || now < state.grabCooldownEnd) return;
  
  const player = state.player;
  let nearestSlice = null;
  let nearestDist = CONFIG.grabRadius;
  
  for (const slice of state.slices) {
    const d = dist(player.x, player.y, slice.x, slice.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearestSlice = slice;
    }
  }
  
  if (nearestSlice) {
    state.grabbedSlice = nearestSlice;
    // Visual feedback
    spawnGrabParticles(nearestSlice.x, nearestSlice.y);
  }
}

function releaseAndThrow() {
  if (!state.grabbedSlice) return;
  
  const slice = state.grabbedSlice;
  const dir = state.lastMoveDir;
  
  // Apply throw impulse
  slice.vx = dir.x * CONFIG.throwStrength;
  slice.vy = dir.y * CONFIG.throwStrength;
  
  // Spawn throw particles
  spawnThrowParticles(slice.x, slice.y, dir);
  
  // Show feedback
  showEffectBanner('🖐️', 'THROW!');
  
  // Start cooldown
  state.grabCooldownEnd = Date.now() + CONFIG.grabCooldown;
  state.grabbedSlice = null;
}

function updateGrabbedSlice() {
  if (!state.grabbedSlice) return;
  
  const player = state.player;
  const slice = state.grabbedSlice;
  const dir = state.lastMoveDir;
  
  // Position slice in front of player
  const targetX = player.x + dir.x * CONFIG.grabOffset;
  const targetY = player.y + dir.y * CONFIG.grabOffset;
  
  // Smooth follow
  slice.x += (targetX - slice.x) * 0.4;
  slice.y += (targetY - slice.y) * 0.4;
  
  // Kill slice velocity while grabbed
  slice.vx = 0;
  slice.vy = 0;
}

function spawnGrabParticles(x, y) {
  for (let i = 0; i < 8; i++) {
    state.particles.push(createParticle(x, y, '#fdcb6e'));
  }
}

function spawnThrowParticles(x, y, dir) {
  for (let i = 0; i < 12; i++) {
    const p = createParticle(x, y, randChoice(['#ff4136', '#ff851b', '#ffdc00']));
    p.vx = dir.x * randFloat(3, 8) + randFloat(-2, 2);
    p.vy = dir.y * randFloat(3, 8) + randFloat(-2, 2);
    state.particles.push(p);
  }
}

// ===== SLICE SPAWNING =====
function spawnSlice() {
  if (state.slices.length >= CONFIG.maxSlices) return;
  
  // Determine size based on unlock tier
  let size = 'normal';
  if (state.unlockTier >= 1 && Math.random() < 0.3) {
    size = 'big';
  }
  if (state.unlockTier >= 3 && Math.random() < 0.15) {
    size = 'mega';
  }
  
  // Spawn from edges or center
  let x, y;
  const edge = randInt(0, 3);
  
  switch (edge) {
    case 0: // Top
      x = randInt(100, CONFIG.arenaWidth - 100);
      y = -30;
      break;
    case 1: // Bottom
      x = randInt(100, CONFIG.arenaWidth - 100);
      y = CONFIG.arenaHeight + 30;
      break;
    case 2: // Left
      x = -30;
      y = randInt(100, CONFIG.arenaHeight - 100);
      break;
    case 3: // Right
      x = CONFIG.arenaWidth + 30;
      y = randInt(100, CONFIG.arenaHeight - 100);
      break;
  }
  
  const slice = createSlice(x, y, size);
  
  // Give initial velocity toward center
  const centerX = CONFIG.arenaWidth / 2;
  const centerY = CONFIG.arenaHeight / 2;
  const dir = normalize(centerX - x, centerY - y);
  slice.vx = dir.x * randFloat(2, 4);
  slice.vy = dir.y * randFloat(2, 4);
  
  state.slices.push(slice);
}

function getSpawnInterval() {
  // Decreases over time based on chaos level
  const progress = state.chaosLevel / 100;
  const interval = CONFIG.sliceSpawnInterval - 
    (CONFIG.sliceSpawnInterval - CONFIG.sliceMinSpawnInterval) * progress;
  return interval;
}

// ===== CHAOS & EFFECTS =====
function updateChaos(dt) {
  // Increase chaos over time
  state.chaosLevel = Math.min(100, state.chaosLevel + CONFIG.messAccumulationRate * dt);
  
  // Random splats
  if (Math.random() < 0.02 * (state.chaosLevel / 50)) {
    state.splats.push(createSplat(
      randInt(50, CONFIG.arenaWidth - 50),
      randInt(50, CONFIG.arenaHeight - 50)
    ));
  }
  
  // Oven boom events
  const now = Date.now();
  if (state.chaosLevel > 40 && now - state.lastOvenBoom > CONFIG.ovenBoomInterval) {
    if (Math.random() < CONFIG.ovenBoomChance) {
      triggerOvenBoom();
      state.lastOvenBoom = now;
    }
  }
}

function triggerOvenBoom() {
  // Screen shake
  document.getElementById('game-screen').classList.add('shake');
  setTimeout(() => {
    document.getElementById('game-screen').classList.remove('shake');
  }, 500);
  
  // Spawn burst of slices
  for (let i = 0; i < 5; i++) {
    setTimeout(() => spawnSlice(), i * 100);
  }
  
  // Add splats
  for (let i = 0; i < 8; i++) {
    state.splats.push(createSplat(
      randInt(50, CONFIG.arenaWidth - 50),
      randInt(50, CONFIG.arenaHeight - 50)
    ));
  }
  
  // Particles
  for (let i = 0; i < 30; i++) {
    state.particles.push(createParticle(
      CONFIG.arenaWidth / 2,
      CONFIG.arenaHeight / 2,
      randChoice(['#ff4136', '#ff851b', '#ffdc00'])
    ));
  }
  
  showEffectBanner('💥', 'OVEN BOOM!');
}

function applyEffect(effectId) {
  const duration = CONFIG.effectDurations[effectId] || 3000;
  
  state.activeEffects[effectId] = {
    endTime: Date.now() + duration,
  };
  
  // Special effect actions
  if (effectId === 'windGust') {
    // Push all slices in random direction
    const angle = Math.random() * Math.PI * 2;
    const force = 5;
    for (const slice of state.slices) {
      slice.vx += Math.cos(angle) * force;
      slice.vy += Math.sin(angle) * force;
    }
  }
  
  if (effectId === 'toppingExplosion') {
    // Spawn lots of particles
    for (let i = 0; i < 50; i++) {
      state.particles.push(createParticle(
        randInt(100, CONFIG.arenaWidth - 100),
        randInt(100, CONFIG.arenaHeight - 100),
        randChoice(COLORS.slice.toppings)
      ));
    }
  }
  
  if (effectId === 'zoneShield') {
    // Visual feedback handled in render
  }
}

function isEffectActive(effectId) {
  return state.activeEffects[effectId] && Date.now() < state.activeEffects[effectId].endTime;
}

function updateEffects() {
  const now = Date.now();
  for (const [effectId, data] of Object.entries(state.activeEffects)) {
    if (now >= data.endTime) {
      delete state.activeEffects[effectId];
    }
  }
}

function showEffectBanner(icon, text) {
  DOM.effectIcon.textContent = icon;
  DOM.effectText.textContent = text;
  DOM.effectBanner.classList.remove('hidden');
  
  setTimeout(() => {
    DOM.effectBanner.classList.add('hidden');
  }, 2000);
}

// ===== QUESTION SYSTEM =====
function showQuestion() {
  if (state.questionActive) return;
  
  state.questionActive = true;
  state.paused = true;
  state.currentQuestion = generateQuestion();
  state.questionStartTime = Date.now();
  
  DOM.questionText.textContent = state.currentQuestion.text;
  DOM.questionOptions.innerHTML = '';
  DOM.questionFeedback.classList.add('hidden');
  DOM.questionTimerFill.style.width = '100%';
  
  state.currentQuestion.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleAnswer(i));
    DOM.questionOptions.appendChild(btn);
  });
  
  DOM.questionOverlay.classList.remove('hidden');
  
  // Start timer animation
  DOM.questionTimerFill.style.transition = `width ${CONFIG.questionDuration}ms linear`;
  requestAnimationFrame(() => {
    DOM.questionTimerFill.style.width = '0%';
  });
  
  state.questionTimeout = setTimeout(() => {
    handleAnswer(-1); // Timeout
  }, CONFIG.questionDuration);
}

function handleAnswer(selectedIndex) {
  if (!state.questionActive) return;
  
  clearTimeout(state.questionTimeout);
  DOM.questionTimerFill.style.transition = 'none';
  
  const isCorrect = selectedIndex === state.currentQuestion.correctIndex;
  
  // Highlight answers
  const buttons = DOM.questionOptions.querySelectorAll('.option-btn');
  buttons.forEach((btn, i) => {
    btn.disabled = true;
    if (i === state.currentQuestion.correctIndex) {
      btn.classList.add('correct');
    } else if (i === selectedIndex && !isCorrect) {
      btn.classList.add('incorrect');
    }
  });
  
  // Choose effect
  let effect;
  if (isCorrect) {
    state.correctAnswers++;
    updateUnlockTier();
    effect = randChoice(EFFECTS.helpful);
    DOM.questionFeedback.textContent = `✓ CORRECT! ${effect.icon} ${effect.name}`;
    DOM.questionFeedback.className = 'question-feedback correct';
  } else {
    effect = randChoice(EFFECTS.silly);
    DOM.questionFeedback.textContent = `✗ ${selectedIndex === -1 ? 'TIME UP!' : 'WRONG!'} ${effect.icon} ${effect.name}`;
    DOM.questionFeedback.className = 'question-feedback incorrect';
  }
  
  DOM.questionFeedback.classList.remove('hidden');
  
  setTimeout(() => {
    applyEffect(effect.id);
    showEffectBanner(effect.icon, effect.name);
  }, 500);
  
  setTimeout(() => {
    DOM.questionOverlay.classList.add('hidden');
    state.questionActive = false;
    state.paused = false;
    state.nextQuestionTime = Date.now() + CONFIG.questionInterval;
  }, 1500);
}

function updateUnlockTier() {
  const oldTier = state.unlockTier;
  
  if (state.correctAnswers >= 3) {
    state.unlockTier = 3;
  } else if (state.correctAnswers >= 2) {
    state.unlockTier = 2;
  } else if (state.correctAnswers >= 1) {
    state.unlockTier = 1;
  }
  
  if (state.unlockTier > oldTier) {
    updateUnlockDisplay();
  }
}

function updateUnlockDisplay() {
  DOM.unlockTier.textContent = state.unlockTier;
  
  DOM.unlockIcons.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const span = document.createElement('span');
    span.className = 'unlock-icon' + (i < state.unlockTier ? ' active' : '');
    span.textContent = UNLOCK_TIERS[i].icon;
    DOM.unlockIcons.appendChild(span);
  }
}

// ===== PARTICLES =====
function updateParticles() {
  state.particles = state.particles.filter(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.2; // Gravity
    p.life -= 0.02;
    return p.life > 0;
  });
}

// ===== HUD UPDATES =====
function updateHUD() {
  DOM.timer.textContent = state.timeRemaining;
  DOM.timer.classList.toggle('warning', state.timeRemaining <= 10);
  
  DOM.playerScore.textContent = state.playerScore;
  DOM.botScore.textContent = state.botScore;
  
  DOM.chaosFill.style.width = `${state.chaosLevel}%`;
}

// ===== RENDERING =====
function render() {
  const ctx = state.ctx;
  const w = CONFIG.arenaWidth;
  const h = CONFIG.arenaHeight;
  
  // Clear
  ctx.fillStyle = COLORS.arena;
  ctx.fillRect(0, 0, w, h);
  
  // Draw zones
  const youEnd = w * CONFIG.zoneYouEnd;
  const botStart = w * CONFIG.zoneBotStart;
  
  // Your zone (left)
  ctx.fillStyle = COLORS.zoneYou;
  if (isEffectActive('zoneShield')) {
    ctx.fillStyle = 'rgba(46, 204, 113, 0.5)';
  }
  ctx.fillRect(0, 0, youEnd, h);
  
  // Bot zone (right)
  ctx.fillStyle = COLORS.zoneBot;
  ctx.fillRect(botStart, 0, w - botStart, h);
  
  // Neutral zone
  ctx.fillStyle = COLORS.zoneNeutral;
  ctx.fillRect(youEnd, 0, botStart - youEnd, h);
  
  // Zone dividers
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(youEnd, 0);
  ctx.lineTo(youEnd, h);
  ctx.moveTo(botStart, 0);
  ctx.lineTo(botStart, h);
  ctx.stroke();
  ctx.setLineDash([]);
  
  // Draw splats
  for (const splat of state.splats) {
    ctx.fillStyle = COLORS.splat;
    ctx.beginPath();
    ctx.arc(splat.x, splat.y, splat.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Draw slices
  for (const slice of state.slices) {
    drawSlice(ctx, slice);
  }
  
  // Draw particles
  for (const p of state.particles) {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  
  // Draw player
  drawPlayer(ctx, state.player, COLORS.player);
  
  // Draw bot
  drawPlayer(ctx, state.bot, COLORS.bot);
  
  // Draw grab indicator (ring around player when can grab)
  const now = Date.now();
  const canGrab = !state.grabbedSlice && now >= state.grabCooldownEnd;
  
  if (canGrab) {
    ctx.strokeStyle = 'rgba(253, 203, 110, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(state.player.x, state.player.y, CONFIG.grabRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  // Draw line from player to grabbed slice
  if (state.grabbedSlice) {
    ctx.strokeStyle = 'rgba(255, 220, 0, 0.6)';
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(state.player.x, state.player.y);
    ctx.lineTo(state.grabbedSlice.x, state.grabbedSlice.y);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Glow around grabbed slice
    ctx.strokeStyle = 'rgba(255, 220, 0, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(state.grabbedSlice.x, state.grabbedSlice.y, state.grabbedSlice.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  
  // Cooldown indicator (small arc under player)
  if (!canGrab && !state.grabbedSlice) {
    const cooldownRemaining = state.grabCooldownEnd - now;
    const cooldownProgress = 1 - (cooldownRemaining / CONFIG.grabCooldown);
    
    ctx.strokeStyle = 'rgba(255, 133, 27, 0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(
      state.player.x, 
      state.player.y + state.player.radius + 8, 
      8, 
      -Math.PI / 2, 
      -Math.PI / 2 + (Math.PI * 2 * cooldownProgress)
    );
    ctx.stroke();
  }
  
  // Magnet effect visualization
  if (isEffectActive('magnetHands')) {
    ctx.strokeStyle = 'rgba(155, 89, 182, 0.3)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(state.player.x, state.player.y, 100, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  // Cheese floor effect
  if (isEffectActive('cheeseFloor')) {
    ctx.fillStyle = 'rgba(253, 203, 110, 0.15)';
    ctx.fillRect(0, 0, w, h);
  }
}

function drawSlice(ctx, slice) {
  ctx.save();
  ctx.translate(slice.x, slice.y);
  ctx.rotate(slice.rotation);
  
  const r = slice.radius;
  
  // Crust (outer ring)
  ctx.fillStyle = COLORS.slice.crust;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.strokeStyle = COLORS.slice.crustDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  
  // Cheese (inner)
  ctx.fillStyle = COLORS.slice.cheese;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  
  // Sauce spots
  ctx.fillStyle = COLORS.slice.sauce;
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + slice.rotation;
    const dist = r * 0.4;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Toppings
  for (let i = 0; i < slice.toppings.length; i++) {
    ctx.fillStyle = slice.toppings[i];
    const angle = (i / slice.toppings.length) * Math.PI * 2 + slice.rotation * 0.5;
    const dist = r * 0.5;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Size indicator for big/mega
  if (slice.size === 'big' || slice.size === 'mega') {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  
  ctx.restore();
}

function drawPlayer(ctx, player, colors) {
  ctx.save();
  ctx.translate(player.x, player.y);
  
  // Glow
  ctx.shadowColor = colors.glow;
  ctx.shadowBlur = 15;
  
  // Body
  ctx.fillStyle = colors.fill;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.shadowBlur = 0;
  
  // Outline
  ctx.strokeStyle = colors.stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
  
  // Face
  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.arc(-6, -4, 4, 0, Math.PI * 2);
  ctx.arc(6, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  
  // Pupils
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(-5, -4, 2, 0, Math.PI * 2);
  ctx.arc(7, -4, 2, 0, Math.PI * 2);
  ctx.fill();
  
  // Mouth
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 2, 8, 0.2, Math.PI - 0.2);
  ctx.stroke();
  
  // Label
  ctx.fillStyle = 'white';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(player.isBot ? 'BOT' : 'YOU', 0, player.radius + 14);
  
  ctx.restore();
}

// ===== GAME LOOP =====
function gameLoop(timestamp) {
  if (!state.matchActive) return;
  
  const dt = 1 / 60; // Fixed timestep
  
  if (!state.paused) {
    // Update effects
    updateEffects();
    
    // Player input
    handlePlayerInput();
    
    // Update grabbed slice position
    updateGrabbedSlice();
    
    // Bot AI
    updateBot();
    
    // Apply friction
    let friction = CONFIG.playerFriction;
    if (isEffectActive('cheeseFloor')) {
      friction = 0.98; // More slippery
    }
    
    applyFriction(state.player, friction);
    applyFriction(state.bot, friction);
    
    for (const slice of state.slices) {
      applyFriction(slice, CONFIG.sliceFriction);
      slice.rotation += slice.vx * 0.02; // Spin based on movement
    }
    
    // Magnet effect
    if (isEffectActive('magnetHands')) {
      for (const slice of state.slices) {
        const d = dist(state.player.x, state.player.y, slice.x, slice.y);
        if (d < 100 && d > 0) {
          const force = 0.5 * (1 - d / 100);
          const dir = normalize(state.player.x - slice.x, state.player.y - slice.y);
          slice.vx += dir.x * force;
          slice.vy += dir.y * force;
        }
      }
    }
    
    // Integrate positions
    integrateEntity(state.player);
    integrateEntity(state.bot);
    for (const slice of state.slices) {
      integrateEntity(slice);
    }
    
    // Bounce off walls
    bounceOffWalls(state.player);
    bounceOffWalls(state.bot);
    for (const slice of state.slices) {
      bounceOffWalls(slice);
    }
    
    // Collisions
    let pushMultiplier = 1;
    if (isEffectActive('bigShove')) {
      pushMultiplier = 2;
    }
    
    // Player vs slices
    for (const slice of state.slices) {
      if (circleCollision(state.player, slice)) {
        resolveCollision(state.player, slice, pushMultiplier);
      }
      if (circleCollision(state.bot, slice)) {
        resolveCollision(state.bot, slice, 1);
      }
    }
    
    // Slice vs slice
    for (let i = 0; i < state.slices.length; i++) {
      for (let j = i + 1; j < state.slices.length; j++) {
        if (circleCollision(state.slices[i], state.slices[j])) {
          resolveCollision(state.slices[i], state.slices[j], 0.8);
        }
      }
    }
    
    // Player vs bot
    if (circleCollision(state.player, state.bot)) {
      resolveCollision(state.player, state.bot, 1);
    }
    
    // Update zones and scores
    updateSliceZones();
    updateScores();
    
    // Spawn slices
    const now = Date.now();
    if (now - state.lastSliceSpawn > getSpawnInterval()) {
      spawnSlice();
      state.lastSliceSpawn = now;
    }
    
    // Update chaos
    updateChaos(dt);
    
    // Check for question trigger
    if (!state.questionActive && now >= state.nextQuestionTime) {
      showQuestion();
    }
    
    // Update particles
    updateParticles();
  }
  
  // Render
  render();
  updateHUD();
  
  requestAnimationFrame(gameLoop);
}

// ===== MATCH MANAGEMENT =====
function startMatch() {
  showScreen('game');
  
  state.matchActive = true;
  state.paused = false;
  state.timeRemaining = CONFIG.matchDuration;
  state.playerScore = 0;
  state.botScore = 0;
  state.chaosLevel = 0;
  state.unlockTier = 0;
  state.correctAnswers = 0;
  state.activeEffects = {};
  state.slices = [];
  state.splats = [];
  state.particles = [];
  state.questionActive = false;
  state.grabbedSlice = null;
  state.grabCooldownEnd = 0;
  state.lastMoveDir = { x: 1, y: 0 };
  
  // Create player and bot
  state.player = createPlayer(CONFIG.arenaWidth * 0.15, CONFIG.arenaHeight / 2, false);
  state.bot = createPlayer(CONFIG.arenaWidth * 0.85, CONFIG.arenaHeight / 2, true);
  
  // Spawn initial slices
  for (let i = 0; i < 5; i++) {
    const slice = createSlice(
      randInt(CONFIG.arenaWidth * 0.3, CONFIG.arenaWidth * 0.7),
      randInt(100, CONFIG.arenaHeight - 100),
      'normal'
    );
    slice.vx = 0;
    slice.vy = 0;
    state.slices.push(slice);
  }
  
  state.lastSliceSpawn = Date.now();
  state.lastOvenBoom = Date.now();
  state.nextQuestionTime = Date.now() + CONFIG.questionInterval;
  state.botLastDecision = 0;
  
  // Setup canvas
  resizeCanvas();
  
  // Update displays
  updateUnlockDisplay();
  updateHUD();
  DOM.effectBanner.classList.add('hidden');
  DOM.questionOverlay.classList.add('hidden');
  
  // Start timer
  state.timerInterval = setInterval(() => {
    if (state.paused) return;
    
    state.timeRemaining--;
    if (state.timeRemaining <= 0) {
      endMatch();
    }
  }, 1000);
  
  requestAnimationFrame(gameLoop);
}

function endMatch() {
  state.matchActive = false;
  clearInterval(state.timerInterval);
  
  const playerWins = state.playerScore > state.botScore;
  const tie = state.playerScore === state.botScore;
  
  if (tie) {
    DOM.endTitle.textContent = "IT'S A TIE!";
    DOM.endTitle.className = 'game-title end-title';
    DOM.endMessage.textContent = 'The pizza chaos was perfectly balanced!';
  } else if (playerWins) {
    DOM.endTitle.textContent = 'YOU WIN!';
    DOM.endTitle.className = 'game-title end-title win';
    DOM.endMessage.textContent = `You shoved ${state.playerScore} slices into the bot's zone!`;
  } else {
    DOM.endTitle.textContent = 'BOT WINS!';
    DOM.endTitle.className = 'game-title end-title lose';
    DOM.endMessage.textContent = `The bot got ${state.botScore} slices into your zone!`;
  }
  
  DOM.endStats.innerHTML = `
    <div class="stat-row player-row">
      <span class="stat-label">
        <span class="stat-dot" style="background: #2ecc71"></span>
        YOU
      </span>
      <span class="stat-value">${state.playerScore} slices</span>
    </div>
    <div class="stat-row bot-row">
      <span class="stat-label">
        <span class="stat-dot" style="background: #9b59b6"></span>
        BOT
      </span>
      <span class="stat-value">${state.botScore} slices</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Math Correct</span>
      <span class="stat-value">${state.correctAnswers}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Unlock Tier</span>
      <span class="stat-value">${state.unlockTier}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Chaos Level</span>
      <span class="stat-value">${Math.round(state.chaosLevel)}%</span>
    </div>
  `;
  
  showScreen('end');
}

// ===== INPUT HANDLING =====
function handleKeyDown(e) {
  state.keys[e.code] = true;
  
  // Space to grab
  if (e.code === 'Space' && state.matchActive && !state.paused) {
    e.preventDefault();
    tryGrabSlice();
  }
}

function handleKeyUp(e) {
  state.keys[e.code] = false;
  
  // Space release to throw
  if (e.code === 'Space' && state.matchActive && !state.paused) {
    e.preventDefault();
    releaseAndThrow();
  }
}

// ===== CANVAS SIZING =====
function resizeCanvas() {
  const wrapper = document.getElementById('arena-wrapper');
  const maxWidth = wrapper.clientWidth - 20;
  const maxHeight = wrapper.clientHeight - 20;
  
  const aspectRatio = CONFIG.arenaWidth / CONFIG.arenaHeight;
  
  let width = maxWidth;
  let height = width / aspectRatio;
  
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }
  
  state.canvas.width = CONFIG.arenaWidth;
  state.canvas.height = CONFIG.arenaHeight;
  state.canvas.style.width = `${width}px`;
  state.canvas.style.height = `${height}px`;
}

// ===== INITIALIZATION =====
function init() {
  // Cache DOM elements
  DOM.startScreen = document.getElementById('start-screen');
  DOM.gameScreen = document.getElementById('game-screen');
  DOM.endScreen = document.getElementById('end-screen');
  DOM.startBtn = document.getElementById('start-btn');
  DOM.playAgainBtn = document.getElementById('play-again-btn');
  DOM.timer = document.getElementById('timer');
  DOM.playerScore = document.getElementById('player-score');
  DOM.botScore = document.getElementById('bot-score');
  DOM.chaosFill = document.getElementById('chaos-fill');
  DOM.effectBanner = document.getElementById('effect-banner');
  DOM.effectIcon = document.getElementById('effect-icon');
  DOM.effectText = document.getElementById('effect-text');
  DOM.unlockTier = document.getElementById('unlock-tier');
  DOM.unlockIcons = document.getElementById('unlock-icons');
  DOM.questionOverlay = document.getElementById('question-overlay');
  DOM.questionText = document.getElementById('question-text');
  DOM.questionOptions = document.getElementById('question-options');
  DOM.questionFeedback = document.getElementById('question-feedback');
  DOM.questionTimerFill = document.getElementById('question-timer-fill');
  DOM.endTitle = document.getElementById('end-title');
  DOM.endMessage = document.getElementById('end-message');
  DOM.endStats = document.getElementById('end-stats');
  
  state.canvas = document.getElementById('game-canvas');
  state.ctx = state.canvas.getContext('2d');
  
  // Event listeners
  DOM.startBtn.addEventListener('click', startMatch);
  DOM.playAgainBtn.addEventListener('click', startMatch);
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('keyup', handleKeyUp);
  window.addEventListener('resize', () => {
    if (state.matchActive) resizeCanvas();
  });
  
  showScreen('start');
}

document.addEventListener('DOMContentLoaded', init);
