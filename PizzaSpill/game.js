/**
 * Pizza Spill - Paper.io-inspired Territory Game
 * A chaotic, luck-forward mini-game with pizza theme
 * 
 * Features:
 * - Follow camera that tracks the player
 * - 2.5D "Deep Dish" rendering style
 * - Clear player indicator with arrow and label
 * 
 * Controls: Arrow keys only
 * Objective: Claim the most territory by closing loops of pizza sauce!
 */

// ===== CONFIGURATION =====
const CONFIG = {
  // Arena dimensions (cells)
  gridWidth: 100,
  gridHeight: 100,
  
  // Rendering
  cellSize: 16, // Base cell size in pixels
  blockHeight: 8, // Height of 3D blocks
  viewWidth: 30, // Cells visible horizontally
  viewHeight: 22, // Cells visible vertically
  
  // Match settings
  matchDuration: 60, // seconds
  
  // Entity settings
  moveTickMs: 90, // milliseconds per move tick
  startTerritoryRadius: 3, // starting territory size
  
  // Bot settings
  botCount: 5,
  botTurnChance: 0.12, // chance bot changes direction each tick
  botLoopSize: { min: 10, max: 25 }, // target loop sizes
  botBadDecisionChance: 0.08, // chance of making a "silly" move
  
  // Question settings
  questionInterval: 12000, // ms between questions
  questionDuration: 8000, // ms to answer
  
  // Effect durations (ms)
  effectDurations: {
    wideTrail: 8000,
    slippery: 6000,
    speedBoost: 5000,
    speedSlow: 5000,
    arenaShake: 1500,
  },
  
  // Visual
  trailWidth: 1, // normal trail width in cells
  wideTrailWidth: 2, // wide trail width in cells
  
  // Minimap
  minimapWidth: 140, // pixels
  minimapHeight: 140, // pixels
  minimapUpdateInterval: 150, // ms between minimap redraws
};

// ===== DIRECTION HELPERS =====
const DIRECTIONS = {
  UP: { dx: 0, dy: -1 },
  DOWN: { dx: 0, dy: 1 },
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
};

const OPPOSITE = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

const DIR_KEYS = {
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
};

// ===== COLORS =====
const COLORS = {
  player: {
    main: '#ff6b6b',
    light: '#ff8787',
    dark: '#c0392b',
    territory: 'rgba(255, 107, 107, 0.55)',
    territoryTop: 'rgba(255, 140, 140, 0.7)',
    trail: '#ff6b6b',
    head: '#ff4757',
  },
  bots: [
    { main: '#74b9ff', light: '#a4d4ff', dark: '#0984e3', territory: 'rgba(116, 185, 255, 0.5)', territoryTop: 'rgba(150, 200, 255, 0.65)', trail: '#74b9ff', head: '#0984e3' },
    { main: '#55efc4', light: '#7fffd4', dark: '#00b894', territory: 'rgba(85, 239, 196, 0.5)', territoryTop: 'rgba(120, 255, 210, 0.65)', trail: '#55efc4', head: '#00b894' },
    { main: '#a29bfe', light: '#c4bfff', dark: '#6c5ce7', territory: 'rgba(162, 155, 254, 0.5)', territoryTop: 'rgba(190, 180, 255, 0.65)', trail: '#a29bfe', head: '#6c5ce7' },
    { main: '#ffeaa7', light: '#fff3c4', dark: '#fdcb6e', territory: 'rgba(255, 234, 167, 0.5)', territoryTop: 'rgba(255, 245, 200, 0.65)', trail: '#ffeaa7', head: '#f39c12' },
    { main: '#fd79a8', light: '#ffa0c0', dark: '#e84393', territory: 'rgba(253, 121, 168, 0.5)', territoryTop: 'rgba(255, 160, 190, 0.65)', trail: '#fd79a8', head: '#e84393' },
  ],
  arena: '#f5e6c8',
  arenaLines: 'rgba(0,0,0,0.06)',
  arenaShadow: 'rgba(0,0,0,0.15)',
};

// ===== QUESTIONS POOL =====
const QUESTIONS = [
  { q: '5 × 7 = ?', options: ['35', '32', '42', '28'], correct: 0 },
  { q: '8 × 6 = ?', options: ['42', '48', '54', '46'], correct: 1 },
  { q: '9 × 4 = ?', options: ['32', '38', '36', '40'], correct: 2 },
  { q: '12 × 3 = ?', options: ['36', '33', '39', '30'], correct: 0 },
  { q: '7 × 8 = ?', options: ['54', '58', '52', '56'], correct: 3 },
  { q: '6 × 9 = ?', options: ['54', '56', '52', '48'], correct: 0 },
  { q: '11 × 4 = ?', options: ['48', '42', '44', '40'], correct: 2 },
  { q: '8 × 8 = ?', options: ['62', '66', '64', '68'], correct: 2 },
  { q: '9 × 7 = ?', options: ['63', '61', '67', '56'], correct: 0 },
  { q: '15 ÷ 3 = ?', options: ['3', '4', '5', '6'], correct: 2 },
  { q: '24 ÷ 6 = ?', options: ['3', '4', '5', '6'], correct: 1 },
  { q: '45 ÷ 9 = ?', options: ['4', '5', '6', '7'], correct: 1 },
  { q: '100 - 37 = ?', options: ['67', '63', '73', '57'], correct: 1 },
  { q: '25 + 38 = ?', options: ['63', '53', '73', '58'], correct: 0 },
];

