/**
 * Treasure Dig Duel - 1v1 Earthy Edition
 * Race the bot to find the diamond with math duels and sabotage!
 */

// ===== CONFIGURATION =====
const CONFIG = {
  gridSize: 8,
  matchDuration: 60,
  
  // Dig budget
  startingDigs: 4,
  correctAnswerDigs: 2,
  incorrectAnswerDigs: 1,
  
  // Bot behavior
  botStartDigs: 4,
  botDigInterval: 2500,
  botRefillInterval: 7000,
  botRefillAmount: 2,
  
  // Power-up charges
  powerups: {
    radar: 2,
    bonus: 1,
    scan: 2,
    wild: 1
  },
  
  // Near-miss threshold
  nearMissThreshold: 2,
  
  // Loot chances (when digging empty tiles)
  lootChance: 0.2,        // 20% chance of small loot
  mudChance: 0.08,        // 8% chance of mud ball
  stealChance: 0.05,      // 5% chance of thief glove
  
  // Duel settings
  duelInterval: 15000,    // Duel every ~15 seconds
  duelChance: 0.6,        // 60% chance when checked
  duelDuration: 6000,     // 6 seconds to answer
  botDuelMinTime: 2000,   // Bot answers between 2-5 seconds
  botDuelMaxTime: 5000,
  botDuelCorrectChance: 0.7,
  
  // Sabotage
  mudStunDuration: 4000,  // 4 seconds stun
  
  // Chaos
  chaosInterval: 18000,
  chaosChance: 0.5,
};

// ===== LOOT ITEMS =====
const LOOT_ITEMS = [
  { icon: '🪙', name: 'Old Coin', points: 1 },
  { icon: '🦴', name: 'Fossil', points: 1 },
  { icon: '💍', name: 'Ring', points: 2 },
  { icon: '🏺', name: 'Artifact', points: 2 },
  { icon: '🗝️', name: 'Key', points: 1 },
];

// ===== BOT CHAT MESSAGES =====
const BOT_CHAT = {
  start: ["Let's dig!", "I'll find it first!", "Ready to lose?"],
  digging: ["Hmm...", "Where is it?", "Digging..."],
  nearMiss: ["So close!", "I feel it!", "Almost!"],
  gotLoot: ["Ooh, shiny!", "Nice find!", "Treasure?"],
  stunned: ["Ugh!", "Hey!", "Not fair!"],
  stolen: ["My digs!", "Thief!", "Ouch!"],
  winning: ["I'm winning!", "Too easy!", "Haha!"],
  losing: ["No way!", "Lucky...", "Grr..."],
  duelWin: ["Too slow!", "I win!", "Easy math!"],
  duelLose: ["What?!", "Lucky guess!", "Hmph!"],
};

// ===== GAME STATE =====
let state = {
  matchActive: false,
  timeRemaining: CONFIG.matchDuration,
  treasurePos: { row: 0, col: 0 },
  
  // Player
  playerDigs: CONFIG.startingDigs,
  playerDigHistory: [],
  playerClosestDist: Infinity,
  playerLootScore: 0,
  playerMudBalls: 0,
  playerStealGloves: 0,
  
  // Bot
  botDigs: CONFIG.botStartDigs,
  botDigHistory: [],
  botClosestDist: Infinity,
  botStunned: false,
  botStunTimeout: null,
  
  // Power-ups
  powerups: { ...CONFIG.powerups },
  activePowerup: null,
  
  // Question/Duel state
  questionActive: false,
  duelActive: false,
  duelTimeout: null,
  duelBotTimeout: null,
  duelAnswered: false,
  
  // Chaos
  chaosActive: null,
  goldRushActive: false,
  
  // Intervals
  timerInterval: null,
  botDigInterval: null,
  botRefillInterval: null,
  duelInterval: null,
  chaosInterval: null,
  botChatTimeout: null,
  
  // Grid
  tileMapping: [],
};