// ===== CHAOS EFFECTS =====
const CHAOS_EFFECTS = {
  helpful: [
    { id: 'wideTrail', name: 'MEGA SAUCE!', icon: '🍅', desc: 'Extra-wide trail!' },
    { id: 'speedBoost', name: 'TURBO PIZZA!', icon: '🚀', desc: 'Speed boost!' },
  ],
  silly: [
    { id: 'slippery', name: 'CHEESE FLOOR!', icon: '🧀', desc: 'Slippery controls!' },
    { id: 'speedSlow', name: 'STICKY SAUCE!', icon: '🍯', desc: 'Everyone slows down!' },
    { id: 'arenaShake', name: 'PIZZA QUAKE!', icon: '🌋', desc: 'Shake shake shake!' },
    { id: 'toppingExplosion', name: 'TOPPING BLAST!', icon: '💥', desc: 'Toppings everywhere!' },
  ],
};

// ===== GAME STATE =====
let state = {
  matchActive: false,
  timeRemaining: CONFIG.matchDuration,
  paused: false,
  
  grid: [],
  entities: [],
  playerIndex: 0,
  
  // Camera position (centered on player)
  camera: { x: 0, y: 0 },
  
  activeEffects: {},
  particles: [],
  
  questionActive: false,
  currentQuestion: null,
  
  lastMoveTime: 0,
  timerInterval: null,
  questionTimeout: null,
  nextQuestionTime: 0,
  
  inputBuffer: null,
  
  canvas: null,
  ctx: null,
  canvasWidth: 0,
  canvasHeight: 0,
  
  // Minimap
  minimapCanvas: null,
  minimapCtx: null,
  lastMinimapUpdate: 0,
};

// ===== DOM ELEMENTS =====
const DOM = {};

// ===== UTILITY FUNCTIONS =====

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function posToIndex(x, y) {
  return y * CONFIG.gridWidth + x;
}

function inBounds(x, y) {
  return x >= 0 && x < CONFIG.gridWidth && y >= 0 && y < CONFIG.gridHeight;
}

function getGrid(x, y) {
  if (!inBounds(x, y)) return -1;
  return state.grid[posToIndex(x, y)];
}

function setGrid(x, y, val) {
  if (inBounds(x, y)) {
    state.grid[posToIndex(x, y)] = val;
  }
}

// ===== SCREEN MANAGEMENT =====

function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`${screenId}-screen`)?.classList.add('active');
}

// ===== ENTITY MANAGEMENT =====

function createEntity(id, isPlayer, startX, startY, colorSet) {
  return {
    id,
    isPlayer,
    x: startX,
    y: startY,
    direction: randChoice(['UP', 'DOWN', 'LEFT', 'RIGHT']),
    trail: [],
    territory: new Set(),
    colors: colorSet,
    alive: true,
    respawnCooldown: 0,
    targetLoopSize: randInt(CONFIG.botLoopSize.min, CONFIG.botLoopSize.max),
    turnsInLoop: 0,
  };
}

function initEntityTerritory(entity) {
  const r = CONFIG.startTerritoryRadius;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const nx = entity.x + dx;
      const ny = entity.y + dy;
      if (inBounds(nx, ny)) {
        const idx = posToIndex(nx, ny);
        if (state.grid[idx] === 0) {
          state.grid[idx] = entity.id;
          entity.territory.add(idx);
        }
      }
    }
  }
}

function isInOwnTerritory(entity) {
  const idx = posToIndex(entity.x, entity.y);
  return entity.territory.has(idx);
}

function getSpawnPosition(existingEntities) {
  const margin = CONFIG.startTerritoryRadius + 3;
  let attempts = 0;
  
  while (attempts < 100) {
    const x = randInt(margin, CONFIG.gridWidth - margin - 1);
    const y = randInt(margin, CONFIG.gridHeight - margin - 1);
    
    let valid = true;
    for (const e of existingEntities) {
      const dist = Math.abs(e.x - x) + Math.abs(e.y - y);
      if (dist < margin * 3) {
        valid = false;
        break;
      }
    }
    
    if (valid) return { x, y };
    attempts++;
  }
  
  return {
    x: randInt(margin, CONFIG.gridWidth - margin - 1),
    y: randInt(margin, CONFIG.gridHeight - margin - 1),
  };
}

// ===== MOVEMENT & COLLISION =====

function moveEntity(entity) {
  if (!entity.alive || entity.respawnCooldown > 0) {
    entity.respawnCooldown--;
    return;
  }
  
  const dir = DIRECTIONS[entity.direction];
  const newX = entity.x + dir.dx;
  const newY = entity.y + dir.dy;
  
  if (!inBounds(newX, newY)) {
    entity.direction = OPPOSITE[entity.direction];
    return;
  }
  
  const trailCollision = checkTrailCollision(newX, newY, entity);
  if (trailCollision) {
    killEntity(trailCollision);
  }
  
  const selfTrailCollision = entity.trail.some(t => t.x === newX && t.y === newY);
  if (selfTrailCollision) {
    killEntity(entity);
    return;
  }
  
  const wasInTerritory = isInOwnTerritory(entity);
  entity.x = newX;
  entity.y = newY;
  const nowInTerritory = isInOwnTerritory(entity);
  
  if (!nowInTerritory) {
    entity.trail.push({ x: newX, y: newY });
  } else if (!wasInTerritory && nowInTerritory && entity.trail.length > 0) {
    claimTerritory(entity);
  }
}

function checkTrailCollision(x, y, movingEntity) {
  for (const entity of state.entities) {
    if (!entity.alive) continue;
    if (entity === movingEntity) continue;
    
    for (const t of entity.trail) {
      if (t.x === x && t.y === y) {
        return entity;
      }
    }
  }
  return null;
}

function killEntity(entity) {
  entity.trail = [];
  
  const territoryPositions = Array.from(entity.territory).map(idx => ({
    x: idx % CONFIG.gridWidth,
    y: Math.floor(idx / CONFIG.gridWidth),
  }));
  
  if (territoryPositions.length > 0) {
    const centerX = Math.round(territoryPositions.reduce((s, p) => s + p.x, 0) / territoryPositions.length);
    const centerY = Math.round(territoryPositions.reduce((s, p) => s + p.y, 0) / territoryPositions.length);
    entity.x = clamp(centerX, 0, CONFIG.gridWidth - 1);
    entity.y = clamp(centerY, 0, CONFIG.gridHeight - 1);
  } else {
    const pos = getSpawnPosition(state.entities.filter(e => e !== entity));
    entity.x = pos.x;
    entity.y = pos.y;
    initEntityTerritory(entity);
  }
  
  entity.respawnCooldown = 10;
  entity.direction = randChoice(['UP', 'DOWN', 'LEFT', 'RIGHT']);
  
  spawnParticles(entity.x, entity.y, entity.colors.main, 20);
}

// ===== TERRITORY CLAIMING =====

function claimTerritory(entity) {
  if (entity.trail.length < 3) {
    entity.trail = [];
    return;
  }
  
  for (const t of entity.trail) {
    const idx = posToIndex(t.x, t.y);
    for (const e of state.entities) {
      e.territory.delete(idx);
    }
    state.grid[idx] = entity.id;
    entity.territory.add(idx);
  }
  
  const enclosed = floodFillEnclosed(entity);
  
  for (const idx of enclosed) {
    for (const e of state.entities) {
      if (e !== entity) e.territory.delete(idx);
    }
    state.grid[idx] = entity.id;
    entity.territory.add(idx);
  }
  
  entity.trail = [];
  
  if (enclosed.length > 10) {
    spawnParticles(entity.x, entity.y, entity.colors.main, 12);
  }
}

function floodFillEnclosed(entity) {
  const visited = new Array(CONFIG.gridWidth * CONFIG.gridHeight).fill(false);
  
  for (const idx of entity.territory) {
    visited[idx] = true;
  }
  
  const reachable = new Set();
  const queue = [];
  
  for (let x = 0; x < CONFIG.gridWidth; x++) {
    queue.push(posToIndex(x, 0));
    queue.push(posToIndex(x, CONFIG.gridHeight - 1));
  }
  for (let y = 0; y < CONFIG.gridHeight; y++) {
    queue.push(posToIndex(0, y));
    queue.push(posToIndex(CONFIG.gridWidth - 1, y));
  }
  
  while (queue.length > 0) {
    const idx = queue.shift();
    if (visited[idx]) continue;
    visited[idx] = true;
    reachable.add(idx);
    
    const x = idx % CONFIG.gridWidth;
    const y = Math.floor(idx / CONFIG.gridWidth);
    
    const neighbors = [
      posToIndex(x + 1, y),
      posToIndex(x - 1, y),
      posToIndex(x, y + 1),
      posToIndex(x, y - 1),
    ];
    
    for (const nIdx of neighbors) {
      const nx = nIdx % CONFIG.gridWidth;
      const ny = Math.floor(nIdx / CONFIG.gridWidth);
      if (inBounds(nx, ny) && !visited[nIdx]) {
        queue.push(nIdx);
      }
    }
  }
  
  const enclosed = [];
  for (let idx = 0; idx < visited.length; idx++) {
    if (!reachable.has(idx) && !entity.territory.has(idx)) {
      enclosed.push(idx);
    }
  }
  
  return enclosed;
}

// ===== BOT AI =====