// ===== DOM ELEMENTS =====
const DOM = {
  startScreen: document.getElementById('start-screen'),
  gameScreen: document.getElementById('game-screen'),
  endScreen: document.getElementById('end-screen'),
  
  startGameBtn: document.getElementById('start-game-btn'),
  
  playerDigs: document.getElementById('player-digs'),
  botDigs: document.getElementById('bot-digs'),
  timer: document.getElementById('timer'),
  gameMessage: document.getElementById('game-message'),
  digGrid: document.getElementById('dig-grid'),
  
  // Duel
  duelBanner: document.getElementById('duel-banner'),
  duelQuestion: document.getElementById('duel-question'),
  duelOptions: document.getElementById('duel-options'),
  duelTimerFill: document.getElementById('duel-timer-fill'),
  duelPlayerStatus: document.getElementById('duel-player-status'),
  duelBotStatus: document.getElementById('duel-bot-status'),
  
  // Chaos
  chaosBanner: document.getElementById('chaos-banner'),
  chaosIcon: document.getElementById('chaos-icon'),
  chaosText: document.getElementById('chaos-text'),
  
  // Bot
  botAvatar: document.getElementById('bot-avatar'),
  botStatus: document.getElementById('bot-status'),
  botChat: document.getElementById('bot-chat'),
  botChatText: document.getElementById('bot-chat-text'),
  
  // Items
  itemMud: document.getElementById('item-mud'),
  itemSteal: document.getElementById('item-steal'),
  mudCount: document.getElementById('mud-count'),
  stealCount: document.getElementById('steal-count'),
  
  // Mode
  modeIndicator: document.getElementById('mode-indicator'),
  modeText: document.getElementById('mode-text'),
  
  // Power-ups
  powerupRadar: document.getElementById('powerup-radar'),
  powerupBonus: document.getElementById('powerup-bonus'),
  powerupScan: document.getElementById('powerup-scan'),
  powerupWild: document.getElementById('powerup-wild'),
  cancelPowerup: document.getElementById('cancel-powerup'),
  radarCharges: document.getElementById('radar-charges'),
  bonusCharges: document.getElementById('bonus-charges'),
  scanCharges: document.getElementById('scan-charges'),
  wildCharges: document.getElementById('wild-charges'),
  
  // Proximity
  proxYou: document.getElementById('prox-you'),
  proxBot: document.getElementById('prox-bot'),
  
  // Question overlay
  questionOverlay: document.getElementById('question-overlay'),
  questionText: document.getElementById('question-text'),
  questionOptions: document.getElementById('question-options'),
  questionFeedback: document.getElementById('question-feedback'),
  
  // Effects
  confettiContainer: document.getElementById('confetti-container'),
  effectOverlay: document.getElementById('effect-overlay'),
  effectText: document.getElementById('effect-text'),
  
  // End
  endTitle: document.getElementById('end-title'),
  endMessage: document.getElementById('end-message'),
  endStats: document.getElementById('end-stats'),
  playAgainBtn: document.getElementById('play-again-btn'),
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

function randChoice(arr) {
  return arr[randInt(0, arr.length - 1)];
}

function manhattanDist(pos1, pos2) {
  return Math.abs(pos1.row - pos2.row) + Math.abs(pos1.col - pos2.col);
}

function posToIndex(row, col) {
  return row * CONFIG.gridSize + col;
}

function indexToPos(index) {
  return {
    row: Math.floor(index / CONFIG.gridSize),
    col: index % CONFIG.gridSize
  };
}

function isTileDug(row, col) {
  return state.playerDigHistory.some(d => d.row === row && d.col === col) ||
         state.botDigHistory.some(d => d.row === row && d.col === col);
}

function showMessage(text, highlight = false, duration = 2000) {
  DOM.gameMessage.textContent = text;
  DOM.gameMessage.classList.toggle('highlight', highlight);
  if (duration > 0) {
    setTimeout(() => {
      if (DOM.gameMessage.textContent === text) {
        DOM.gameMessage.textContent = 'Dig to find the 💎 diamond!';
        DOM.gameMessage.classList.remove('highlight');
      }
    }, duration);
  }
}

function screenShake() {
  DOM.gameScreen.classList.add('shake');
  setTimeout(() => DOM.gameScreen.classList.remove('shake'), 500);
}

function showEffect(text, duration = 1500) {
  DOM.effectText.textContent = text;
  DOM.effectOverlay.classList.remove('hidden');
  setTimeout(() => DOM.effectOverlay.classList.add('hidden'), duration);
}

function spawnConfetti() {
  const colors = ['#ffd700', '#ff4757', '#2ecc71', '#3498db', '#9b59b6', '#e67e22'];
  for (let i = 0; i < 60; i++) {
    setTimeout(() => {
      const confetti = document.createElement('div');
      confetti.className = 'confetti';
      confetti.style.left = Math.random() * 100 + '%';
      confetti.style.background = randChoice(colors);
      confetti.style.animationDuration = (2 + Math.random() * 2) + 's';
      DOM.confettiContainer.appendChild(confetti);
      setTimeout(() => confetti.remove(), 3000);
    }, i * 40);
  }
}

// ===== BOT CHAT =====

function botSay(category) {
  clearTimeout(state.botChatTimeout);
  DOM.botChatText.textContent = randChoice(BOT_CHAT[category]);
  DOM.botChat.classList.remove('hidden');
  state.botChatTimeout = setTimeout(() => {
    DOM.botChat.classList.add('hidden');
  }, 2500);
}

// ===== SCREEN MANAGEMENT =====

function showScreen(screenId) {
  [DOM.startScreen, DOM.gameScreen, DOM.endScreen].forEach(s => s.classList.remove('active'));
  if (screenId === 'start') DOM.startScreen.classList.add('active');
  else if (screenId === 'game') DOM.gameScreen.classList.add('active');
  else if (screenId === 'end') DOM.endScreen.classList.add('active');
}

// ===== MATH QUESTION GENERATOR =====

function generateMathQuestion() {
  const f1 = randInt(2, 12);
  const f2 = randInt(2, 12);
  const correct = f1 * f2;
  
  const wrongSet = new Set();
  while (wrongSet.size < 3) {
    const offset = randInt(-12, 12);
    const wrong = correct + offset;
    if (wrong !== correct && wrong > 0) wrongSet.add(wrong);
  }
  
  const options = shuffle([correct, ...wrongSet]);
  return {
    q: `${f1} × ${f2} = ?`,
    options: options.map(String),
    correct: options.indexOf(correct)
  };
}

// ===== GRID =====

function createGrid() {
  DOM.digGrid.innerHTML = '';
  DOM.digGrid.style.gridTemplateColumns = `repeat(${CONFIG.gridSize}, 1fr)`;
  DOM.digGrid.className = 'dig-grid';
  
  const total = CONFIG.gridSize * CONFIG.gridSize;
  state.tileMapping = Array.from({ length: total }, (_, i) => i);
  
  for (let i = 0; i < total; i++) {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.visualIndex = i;
    tile.addEventListener('click', () => handleTileClick(i));
    DOM.digGrid.appendChild(tile);
  }
}

function getTile(visualIndex) {
  return DOM.digGrid.querySelector(`[data-visual-index="${visualIndex}"]`);
}

function getVisualIndex(logicalIndex) {
  return state.tileMapping.indexOf(logicalIndex);
}

function getLogicalIndex(visualIndex) {
  return state.tileMapping[visualIndex];
}

function placeTreasure() {
  state.treasurePos = {
    row: randInt(0, CONFIG.gridSize - 1),
    col: randInt(0, CONFIG.gridSize - 1)
  };
}

// ===== PROXIMITY METER =====

function updateProximity() {
  const maxDist = CONFIG.gridSize * 2;
  
  // Player proximity (inverse - closer = higher %)
  const playerPct = state.playerClosestDist === Infinity ? 0 :
    Math.max(0, (1 - state.playerClosestDist / maxDist) * 100);
  
  // Bot proximity
  const botPct = state.botClosestDist === Infinity ? 0 :
    Math.max(0, (1 - state.botClosestDist / maxDist) * 100);
  
  DOM.proxYou.style.width = playerPct + '%';
  DOM.proxBot.style.width = botPct + '%';
}

// ===== MATCH LOGIC =====

function startMatch() {
  showScreen('game');
  
  // Reset state
  state.matchActive = true;
  state.timeRemaining = CONFIG.matchDuration;
  state.playerDigs = CONFIG.startingDigs;
  state.playerDigHistory = [];
  state.playerClosestDist = Infinity;
  state.playerLootScore = 0;
  state.playerMudBalls = 0;
  state.playerStealGloves = 0;
  state.botDigs = CONFIG.botStartDigs;
  state.botDigHistory = [];
  state.botClosestDist = Infinity;
  state.botStunned = false;
  state.powerups = { ...CONFIG.powerups };
  state.activePowerup = null;
  state.questionActive = false;
  state.duelActive = false;
  state.duelAnswered = false;
  state.chaosActive = null;
  state.goldRushActive = false;
  
  // Update UI
  updateDigDisplay();
  updatePowerupDisplay();
  updateItemDisplay();
  updateProximity();
  DOM.timer.textContent = state.timeRemaining;
  DOM.timer.classList.remove('warning');
  DOM.gameMessage.textContent = 'Dig to find the 💎 diamond!';
  DOM.chaosBanner.classList.add('hidden');
  DOM.duelBanner.classList.add('hidden');
  DOM.modeIndicator.classList.add('hidden');
  DOM.cancelPowerup.classList.add('hidden');
  DOM.questionOverlay.classList.add('hidden');
  DOM.effectOverlay.classList.add('hidden');
  DOM.botChat.classList.add('hidden');
  DOM.botAvatar.classList.remove('stunned');
  DOM.botStatus.textContent = '';
  DOM.confettiContainer.innerHTML = '';
  
  createGrid();
  placeTreasure();
  startTimers();
  
  botSay('start');
}

function startTimers() {
  // Main timer
  state.timerInterval = setInterval(() => {
    if (state.questionActive || state.duelActive) return;
    
    state.timeRemaining--;
    DOM.timer.textContent = state.timeRemaining;
    
    if (state.timeRemaining <= 10) DOM.timer.classList.add('warning');
    if (state.timeRemaining <= 0) endMatch(null);
  }, 1000);
  
  // Bot dig
  state.botDigInterval = setInterval(() => {
    if (state.matchActive && !state.questionActive && !state.duelActive && !state.botStunned) {
      botDig();
    }
  }, CONFIG.botDigInterval);
  
  // Bot refill
  state.botRefillInterval = setInterval(() => {
    if (state.matchActive && !state.duelActive && state.botDigs < 2) {
      state.botDigs += CONFIG.botRefillAmount;
      DOM.botDigs.textContent = state.botDigs;
    }
  }, CONFIG.botRefillInterval);
  
  // Math duel trigger
  state.duelInterval = setInterval(() => {
    if (state.matchActive && !state.questionActive && !state.duelActive && Math.random() < CONFIG.duelChance) {
      triggerDuel();
    }
  }, CONFIG.duelInterval);
  
  // Chaos events
  state.chaosInterval = setInterval(() => {
    if (state.matchActive && !state.duelActive && !state.chaosActive && Math.random() < CONFIG.chaosChance) {
      triggerChaos();
    }
  }, CONFIG.chaosInterval);
}

function stopTimers() {
  clearInterval(state.timerInterval);
  clearInterval(state.botDigInterval);
  clearInterval(state.botRefillInterval);
  clearInterval(state.duelInterval);
  clearInterval(state.chaosInterval);
  clearTimeout(state.duelTimeout);
  clearTimeout(state.duelBotTimeout);
  clearTimeout(state.botStunTimeout);
  clearTimeout(state.botChatTimeout);
}

function updateDigDisplay() {
  DOM.playerDigs.textContent = state.playerDigs;
  DOM.botDigs.textContent = state.botDigs;
}

function updatePowerupDisplay() {
  DOM.radarCharges.textContent = state.powerups.radar;
  DOM.bonusCharges.textContent = state.powerups.bonus;
  DOM.scanCharges.textContent = state.powerups.scan;
  DOM.wildCharges.textContent = state.powerups.wild;
  
  const disabled = state.activePowerup !== null;
  DOM.powerupRadar.disabled = state.powerups.radar <= 0 || disabled;
  DOM.powerupBonus.disabled = state.powerups.bonus <= 0 || disabled;
  DOM.powerupScan.disabled = state.powerups.scan <= 0 || disabled;
  DOM.powerupWild.disabled = state.powerups.wild <= 0 || disabled;
}

function updateItemDisplay() {
  DOM.mudCount.textContent = state.playerMudBalls;
  DOM.stealCount.textContent = state.playerStealGloves;
  
  DOM.itemMud.classList.toggle('has-item', state.playerMudBalls > 0);
  DOM.itemMud.classList.toggle('disabled', state.playerMudBalls <= 0);
  DOM.itemSteal.classList.toggle('has-item', state.playerStealGloves > 0);
  DOM.itemSteal.classList.toggle('disabled', state.playerStealGloves <= 0);
}

// ===== DIG MECHANICS =====

function handleTileClick(visualIndex) {
  if (!state.matchActive || state.questionActive || state.duelActive) return;
  
  const logicalIndex = getLogicalIndex(visualIndex);
  const pos = indexToPos(logicalIndex);
  
  // Radar mode
  if (state.activePowerup === 'radar') {
    activateRadarAt(visualIndex);
    return;
  }
  
  // Scan mode
  if (state.activePowerup === 'scan') {
    activateScanAt(pos.row, pos.col);
    return;
  }
  
  // Normal dig
  if (isTileDug(pos.row, pos.col)) {
    showMessage("Already dug!", false, 800);
    return;
  }
  
  if (state.playerDigs <= 0) {
    showQuestion();
    return;
  }
  
  if (!state.goldRushActive) state.playerDigs--;
  updateDigDisplay();
  performDig(pos.row, pos.col, 'player', visualIndex);
  
  if (state.playerDigs <= 0 && state.matchActive && !state.goldRushActive) {
    setTimeout(() => {
      if (state.matchActive && state.playerDigs <= 0) showQuestion();
    }, 400);
  }
}

function performDig(row, col, digger, visualIndex = null) {
  if (visualIndex === null) {
    visualIndex = getVisualIndex(posToIndex(row, col));
  }
  
  const tile = getTile(visualIndex);
  const distance = manhattanDist({ row, col }, state.treasurePos);
  const digRecord = { row, col, distance };
  
  if (digger === 'player') {
    state.playerDigHistory.push(digRecord);
    state.playerClosestDist = Math.min(state.playerClosestDist, distance);
    tile.classList.add('dug', 'dug-you', 'digging');
  } else {
    state.botDigHistory.push(digRecord);
    state.botClosestDist = Math.min(state.botClosestDist, distance);
    tile.classList.add('dug', 'dug-bot', 'digging');
  }
  
  updateProximity();
  
  // TREASURE FOUND!
  if (distance === 0) {
    tile.classList.add('treasure-found');
    tile.textContent = '💎';
    if (digger === 'player') spawnConfetti();
    endMatch(digger);
    return;
  }
  
  // Near miss
  if (distance <= CONFIG.nearMissThreshold) {
    tile.classList.add('near-miss');
    tile.textContent = '✨';
    if (digger === 'player') {
      showMessage("SO CLOSE! 🔥", true);
    } else {
      botSay('nearMiss');
    }
  } else {
    // Check for loot/items (only for player, and only on "empty" tiles)
    if (digger === 'player') {
      const roll = Math.random();
      
      if (roll < CONFIG.mudChance) {
        // Found mud ball!
        state.playerMudBalls++;
        updateItemDisplay();
        tile.textContent = '💩';
        tile.classList.add('loot');
        showMessage("Found MUD BALL! 💩", true);
      } else if (roll < CONFIG.mudChance + CONFIG.stealChance) {
        // Found thief glove!
        state.playerStealGloves++;
        updateItemDisplay();
        tile.textContent = '🧤';
        tile.classList.add('loot');
        showMessage("Found THIEF GLOVE! 🧤", true);
      } else if (roll < CONFIG.mudChance + CONFIG.stealChance + CONFIG.lootChance) {
        // Found small loot
        const loot = randChoice(LOOT_ITEMS);
        state.playerLootScore += loot.points;
        tile.textContent = loot.icon;
        tile.classList.add('loot');
        showMessage(`Found ${loot.name}! +${loot.points}`, true, 1500);
      } else {
        tile.textContent = '💨';
        showMessage(randChoice(["Nothing...", "Empty!", "Keep digging!"]), false, 800);
      }
    } else {
      tile.textContent = '💨';
      if (Math.random() < 0.3) botSay('digging');
    }
  }
  
  setTimeout(() => tile.classList.remove('digging'), 300);
}

// ===== BOT LOGIC =====

function botDig() {
  if (state.botDigs <= 0 || state.botStunned) return;
  
  const available = [];
  for (let i = 0; i < CONFIG.gridSize * CONFIG.gridSize; i++) {
    const pos = indexToPos(i);
    if (!isTileDug(pos.row, pos.col)) {
      available.push({ ...pos, logicalIndex: i });
    }
  }
  
  if (available.length === 0) return;
  
  // Strategy: 50% near previous near-misses, 50% random
  let target;
  const nearMisses = state.botDigHistory.filter(d => d.distance <= CONFIG.nearMissThreshold);
  
  if (nearMisses.length > 0 && Math.random() < 0.5) {
    const nm = randChoice(nearMisses);
    const nearby = available.filter(t => manhattanDist(t, nm) <= 2);
    if (nearby.length > 0) target = randChoice(nearby);
  }
  
  if (!target) target = randChoice(available);
  
  state.botDigs--;
  updateDigDisplay();
  performDig(target.row, target.col, 'bot', getVisualIndex(target.logicalIndex));
  
  // Bot taunts if winning
  if (state.botClosestDist < state.playerClosestDist && Math.random() < 0.2) {
    botSay('winning');
  }
}

// ===== SABOTAGE ITEMS =====

function useMudBall() {
  if (state.playerMudBalls <= 0 || state.botStunned || !state.matchActive) return;
  
  state.playerMudBalls--;
  updateItemDisplay();
  
  showEffect('💩 MUD BALL!');
  botSay('stunned');
  
  state.botStunned = true;
  DOM.botAvatar.classList.add('stunned');
  DOM.botStatus.textContent = 'STUNNED!';
  
  clearTimeout(state.botStunTimeout);
  state.botStunTimeout = setTimeout(() => {
    state.botStunned = false;
    DOM.botAvatar.classList.remove('stunned');
    DOM.botStatus.textContent = '';
  }, CONFIG.mudStunDuration);
}

function useStealGlove() {
  if (state.playerStealGloves <= 0 || state.botDigs <= 0 || !state.matchActive) return;
  
  state.playerStealGloves--;
  updateItemDisplay();
  
  const stolen = Math.min(state.botDigs, 1);
  state.botDigs -= stolen;
  state.playerDigs += stolen;
  updateDigDisplay();
  
  showEffect('🧤 STOLEN!');
  botSay('stolen');
  showMessage(`Stole ${stolen} dig from bot!`, true);
}

// ===== QUESTION SYSTEM (Out of digs) =====

function showQuestion() {
  if (state.questionActive || state.duelActive) return;
  state.questionActive = true;
  
  const q = generateMathQuestion();
  DOM.questionText.textContent = q.q;
  DOM.questionOptions.innerHTML = '';
  DOM.questionFeedback.classList.add('hidden');
  
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleQuestionAnswer(i, q.correct));
    DOM.questionOptions.appendChild(btn);
  });
  
  DOM.questionOverlay.classList.remove('hidden');
}

function handleQuestionAnswer(selected, correct) {
  const buttons = DOM.questionOptions.querySelectorAll('.option-btn');
  const isCorrect = selected === correct;
  
  buttons.forEach((btn, i) => {
    btn.disabled = true;
    if (i === correct) btn.classList.add('correct');
    else if (i === selected && !isCorrect) btn.classList.add('incorrect');
  });
  
  const digs = isCorrect ? CONFIG.correctAnswerDigs : CONFIG.incorrectAnswerDigs;
  state.playerDigs += digs;
  
  DOM.questionFeedback.classList.remove('hidden', 'correct', 'incorrect');
  DOM.questionFeedback.textContent = isCorrect ? `✓ +${digs} digs!` : `✗ +${digs} dig`;
  DOM.questionFeedback.classList.add(isCorrect ? 'correct' : 'incorrect');
  
  if (!isCorrect) screenShake();
  
  setTimeout(() => {
    DOM.questionOverlay.classList.add('hidden');
    state.questionActive = false;
    updateDigDisplay();
  }, 1000);
}

// ===== SPEED DUEL SYSTEM =====

function triggerDuel() {
  if (state.duelActive || state.questionActive) return;
  state.duelActive = true;
  state.duelAnswered = false;
  
  const q = generateMathQuestion();
  
  DOM.duelQuestion.textContent = q.q;
  DOM.duelOptions.innerHTML = '';
  DOM.duelTimerFill.style.width = '100%';
  DOM.duelPlayerStatus.textContent = '🧑 You: Thinking...';
  DOM.duelBotStatus.textContent = '🤖 Bot: Calculating...';
  
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'duel-option-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleDuelAnswer(i, q.correct, 'player'));
    DOM.duelOptions.appendChild(btn);
  });
  
  DOM.duelBanner.classList.remove('hidden');
  
  // Timer animation
  DOM.duelTimerFill.style.transition = 'none';
  DOM.duelTimerFill.style.width = '100%';
  setTimeout(() => {
    DOM.duelTimerFill.style.transition = `width ${CONFIG.duelDuration}ms linear`;
    DOM.duelTimerFill.style.width = '0%';
  }, 50);
  
  // Bot answer timing
  const botTime = randInt(CONFIG.botDuelMinTime, CONFIG.botDuelMaxTime);
  const botCorrect = Math.random() < CONFIG.botDuelCorrectChance;
  
  state.duelBotTimeout = setTimeout(() => {
    if (!state.duelAnswered && state.duelActive) {
      handleDuelAnswer(botCorrect ? q.correct : (q.correct + 1) % 4, q.correct, 'bot');
    }
  }, botTime);
  
  // Timeout
  state.duelTimeout = setTimeout(() => {
    if (state.duelActive) endDuel(null);
  }, CONFIG.duelDuration);
}