function updateBotDirection(bot) {
  if (Math.random() > CONFIG.botTurnChance) return;
  
  const inTerritory = isInOwnTerritory(bot);
  
  if (Math.random() < CONFIG.botBadDecisionChance) {
    bot.direction = randChoice(['UP', 'DOWN', 'LEFT', 'RIGHT']);
    return;
  }
  
  const validDirs = Object.keys(DIRECTIONS).filter(d => {
    if (d === OPPOSITE[bot.direction]) return false;
    const dir = DIRECTIONS[d];
    const nx = bot.x + dir.dx;
    const ny = bot.y + dir.dy;
    return inBounds(nx, ny);
  });
  
  if (validDirs.length === 0) {
    bot.direction = OPPOSITE[bot.direction];
    return;
  }
  
  if (inTerritory) {
    if (bot.trail.length === 0 && Math.random() < 0.5) {
      const centerX = Array.from(bot.territory).reduce((s, idx) => s + (idx % CONFIG.gridWidth), 0) / bot.territory.size;
      const centerY = Array.from(bot.territory).reduce((s, idx) => s + Math.floor(idx / CONFIG.gridWidth), 0) / bot.territory.size;
      
      validDirs.sort((a, b) => {
        const da = DIRECTIONS[a];
        const db = DIRECTIONS[b];
        const distA = Math.abs((bot.x + da.dx * 5) - centerX) + Math.abs((bot.y + da.dy * 5) - centerY);
        const distB = Math.abs((bot.x + db.dx * 5) - centerX) + Math.abs((bot.y + db.dy * 5) - centerY);
        return distB - distA;
      });
      
      bot.direction = validDirs[0];
    }
  } else {
    bot.turnsInLoop++;
    
    if (bot.turnsInLoop > bot.targetLoopSize || bot.trail.length > 35) {
      const targetCells = Array.from(bot.territory);
      if (targetCells.length > 0) {
        const target = targetCells[Math.floor(Math.random() * targetCells.length)];
        const tx = target % CONFIG.gridWidth;
        const ty = Math.floor(target / CONFIG.gridWidth);
        
        validDirs.sort((a, b) => {
          const da = DIRECTIONS[a];
          const db = DIRECTIONS[b];
          const distA = Math.abs((bot.x + da.dx) - tx) + Math.abs((bot.y + da.dy) - ty);
          const distB = Math.abs((bot.x + db.dx) - tx) + Math.abs((bot.y + db.dy) - ty);
          return distA - distB;
        });
        
        const safeDir = validDirs.find(d => {
          const dir = DIRECTIONS[d];
          const nx = bot.x + dir.dx;
          const ny = bot.y + dir.dy;
          return !bot.trail.some(t => t.x === nx && t.y === ny);
        });
        
        if (safeDir) {
          bot.direction = safeDir;
        } else {
          bot.direction = validDirs[0];
        }
      }
    } else {
      if (Math.random() < 0.3) {
        const safeDir = validDirs.find(d => {
          const dir = DIRECTIONS[d];
          const nx = bot.x + dir.dx;
          const ny = bot.y + dir.dy;
          return !bot.trail.some(t => t.x === nx && t.y === ny);
        });
        
        if (safeDir) {
          bot.direction = safeDir;
        }
      }
    }
  }
  
  if (isInOwnTerritory(bot)) {
    bot.turnsInLoop = 0;
    bot.targetLoopSize = randInt(CONFIG.botLoopSize.min, CONFIG.botLoopSize.max);
  }
}

// ===== CAMERA =====

function updateCamera() {
  const player = state.entities[state.playerIndex];
  if (!player) return;
  
  // Smooth camera follow
  const targetX = player.x - CONFIG.viewWidth / 2;
  const targetY = player.y - CONFIG.viewHeight / 2;
  
  state.camera.x = lerp(state.camera.x, targetX, 0.15);
  state.camera.y = lerp(state.camera.y, targetY, 0.15);
  
  // Clamp to arena bounds
  state.camera.x = clamp(state.camera.x, 0, CONFIG.gridWidth - CONFIG.viewWidth);
  state.camera.y = clamp(state.camera.y, 0, CONFIG.gridHeight - CONFIG.viewHeight);
}

// ===== EFFECTS SYSTEM =====

function applyEffect(effectId) {
  const duration = CONFIG.effectDurations[effectId] || 3000;
  
  state.activeEffects[effectId] = {
    endTime: Date.now() + duration,
  };
  
  if (effectId === 'arenaShake') {
    document.getElementById('game-screen').classList.add('shake');
    setTimeout(() => {
      document.getElementById('game-screen').classList.remove('shake');
    }, duration);
  }
  
  if (effectId === 'toppingExplosion') {
    for (let i = 0; i < 40; i++) {
      const rx = randInt(0, CONFIG.gridWidth);
      const ry = randInt(0, CONFIG.gridHeight);
      spawnParticles(rx, ry, randChoice(['#d63031', '#fdcb6e', '#00b894', '#2d3436', '#a29bfe']), 3);
    }
  }
  
  updateEffectBanner();
}

function updateEffects() {
  const now = Date.now();
  for (const [effectId, data] of Object.entries(state.activeEffects)) {
    if (now >= data.endTime) {
      delete state.activeEffects[effectId];
    }
  }
  updateEffectBanner();
}

function isEffectActive(effectId) {
  return state.activeEffects[effectId] && Date.now() < state.activeEffects[effectId].endTime;
}

function updateEffectBanner() {
  const activeKeys = Object.keys(state.activeEffects);
  if (activeKeys.length === 0) {
    DOM.effectBanner.classList.add('hidden');
    return;
  }
  
  const effectId = activeKeys[activeKeys.length - 1];
  const allEffects = [...CHAOS_EFFECTS.helpful, ...CHAOS_EFFECTS.silly];
  const effectData = allEffects.find(e => e.id === effectId);
  
  if (effectData) {
    DOM.effectIcon.textContent = effectData.icon;
    DOM.effectText.textContent = effectData.name;
    DOM.effectBanner.classList.remove('hidden');
  }
}

// ===== PARTICLES =====

function spawnParticles(gridX, gridY, color, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: gridX,
      y: gridY,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8,
      color,
      life: 1,
      size: randInt(2, 5),
    });
  }
}

function updateParticles() {
  state.particles = state.particles.filter(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.02;
    p.life -= 0.025;
    return p.life > 0;
  });
}

// ===== QUESTION SYSTEM =====