function handleDuelAnswer(selected, correct, answerer) {
  if (state.duelAnswered) return;
  state.duelAnswered = true;
  
  clearTimeout(state.duelTimeout);
  clearTimeout(state.duelBotTimeout);
  
  const buttons = DOM.duelOptions.querySelectorAll('.duel-option-btn');
  const isCorrect = selected === correct;
  
  buttons.forEach((btn, i) => {
    btn.disabled = true;
    if (i === correct) btn.classList.add('correct');
    else if (i === selected && !isCorrect) btn.classList.add('incorrect');
  });
  
  if (answerer === 'player') {
    DOM.duelPlayerStatus.textContent = isCorrect ? '🧑 You: CORRECT!' : '🧑 You: Wrong!';
    DOM.duelBotStatus.textContent = '🤖 Bot: Too slow!';
    
    if (isCorrect) {
      state.playerDigs += CONFIG.correctAnswerDigs;
      showMessage(`DUEL WON! +${CONFIG.correctAnswerDigs} digs!`, true);
      botSay('duelLose');
    } else {
      screenShake();
    }
  } else {
    DOM.duelBotStatus.textContent = isCorrect ? '🤖 Bot: CORRECT!' : '🤖 Bot: Wrong!';
    DOM.duelPlayerStatus.textContent = '🧑 You: Too slow!';
    
    if (isCorrect) {
      state.botDigs += CONFIG.correctAnswerDigs;
      showMessage("Bot won the duel!", false);
      botSay('duelWin');
    }
  }
  
  updateDigDisplay();
  
  setTimeout(() => endDuel(answerer), 1500);
}

function endDuel(winner) {
  state.duelActive = false;
  DOM.duelBanner.classList.add('hidden');
}

// ===== POWER-UPS =====

function activateRadar() {
  if (state.powerups.radar <= 0 || state.activePowerup) return;
  state.activePowerup = 'radar';
  DOM.digGrid.classList.add('radar-mode');
  DOM.modeIndicator.classList.remove('hidden');
  DOM.modeText.textContent = '📡 RADAR - Click a tile!';
  DOM.cancelPowerup.classList.remove('hidden');
  DOM.powerupRadar.classList.add('active');
  updatePowerupDisplay();
}

function activateRadarAt(visualIndex) {
  state.powerups.radar--;
  cancelActivePowerup();
  
  const logicalIndex = getLogicalIndex(visualIndex);
  const center = indexToPos(logicalIndex);
  
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = center.row + dr;
      const c = center.col + dc;
      if (r >= 0 && r < CONFIG.gridSize && c >= 0 && c < CONFIG.gridSize) {
        const vIdx = getVisualIndex(posToIndex(r, c));
        const tile = getTile(vIdx);
        if (tile && !tile.classList.contains('dug')) {
          const dist = manhattanDist({ row: r, col: c }, state.treasurePos);
          tile.classList.add(dist <= 1 ? 'radar-hot' : 'radar-highlight');
          setTimeout(() => tile.classList.remove('radar-highlight', 'radar-hot'), 2500);
        }
      }
    }
  }
  showMessage("📡 RADAR PING!", true);
  updatePowerupDisplay();
}