function showQuestion() {
  if (state.questionActive) return;
  
  state.questionActive = true;
  state.paused = true;
  
  state.currentQuestion = { ...randChoice(QUESTIONS) };
  
  const correctAnswer = state.currentQuestion.options[state.currentQuestion.correct];
  shuffle(state.currentQuestion.options);
  state.currentQuestion.correct = state.currentQuestion.options.indexOf(correctAnswer);
  
  DOM.questionText.textContent = state.currentQuestion.q;
  DOM.questionOptions.innerHTML = '';
  DOM.questionFeedback.classList.add('hidden');
  
  state.currentQuestion.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleAnswer(i));
    DOM.questionOptions.appendChild(btn);
  });
  
  DOM.questionOverlay.classList.remove('hidden');
  
  state.questionTimeout = setTimeout(() => {
    handleAnswer(-1);
  }, CONFIG.questionDuration);
}

function handleAnswer(selectedIndex) {
  if (!state.questionActive) return;
  
  clearTimeout(state.questionTimeout);
  
  const isCorrect = selectedIndex === state.currentQuestion.correct;
  
  const buttons = DOM.questionOptions.querySelectorAll('.option-btn');
  buttons.forEach((btn, i) => {
    btn.disabled = true;
    if (i === state.currentQuestion.correct) {
      btn.classList.add('correct');
    } else if (i === selectedIndex && !isCorrect) {
      btn.classList.add('incorrect');
    }
  });
  
  let effect;
  if (isCorrect) {
    effect = Math.random() < 0.6 
      ? randChoice(CHAOS_EFFECTS.helpful)
      : randChoice(CHAOS_EFFECTS.silly);
    DOM.questionFeedback.textContent = `✓ CORRECT! ${effect.icon} ${effect.name}`;
    DOM.questionFeedback.className = 'question-feedback correct';
  } else {
    effect = Math.random() < 0.25
      ? randChoice(CHAOS_EFFECTS.helpful)
      : randChoice(CHAOS_EFFECTS.silly);
    DOM.questionFeedback.textContent = `✗ WRONG! ${effect.icon} ${effect.name}`;
    DOM.questionFeedback.className = 'question-feedback incorrect';
  }
  
  DOM.questionFeedback.classList.remove('hidden');
  
  setTimeout(() => {
    applyEffect(effect.id);
  }, 500);
  
  setTimeout(() => {
    DOM.questionOverlay.classList.add('hidden');
    state.questionActive = false;
    state.paused = false;
    state.nextQuestionTime = Date.now() + CONFIG.questionInterval;
  }, 1500);
}

// ===== HUD UPDATES =====

function updateHUD() {
  DOM.timer.textContent = state.timeRemaining;
  DOM.timer.classList.toggle('warning', state.timeRemaining <= 10);
  
  const totalCells = CONFIG.gridWidth * CONFIG.gridHeight;
  
  const player = state.entities[state.playerIndex];
  const playerPercent = Math.round((player.territory.size / totalCells) * 100);
  DOM.playerPercent.textContent = `${playerPercent}%`;
  
  DOM.botScores.innerHTML = '';
  const bots = state.entities.filter((e, i) => i !== state.playerIndex);
  bots.forEach((bot) => {
    const botPercent = Math.round((bot.territory.size / totalCells) * 100);
    const row = document.createElement('div');
    row.className = 'bot-score-row';
    row.innerHTML = `
      <span class="bot-dot" style="background: ${bot.colors.main}"></span>
      <span class="bot-percent">${botPercent}%</span>
    `;
    DOM.botScores.appendChild(row);
  });
}

// ===== RENDERING (2.5D Deep Dish Style) =====