function activateBonusDig() {
  if (state.powerups.bonus <= 0 || state.activePowerup) return;
  state.powerups.bonus--;
  state.playerDigs++;
  updatePowerupDisplay();
  updateDigDisplay();
  showMessage("➕ +1 DIG!", true);
}

function activateScan() {
  if (state.powerups.scan <= 0 || state.activePowerup) return;
  state.activePowerup = 'scan';
  DOM.digGrid.classList.add('scan-mode');
  DOM.modeIndicator.classList.remove('hidden');
  DOM.modeText.textContent = '🔍 SCAN - Click to check row & column!';
  DOM.cancelPowerup.classList.remove('hidden');
  DOM.powerupScan.classList.add('active');
  updatePowerupDisplay();
}

function activateScanAt(row, col) {
  state.powerups.scan--;
  cancelActivePowerup();
  
  const inRow = state.treasurePos.row === row;
  const inCol = state.treasurePos.col === col;
  
  // Highlight row and column
  for (let i = 0; i < CONFIG.gridSize; i++) {
    const rowTile = getTile(getVisualIndex(posToIndex(row, i)));
    const colTile = getTile(getVisualIndex(posToIndex(i, col)));
    if (rowTile) {
      rowTile.classList.add(inRow ? 'scan-result-yes' : 'scan-result-no');
      setTimeout(() => rowTile.classList.remove('scan-result-yes', 'scan-result-no'), 2000);
    }
    if (colTile) {
      colTile.classList.add(inCol ? 'scan-result-yes' : 'scan-result-no');
      setTimeout(() => colTile.classList.remove('scan-result-yes', 'scan-result-no'), 2000);
    }
  }
  
  if (inRow && inCol) showMessage("🔍 IN ROW AND COLUMN!", true, 3000);
  else if (inRow) showMessage("🔍 YES - In this ROW!", true, 3000);
  else if (inCol) showMessage("🔍 YES - In this COLUMN!", true, 3000);
  else showMessage("🔍 NO - Not in row or column", false, 2500);
  
  updatePowerupDisplay();
}

function activateWildDig() {
  if (state.powerups.wild <= 0 || state.activePowerup) return;
  
  const available = [];
  for (let i = 0; i < CONFIG.gridSize * CONFIG.gridSize; i++) {
    const pos = indexToPos(i);
    if (!isTileDug(pos.row, pos.col)) available.push({ ...pos, logicalIndex: i });
  }
  
  if (available.length === 0) {
    showMessage("No tiles left!", false);
    return;
  }
  
  state.powerups.wild--;
  updatePowerupDisplay();
  
  const target = randChoice(available);
  showMessage("🎲 WILD DIG!", true, 800);
  setTimeout(() => performDig(target.row, target.col, 'player', getVisualIndex(target.logicalIndex)), 200);
}

function cancelActivePowerup() {
  state.activePowerup = null;
  DOM.digGrid.classList.remove('radar-mode', 'scan-mode');
  DOM.modeIndicator.classList.add('hidden');
  DOM.cancelPowerup.classList.add('hidden');
  DOM.powerupRadar.classList.remove('active');
  DOM.powerupScan.classList.remove('active');
  updatePowerupDisplay();
}

// ===== CHAOS EVENTS =====

function triggerChaos() {
  const events = ['gold-rush'];
  const event = randChoice(events);
  
  if (event === 'gold-rush') {
    state.chaosActive = 'gold-rush';
    state.goldRushActive = true;
    DOM.chaosIcon.textContent = '💰';
    DOM.chaosText.textContent = 'GOLD RUSH! FREE DIGS!';
    DOM.chaosBanner.className = 'chaos-banner gold-rush';
    DOM.digGrid.classList.add('gold-rush');
    
    setTimeout(() => {
      DOM.chaosBanner.classList.add('hidden');
      DOM.digGrid.classList.remove('gold-rush');
      state.goldRushActive = false;
      state.chaosActive = null;
    }, 8000);
  }
}