function render() {
  const ctx = state.ctx;
  const cellSize = CONFIG.cellSize;
  const blockH = CONFIG.blockHeight;
  
  // Camera offset
  const camX = state.camera.x;
  const camY = state.camera.y;
  
  // Shake effect
  let shakeX = 0, shakeY = 0;
  if (isEffectActive('arenaShake')) {
    shakeX = (Math.random() - 0.5) * 8;
    shakeY = (Math.random() - 0.5) * 8;
  }
  
  ctx.save();
  ctx.translate(shakeX, shakeY);
  
  // Clear canvas with arena background
  ctx.fillStyle = COLORS.arena;
  ctx.fillRect(0, 0, state.canvasWidth, state.canvasHeight);
  
  // Calculate visible range
  const startX = Math.floor(camX);
  const startY = Math.floor(camY);
  const endX = Math.ceil(camX + CONFIG.viewWidth) + 1;
  const endY = Math.ceil(camY + CONFIG.viewHeight) + 1;
  
  // Draw grid lines
  ctx.strokeStyle = COLORS.arenaLines;
  ctx.lineWidth = 1;
  for (let x = startX; x <= endX; x++) {
    const screenX = (x - camX) * cellSize;
    ctx.beginPath();
    ctx.moveTo(screenX, 0);
    ctx.lineTo(screenX, state.canvasHeight);
    ctx.stroke();
  }
  for (let y = startY; y <= endY; y++) {
    const screenY = (y - camY) * cellSize;
    ctx.beginPath();
    ctx.moveTo(0, screenY);
    ctx.lineTo(state.canvasWidth, screenY);
    ctx.stroke();
  }
  
  // Draw territories (with 3D effect - draw from back to front)
  for (let y = startY; y <= endY; y++) {
    for (let x = startX; x <= endX; x++) {
      if (!inBounds(x, y)) continue;
      
      const gridVal = state.grid[posToIndex(x, y)];
      if (gridVal > 0) {
        const entity = state.entities.find(e => e.id === gridVal);
        if (entity) {
          const screenX = (x - camX) * cellSize;
          const screenY = (y - camY) * cellSize;
          
          // Side face (3D depth)
          ctx.fillStyle = entity.colors.territory;
          ctx.fillRect(screenX, screenY + cellSize, cellSize, blockH);
          
          // Top face (brighter)
          ctx.fillStyle = entity.colors.territoryTop;
          ctx.fillRect(screenX, screenY, cellSize, cellSize);
        }
      }
    }
  }
  
  // Draw trails (with 3D effect)
  for (const entity of state.entities) {
    if (entity.trail.length === 0) continue;
    
    const trailWidth = isEffectActive('wideTrail') && entity.isPlayer 
      ? CONFIG.wideTrailWidth 
      : CONFIG.trailWidth;
    
    for (const t of entity.trail) {
      if (t.x < startX - 1 || t.x > endX + 1 || t.y < startY - 1 || t.y > endY + 1) continue;
      
      const screenX = (t.x - camX) * cellSize - (trailWidth - 1) * cellSize / 2;
      const screenY = (t.y - camY) * cellSize - (trailWidth - 1) * cellSize / 2;
      const size = cellSize * trailWidth;
      
      // Side face
      ctx.fillStyle = entity.colors.dark;
      ctx.fillRect(screenX, screenY + size, size, blockH);
      
      // Top face
      ctx.fillStyle = entity.colors.trail;
      ctx.fillRect(screenX, screenY, size, size);
      
      // Highlight
      ctx.fillStyle = entity.colors.light;
      ctx.fillRect(screenX + 2, screenY + 2, size / 3, size / 3);
    }
  }
  
  // Draw entity heads (pizza toppings!) - render player last to be on top
  const sortedEntities = [...state.entities].sort((a, b) => {
    if (a.isPlayer) return 1;
    if (b.isPlayer) return -1;
    return 0;
  });
  
  for (const entity of sortedEntities) {
    if (!entity.alive || entity.respawnCooldown > 0) continue;
    
    const screenX = (entity.x - camX) * cellSize + cellSize / 2;
    const screenY = (entity.y - camY) * cellSize + cellSize / 2;
    
    // Skip if off screen
    if (screenX < -30 || screenX > state.canvasWidth + 30 || 
        screenY < -30 || screenY > state.canvasHeight + 30) continue;
    
    const radius = cellSize * 0.9;
    
    // Shadow
    ctx.fillStyle = COLORS.arenaShadow;
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + blockH + 3, radius, radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // 3D body (cylinder-ish)
    ctx.fillStyle = entity.colors.dark;
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + blockH, radius, radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Main circle (top)
    ctx.beginPath();
    ctx.arc(screenX, screenY, radius, 0, Math.PI * 2);
    ctx.fillStyle = entity.colors.main;
    ctx.fill();
    
    // Inner circle (lighter)
    ctx.beginPath();
    ctx.arc(screenX, screenY, radius - 4, 0, Math.PI * 2);
    ctx.fillStyle = entity.colors.light;
    ctx.fill();
    
    // Center dot
    ctx.beginPath();
    ctx.arc(screenX, screenY, radius - 8, 0, Math.PI * 2);
    ctx.fillStyle = entity.colors.head;
    ctx.fill();
    
    // Direction indicator
    const dir = DIRECTIONS[entity.direction];
    ctx.beginPath();
    ctx.arc(screenX + dir.dx * 6, screenY + dir.dy * 6, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
    
    // === PLAYER INDICATOR ===
    if (entity.isPlayer) {
      // Pulsing glow ring
      const pulseTime = Date.now() / 200;
      const pulseScale = 1 + Math.sin(pulseTime) * 0.15;
      
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(screenX, screenY, radius * pulseScale + 6, 0, Math.PI * 2);
      ctx.stroke();
      
      // Arrow above player
      const arrowY = screenY - radius - 20 + Math.sin(pulseTime * 1.5) * 4;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(screenX, arrowY + 12);
      ctx.lineTo(screenX - 8, arrowY);
      ctx.lineTo(screenX + 8, arrowY);
      ctx.closePath();
      ctx.fill();
      
      // "YOU" label
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Chewy, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', screenX, arrowY - 6);
      
      // Outer glow
      ctx.shadowColor = entity.colors.main;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(screenX, screenY, radius + 2, 0, Math.PI * 2);
      ctx.strokeStyle = entity.colors.main;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }
  
  // Draw particles
  for (const p of state.particles) {
    const screenX = (p.x - camX) * cellSize;
    const screenY = (p.y - camY) * cellSize;
    
    if (screenX < -20 || screenX > state.canvasWidth + 20 || 
        screenY < -20 || screenY > state.canvasHeight + 20) continue;
    
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(screenX, screenY, p.size * p.life * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  
  // Draw arena border indicator when near edge
  const player = state.entities[state.playerIndex];
  const edgeMargin = 5;
  ctx.strokeStyle = 'rgba(139, 0, 0, 0.6)';
  ctx.lineWidth = 4;
  
  if (player.x < edgeMargin) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, state.canvasHeight);
    ctx.stroke();
  }
  if (player.x > CONFIG.gridWidth - edgeMargin) {
    ctx.beginPath();
    ctx.moveTo(state.canvasWidth, 0);
    ctx.lineTo(state.canvasWidth, state.canvasHeight);
    ctx.stroke();
  }
  if (player.y < edgeMargin) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(state.canvasWidth, 0);
    ctx.stroke();
  }
  if (player.y > CONFIG.gridHeight - edgeMargin) {
    ctx.beginPath();
    ctx.moveTo(0, state.canvasHeight);
    ctx.lineTo(state.canvasWidth, state.canvasHeight);
    ctx.stroke();
  }
  
  ctx.restore();
}

// ===== MINIMAP RENDERING =====

function renderMinimap() {
  const ctx = state.minimapCtx;
  const w = CONFIG.minimapWidth;
  const h = CONFIG.minimapHeight;
  
  // Scale factors
  const scaleX = w / CONFIG.gridWidth;
  const scaleY = h / CONFIG.gridHeight;
  const cellW = Math.max(1, Math.ceil(scaleX));
  const cellH = Math.max(1, Math.ceil(scaleY));
  
  // Clear with arena background
  ctx.fillStyle = COLORS.arena;
  ctx.fillRect(0, 0, w, h);
  
  // Draw territories (iterate grid)
  for (let y = 0; y < CONFIG.gridHeight; y++) {
    for (let x = 0; x < CONFIG.gridWidth; x++) {
      const gridVal = state.grid[posToIndex(x, y)];
      if (gridVal > 0) {
        const entity = state.entities.find(e => e.id === gridVal);
        if (entity) {
          ctx.fillStyle = entity.colors.main;
          ctx.globalAlpha = 0.6;
          ctx.fillRect(
            Math.floor(x * scaleX),
            Math.floor(y * scaleY),
            cellW,
            cellH
          );
        }
      }
    }
  }
  ctx.globalAlpha = 1;
  
  // Draw trails (brighter, on top of territory)
  for (const entity of state.entities) {
    if (entity.trail.length === 0) continue;
    
    ctx.fillStyle = entity.colors.trail;
    for (const t of entity.trail) {
      ctx.fillRect(
        Math.floor(t.x * scaleX),
        Math.floor(t.y * scaleY),
        cellW + 1,
        cellH + 1
      );
    }
  }
  
  // Draw camera viewport rectangle
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(
    Math.floor(state.camera.x * scaleX),
    Math.floor(state.camera.y * scaleY),
    Math.ceil(CONFIG.viewWidth * scaleX),
    Math.ceil(CONFIG.viewHeight * scaleY)
  );
  
  // Draw entity positions as dots
  for (const entity of state.entities) {
    if (!entity.alive || entity.respawnCooldown > 0) continue;
    
    const dotX = entity.x * scaleX;
    const dotY = entity.y * scaleY;
    
    if (entity.isPlayer) {
      // Player: larger dot with white ring
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = entity.colors.main;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3.5, 0, Math.PI * 2);
      ctx.fill();
      
      // Pulsing indicator
      const pulse = 1 + Math.sin(Date.now() / 200) * 0.3;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 6 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Bot: smaller dot
      ctx.fillStyle = entity.colors.main;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
      ctx.fill();
      
      // White border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  
  // Draw arena border
  ctx.strokeStyle = 'rgba(139, 69, 19, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, w, h);
}

// ===== GAME LOOP =====

function gameLoop(timestamp) {
  if (!state.matchActive) return;
  
  updateEffects();
  updateParticles();
  updateCamera();
  
  let moveInterval = CONFIG.moveTickMs;
  if (isEffectActive('speedBoost')) {
    moveInterval *= 0.6;
  }
  if (isEffectActive('speedSlow')) {
    moveInterval *= 1.5;
  }
  
  if (!state.paused && timestamp - state.lastMoveTime >= moveInterval) {
    state.lastMoveTime = timestamp;
    
    const player = state.entities[state.playerIndex];
    if (state.inputBuffer && player.alive) {
      if (!isEffectActive('slippery') || Math.random() < 0.5) {
        player.direction = state.inputBuffer;
      }
      state.inputBuffer = null;
    }
    
    for (const entity of state.entities) {
      if (!entity.isPlayer && entity.alive) {
        updateBotDirection(entity);
      }
    }
    
    for (const entity of state.entities) {
      moveEntity(entity);
    }
  }
  
  if (!state.questionActive && Date.now() >= state.nextQuestionTime) {
    showQuestion();
  }
  
  updateHUD();
  render();
  
  // Update minimap at throttled interval (performance optimization)
  const now = Date.now();
  if (now - state.lastMinimapUpdate >= CONFIG.minimapUpdateInterval) {
    state.lastMinimapUpdate = now;
    renderMinimap();
  }
  
  requestAnimationFrame(gameLoop);
}

// ===== MATCH MANAGEMENT =====

function startMatch() {
  showScreen('game');
  
  state.matchActive = true;
  state.timeRemaining = CONFIG.matchDuration;
  state.paused = false;
  state.grid = new Array(CONFIG.gridWidth * CONFIG.gridHeight).fill(0);
  state.entities = [];
  state.activeEffects = {};
  state.particles = [];
  state.questionActive = false;
  state.inputBuffer = null;
  state.lastMoveTime = 0;
  state.nextQuestionTime = Date.now() + CONFIG.questionInterval;
  
  // Create player near center
  const playerPos = { 
    x: Math.floor(CONFIG.gridWidth / 2), 
    y: Math.floor(CONFIG.gridHeight / 2) 
  };
  const player = createEntity(1, true, playerPos.x, playerPos.y, COLORS.player);
  state.entities.push(player);
  state.playerIndex = 0;
  initEntityTerritory(player);
  
  // Initialize camera on player
  state.camera.x = player.x - CONFIG.viewWidth / 2;
  state.camera.y = player.y - CONFIG.viewHeight / 2;
  
  // Create bots
  for (let i = 0; i < CONFIG.botCount; i++) {
    const botPos = getSpawnPosition(state.entities);
    const bot = createEntity(i + 2, false, botPos.x, botPos.y, COLORS.bots[i % COLORS.bots.length]);
    state.entities.push(bot);
    initEntityTerritory(bot);
  }
  
  resizeCanvas();
  
  DOM.effectBanner.classList.add('hidden');
  DOM.questionOverlay.classList.add('hidden');
  updateHUD();
  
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
  
  const totalCells = CONFIG.gridWidth * CONFIG.gridHeight;
  const scores = state.entities.map((e, i) => ({
    index: i,
    isPlayer: e.isPlayer,
    territory: e.territory.size,
    percent: Math.round((e.territory.size / totalCells) * 100),
    colors: e.colors,
  }));
  
  scores.sort((a, b) => b.territory - a.territory);
  
  const playerScore = scores.find(s => s.isPlayer);
  const playerRank = scores.indexOf(playerScore) + 1;
  const isWinner = playerRank === 1;
  
  DOM.endTitle.textContent = isWinner ? 'YOU WIN!' : 'GAME OVER!';
  DOM.endTitle.className = `game-title end-title ${isWinner ? 'win' : 'lose'}`;
  
  if (isWinner) {
    DOM.endMessage.textContent = `You claimed ${playerScore.percent}% of the arena!`;
  } else {
    DOM.endMessage.textContent = `You placed #${playerRank} with ${playerScore.percent}%`;
  }
  
  DOM.endStats.innerHTML = scores.map((s, i) => `
    <div class="stat-row ${s.isPlayer ? 'player-row' : ''}">
      <span class="stat-label">
        <span class="stat-dot" style="background: ${s.colors.main}"></span>
        ${s.isPlayer ? '🍕 YOU' : `Bot ${s.index}`}
      </span>
      <span class="stat-value ${i === 0 ? 'winner' : ''}">${s.percent}%</span>
    </div>
  `).join('');
  
  showScreen('end');
}

// ===== INPUT HANDLING =====

function handleKeyDown(e) {
  if (!state.matchActive || state.questionActive) return;
  
  const dir = DIR_KEYS[e.key];
  if (!dir) return;
  
  e.preventDefault();
  
  const player = state.entities[state.playerIndex];
  
  if (dir === OPPOSITE[player.direction]) return;
  
  state.inputBuffer = dir;
}

// ===== CANVAS SIZING =====

function resizeCanvas() {
  const wrapper = document.getElementById('arena-wrapper');
  const maxWidth = wrapper.clientWidth - 20;
  const maxHeight = wrapper.clientHeight - 20;
  
  // Calculate canvas size based on view area
  const targetWidth = CONFIG.viewWidth * CONFIG.cellSize;
  const targetHeight = CONFIG.viewHeight * CONFIG.cellSize;
  
  const aspectRatio = targetWidth / targetHeight;
  
  let width = maxWidth;
  let height = width / aspectRatio;
  
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }
  
  state.canvasWidth = targetWidth;
  state.canvasHeight = targetHeight;
  state.canvas.width = targetWidth;
  state.canvas.height = targetHeight;
  state.canvas.style.width = `${width}px`;
  state.canvas.style.height = `${height}px`;
}

// ===== INITIALIZATION =====

function init() {
  DOM.startScreen = document.getElementById('start-screen');
  DOM.gameScreen = document.getElementById('game-screen');
  DOM.endScreen = document.getElementById('end-screen');
  DOM.startBtn = document.getElementById('start-btn');
  DOM.playAgainBtn = document.getElementById('play-again-btn');
  DOM.timer = document.getElementById('timer');
  DOM.playerPercent = document.getElementById('player-percent');
  DOM.botScores = document.getElementById('bot-scores');
  DOM.effectBanner = document.getElementById('effect-banner');
  DOM.effectIcon = document.getElementById('effect-icon');
  DOM.effectText = document.getElementById('effect-text');
  DOM.questionOverlay = document.getElementById('question-overlay');
  DOM.questionText = document.getElementById('question-text');
  DOM.questionOptions = document.getElementById('question-options');
  DOM.questionFeedback = document.getElementById('question-feedback');
  DOM.endTitle = document.getElementById('end-title');
  DOM.endMessage = document.getElementById('end-message');
  DOM.endStats = document.getElementById('end-stats');
  
  state.canvas = document.getElementById('game-canvas');
  state.ctx = state.canvas.getContext('2d');
  
  // Setup minimap canvas
  state.minimapCanvas = document.getElementById('minimap');
  state.minimapCtx = state.minimapCanvas.getContext('2d');
  state.minimapCanvas.width = CONFIG.minimapWidth;
  state.minimapCanvas.height = CONFIG.minimapHeight;
  
  DOM.startBtn.addEventListener('click', startMatch);
  DOM.playAgainBtn.addEventListener('click', startMatch);
  document.addEventListener('keydown', handleKeyDown);
  window.addEventListener('resize', () => {
    if (state.matchActive) resizeCanvas();
  });
  
  showScreen('start');
}

document.addEventListener('DOMContentLoaded', init);