// ===== END GAME =====

function endMatch(winner) {
  state.matchActive = false;
  stopTimers();
  
  // Reveal treasure
  const tIdx = getVisualIndex(posToIndex(state.treasurePos.row, state.treasurePos.col));
  const tTile = getTile(tIdx);
  if (tTile && !tTile.classList.contains('treasure-found')) {
    tTile.classList.add('treasure-reveal');
    tTile.textContent = '💎';
  }
  
  // Determine winner
  let finalWinner = winner;
  let reason = '';
  
  if (!finalWinner) {
    // Tiebreaker: closest dig, then loot score
    if (state.playerClosestDist < state.botClosestDist) {
      finalWinner = 'player';
      reason = `Closest dig: ${state.playerClosestDist} tiles!`;
    } else if (state.botClosestDist < state.playerClosestDist) {
      finalWinner = 'bot';
      reason = `Bot was closer: ${state.botClosestDist} tiles`;
    } else if (state.playerLootScore > 0) {
      finalWinner = 'player';
      reason = `Tiebreaker: Loot score ${state.playerLootScore}!`;
    } else {
      finalWinner = Math.random() < 0.5 ? 'player' : 'bot';
      reason = 'Coin flip decided!';
    }
  } else {
    reason = finalWinner === 'player' ? 'You found the 💎 diamond!' : 'Bot found the diamond!';
  }
  
  setTimeout(() => showEndScreen(finalWinner, reason), 1500);
}

function showEndScreen(winner, reason) {
  const isWin = winner === 'player';
  
  DOM.endTitle.textContent = isWin ? 'YOU WIN!' : 'BOT WINS!';
  DOM.endTitle.className = 'game-title end-title ' + (isWin ? 'win' : 'lose');
  DOM.endMessage.textContent = reason;
  
  DOM.endStats.innerHTML = `
    <div>⛏️ Your digs: ${state.playerDigHistory.length}</div>
    <div>🤖 Bot digs: ${state.botDigHistory.length}</div>
    <div>📍 Your closest: ${state.playerClosestDist === Infinity ? '—' : state.playerClosestDist}</div>
    <div>📍 Bot closest: ${state.botClosestDist === Infinity ? '—' : state.botClosestDist}</div>
    <div>🪙 Loot found: ${state.playerLootScore} pts</div>
  `;
  
  showScreen('end');
}

// ===== EVENT LISTENERS =====

DOM.startGameBtn.addEventListener('click', startMatch);
DOM.playAgainBtn.addEventListener('click', startMatch);

DOM.powerupRadar.addEventListener('click', activateRadar);
DOM.powerupBonus.addEventListener('click', activateBonusDig);
DOM.powerupScan.addEventListener('click', activateScan);
DOM.powerupWild.addEventListener('click', activateWildDig);
DOM.cancelPowerup.addEventListener('click', cancelActivePowerup);

DOM.itemMud.addEventListener('click', useMudBall);
DOM.itemSteal.addEventListener('click', useStealGlove);

// Keyboard
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.activePowerup) cancelActivePowerup();
});

// ===== INITIALIZE =====
showScreen('start');
