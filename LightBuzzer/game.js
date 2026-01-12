/**
 * LIGHT BUZZER - Multi-Light Arcade Reflex Game with Math Challenges
 * Tap as many lit circles as you can! Answer math questions for power-ups!
 */

// ===== CONFIGURATION =====
const CONFIG = {
  // Grid
  totalButtons: 20,        // 4x5 grid

  // Game modes
  rushDuration: 60,        // Rush mode duration in seconds
  startingLives: 3,        // Endless mode starting lives

  // Multi-light settings
  initialLitCount: 3,      // Starting number of simultaneous lights
  maxLitCount: 10,         // Maximum simultaneous lights
  rampInterval: 1000,      // Increase target every N points
  rampAmount: 1,           // Increase by this many lights per ramp

  // Scoring
  basePoints: 50,          // Base points per light
  streakMultiplierStep: 15, // Streak count for multiplier increase
  wrongPenalty: 25,        // Points lost for wrong press
  mathCorrectBonus: 200,   // Bonus points for correct math answer

  // Visual
  correctFlashDuration: 100, // Correct hit visual feedback (ms)

  // Math Meter
  mathMeterDuration: 15,   // Seconds to fill the math meter

  // Audio
  clickFrequency: 1000,    // Correct click frequency (Hz)
  clickDuration: 35,       // Click duration (ms)
  errorFrequency: 200,     // Error tone frequency (Hz)
  errorDuration: 120,      // Error duration (ms)
  levelUpFrequency: 1400,  // Level up sound frequency (Hz)
  mathCorrectFrequency: 1600, // Math correct sound frequency (Hz)

  // localStorage key
  storageKey: 'lightBuzzer.bestScore',
};

// ===== GAME STATE =====
const state = {
  screen: 'menu',          // menu | playing | quiz | gameover
  mode: 'rush',            // rush | endless

  // Core stats
  score: 0,
  streak: 0,
  bestStreak: 0,
  totalHits: 0,
  totalPresses: 0,
  mathCorrect: 0,          // Number of math questions answered correctly

  // Persistent best score
  bestScore: 0,

  // Mode-specific
  timeRemaining: CONFIG.rushDuration,
  lives: CONFIG.startingLives,

  // Multi-light state
  targetLitCount: CONFIG.initialLitCount,
  maxReachedLitCount: CONFIG.initialLitCount,
  litButtons: new Set(),

  // Ramping
  lastRampScore: 0,

  // Math Meter
  mathMeterProgress: 0,    // 0 to 1 (percentage)

  // Current quiz question
  currentQuiz: null,       // { a, b, answer, options }

  // Timers
  gameLoopId: null,
  lastFrameTime: 0,

  // Audio
  audioCtx: null,
  soundEnabled: true,
};

// ===== DOM ELEMENTS =====
const DOM = {
  // Screens
  startScreen: document.getElementById('start-screen'),
  gameScreen: document.getElementById('game-screen'),
  gameoverScreen: document.getElementById('gameover-screen'),

  // Start screen
  modeButtons: document.querySelectorAll('.mode-btn'),
  startBtn: document.getElementById('start-btn'),
  bestScoreStart: document.getElementById('best-score-start'),

  // Game screen
  scoreDisplay: document.getElementById('score'),
  streakDisplay: document.getElementById('streak'),
  timerDisplay: document.getElementById('timer-display'),
  livesDisplay: document.getElementById('lives-display'),
  bestScoreHUD: document.getElementById('best-score-hud'),
  soundToggle: document.getElementById('sound-toggle'),
  buttonGrid: document.getElementById('button-grid'),
  lightButtons: document.querySelectorAll('.light-btn'),
  levelDisplay: document.getElementById('level-display'),

  // Math Meter
  meterFill: document.getElementById('meter-fill'),

  // Quiz overlay
  quizOverlay: document.getElementById('quiz-overlay'),
  quizProblem: document.getElementById('quiz-problem'),
  quizOptions: document.querySelectorAll('.quiz-option'),
  quizFeedback: document.getElementById('quiz-feedback'),

  // Game over screen
  gameoverTitle: document.getElementById('gameover-title'),
  gameoverSubtitle: document.getElementById('gameover-subtitle'),
  finalScore: document.getElementById('final-score'),
  finalStreak: document.getElementById('final-streak'),
  finalHits: document.getElementById('final-hits'),
  finalMath: document.getElementById('final-math'),
  finalAccuracy: document.getElementById('final-accuracy'),
  newBestBadge: document.getElementById('new-best-badge'),
  restartBtn: document.getElementById('restart-btn'),
  menuBtn: document.getElementById('menu-btn'),
};

// ===== LOCAL STORAGE =====
function loadBestScore() {
  try {
    const saved = localStorage.getItem(CONFIG.storageKey);
    state.bestScore = saved ? parseInt(saved, 10) : 0;
  } catch (e) {
    state.bestScore = 0;
  }
  updateBestScoreDisplays();
}

function saveBestScore() {
  try {
    localStorage.setItem(CONFIG.storageKey, state.bestScore.toString());
  } catch (e) {
    // localStorage not available
  }
}

function updateBestScoreDisplays() {
  if (DOM.bestScoreStart) {
    DOM.bestScoreStart.textContent = state.bestScore;
  }
  if (DOM.bestScoreHUD) {
    DOM.bestScoreHUD.textContent = state.bestScore;
  }
}

// ===== AUDIO SYSTEM =====
function initAudio() {
  if (state.audioCtx) return;
  try {
    state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    console.warn('Web Audio not supported');
    state.soundEnabled = false;
  }
}

function resumeAudio() {
  if (state.audioCtx && state.audioCtx.state === 'suspended') {
    state.audioCtx.resume();
  }
}

function playTone(frequency, duration, type = 'square', volume = 0.2) {
  if (!state.soundEnabled || !state.audioCtx) return;
  resumeAudio();

  const osc = state.audioCtx.createOscillator();
  const gain = state.audioCtx.createGain();

  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.value = volume;

  gain.gain.setValueAtTime(volume, state.audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, state.audioCtx.currentTime + duration / 1000);

  osc.connect(gain);
  gain.connect(state.audioCtx.destination);

  osc.start();
  osc.stop(state.audioCtx.currentTime + duration / 1000);
}

function playClick() {
  playTone(CONFIG.clickFrequency, CONFIG.clickDuration, 'sine', 0.12);
}

function playError() {
  playTone(CONFIG.errorFrequency, CONFIG.errorDuration, 'sawtooth', 0.15);
}

function playLevelUp() {
  playTone(CONFIG.levelUpFrequency, 100, 'sine', 0.15);
  setTimeout(() => playTone(CONFIG.levelUpFrequency * 1.25, 150, 'sine', 0.12), 80);
}

function playMathCorrect() {
  playTone(CONFIG.mathCorrectFrequency, 100, 'sine', 0.15);
  setTimeout(() => playTone(CONFIG.mathCorrectFrequency * 1.5, 150, 'sine', 0.12), 100);
}

function playMathWrong() {
  playTone(150, 200, 'sawtooth', 0.2);
}

function playMathReady() {
  playTone(800, 100, 'sine', 0.15);
  setTimeout(() => playTone(1000, 100, 'sine', 0.15), 100);
  setTimeout(() => playTone(1200, 150, 'sine', 0.15), 200);
}

// ===== SCREEN MANAGEMENT =====
function showScreen(screenName) {
  state.screen = screenName;

  DOM.startScreen.classList.remove('active');
  DOM.gameScreen.classList.remove('active');
  DOM.gameoverScreen.classList.remove('active');

  switch (screenName) {
    case 'menu':
      DOM.startScreen.classList.add('active');
      break;
    case 'playing':
    case 'quiz':
      DOM.gameScreen.classList.add('active');
      break;
    case 'gameover':
      DOM.gameoverScreen.classList.add('active');
      break;
  }
}

// ===== GAME INITIALIZATION =====
function initGame() {
  // Reset state
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.totalHits = 0;
  state.totalPresses = 0;
  state.mathCorrect = 0;
  state.targetLitCount = CONFIG.initialLitCount;
  state.maxReachedLitCount = CONFIG.initialLitCount;
  state.litButtons.clear();
  state.lastRampScore = 0;
  state.mathMeterProgress = 0;
  state.currentQuiz = null;

  // Mode-specific setup
  if (state.mode === 'rush') {
    state.timeRemaining = CONFIG.rushDuration;
    state.lives = CONFIG.startingLives;
    DOM.timerDisplay.classList.remove('hidden');
    DOM.livesDisplay.classList.add('hidden');
  } else {
    state.timeRemaining = CONFIG.rushDuration;
    state.lives = CONFIG.startingLives;
    DOM.timerDisplay.classList.remove('hidden');
    DOM.livesDisplay.classList.add('hidden');
  }

  // Reset UI
  updateHUD();
  clearAllLights();
  updateLevelDisplay();
  updateMathMeter();
  hideQuiz();

  // Show game screen
  showScreen('playing');

  // Start game loop
  state.lastFrameTime = performance.now();
  state.gameLoopId = requestAnimationFrame(gameLoop);

  // Fill initial lights
  fillLights();
}

// ===== GAME LOOP =====
function gameLoop(timestamp) {
  if (state.screen !== 'playing' && state.screen !== 'quiz') return;

  const delta = (timestamp - state.lastFrameTime) / 1000;
  state.lastFrameTime = timestamp;

  // Only update game time when NOT in quiz mode
  if (state.screen === 'playing') {
    // Update timer (Rush mode)
    state.timeRemaining -= delta;
    if (state.timeRemaining <= 0) {
      state.timeRemaining = 0;
      endGame();
      return;
    }
    updateTimerDisplay();

    // Update math meter
    state.mathMeterProgress += delta / CONFIG.mathMeterDuration;
    if (state.mathMeterProgress >= 1) {
      state.mathMeterProgress = 1;
      triggerMathQuiz();
    }
    updateMathMeter();
  }

  state.gameLoopId = requestAnimationFrame(gameLoop);
}

// ===== MATH METER =====
function updateMathMeter() {
  if (DOM.meterFill) {
    const percent = Math.min(100, state.mathMeterProgress * 100);
    DOM.meterFill.style.width = `${percent}%`;

    if (percent >= 100) {
      DOM.meterFill.classList.add('full');
    } else {
      DOM.meterFill.classList.remove('full');
    }
  }
}

// ===== MATH QUIZ =====
function generateMathQuestion() {
  // Generate multiplication fact from 1-12 tables
  const a = Math.floor(Math.random() * 12) + 1;
  const b = Math.floor(Math.random() * 12) + 1;
  const answer = a * b;

  // Generate 3 wrong options
  const options = [answer];
  while (options.length < 4) {
    // Generate plausible wrong answers
    let wrong;
    const variation = Math.floor(Math.random() * 4);
    switch (variation) {
      case 0: wrong = answer + Math.floor(Math.random() * 10) + 1; break;
      case 1: wrong = answer - Math.floor(Math.random() * 10) - 1; break;
      case 2: wrong = a * (b + 1); break;
      case 3: wrong = (a + 1) * b; break;
    }
    if (wrong > 0 && !options.includes(wrong)) {
      options.push(wrong);
    }
  }

  // Shuffle options
  shuffleArray(options);

  return { a, b, answer, options };
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function triggerMathQuiz() {
  // Generate question
  state.currentQuiz = generateMathQuestion();

  // Update UI
  DOM.quizProblem.textContent = `${state.currentQuiz.a} × ${state.currentQuiz.b} = ?`;

  DOM.quizOptions.forEach((btn, i) => {
    btn.textContent = state.currentQuiz.options[i];
    btn.classList.remove('correct', 'incorrect', 'disabled');
  });

  DOM.quizFeedback.classList.add('hidden');
  DOM.quizFeedback.classList.remove('correct', 'incorrect');

  // Show quiz overlay
  DOM.quizOverlay.classList.remove('hidden');

  // Switch to quiz state (pauses timer)
  state.screen = 'quiz';

  // Play sound
  playMathReady();
}

function hideQuiz() {
  DOM.quizOverlay.classList.add('hidden');
}

function handleQuizAnswer(selectedIndex) {
  if (state.screen !== 'quiz' || !state.currentQuiz) return;

  const selectedValue = state.currentQuiz.options[selectedIndex];
  const isCorrect = selectedValue === state.currentQuiz.answer;

  // Disable all options
  DOM.quizOptions.forEach(btn => btn.classList.add('disabled'));

  // Mark selected option
  DOM.quizOptions[selectedIndex].classList.add(isCorrect ? 'correct' : 'incorrect');

  // Show correct answer if wrong
  if (!isCorrect) {
    const correctIndex = state.currentQuiz.options.indexOf(state.currentQuiz.answer);
    DOM.quizOptions[correctIndex].classList.add('correct');
  }

  // Show feedback
  const feedbackEl = DOM.quizFeedback;
  feedbackEl.classList.remove('hidden', 'correct', 'incorrect');

  if (isCorrect) {
    state.mathCorrect++;
    state.score += CONFIG.mathCorrectBonus;

    // Clear all lights as reward!
    clearAllLights();

    feedbackEl.classList.add('correct');
    feedbackEl.querySelector('.feedback-text').textContent = `Correct! +${CONFIG.mathCorrectBonus} pts & lights cleared!`;
    playMathCorrect();
  } else {
    feedbackEl.classList.add('incorrect');
    feedbackEl.querySelector('.feedback-text').textContent = `Wrong! The answer was ${state.currentQuiz.answer}`;
    playMathWrong();
  }

  // Resume game after delay
  setTimeout(() => {
    hideQuiz();
    state.mathMeterProgress = 0;
    updateMathMeter();
    state.screen = 'playing';

    // Refill lights after clearing
    fillLights();

    updateHUD();
  }, 1500);
}

// ===== LIGHT MANAGEMENT =====
function fillLights() {
  while (state.litButtons.size < state.targetLitCount) {
    const available = getUnlitButtons();
    if (available.length === 0) break;

    const randomIndex = available[Math.floor(Math.random() * available.length)];
    state.litButtons.add(randomIndex);
    DOM.lightButtons[randomIndex].classList.add('lit');
  }
}

function getUnlitButtons() {
  const unlit = [];
  for (let i = 0; i < CONFIG.totalButtons; i++) {
    if (!state.litButtons.has(i)) {
      unlit.push(i);
    }
  }
  return unlit;
}

function clearAllLights() {
  state.litButtons.clear();
  DOM.lightButtons.forEach(btn => {
    btn.classList.remove('lit', 'correct', 'wrong');
  });
}

// ===== BUTTON HANDLING =====
function handleButtonPress(index) {
  if (state.screen !== 'playing') return;

  state.totalPresses++;
  const btn = DOM.lightButtons[index];

  if (state.litButtons.has(index)) {
    // Correct hit!
    state.totalHits++;
    state.streak++;
    if (state.streak > state.bestStreak) {
      state.bestStreak = state.streak;
    }

    // Calculate score with streak multiplier
    const streakMultiplier = 1 + Math.floor(state.streak / CONFIG.streakMultiplierStep) * 0.25;
    const points = Math.round(CONFIG.basePoints * streakMultiplier);
    state.score += points;

    // Visual feedback
    btn.classList.remove('lit');
    btn.classList.add('correct');
    setTimeout(() => btn.classList.remove('correct'), CONFIG.correctFlashDuration);

    // Remove from lit set
    state.litButtons.delete(index);

    // Audio
    playClick();

    // Check for difficulty ramp
    checkRamp();

    // Update HUD
    updateHUD();

    // Immediately fill back to target
    fillLights();
  } else {
    // Wrong button!
    state.streak = 0;
    state.score = Math.max(0, state.score - CONFIG.wrongPenalty);

    // Visual feedback
    btn.classList.add('wrong');
    setTimeout(() => btn.classList.remove('wrong'), 250);

    // Audio
    playError();

    // Update HUD
    updateHUD();
  }
}

function checkRamp() {
  const scoreThreshold = state.lastRampScore + CONFIG.rampInterval;

  if (state.score >= scoreThreshold && state.targetLitCount < CONFIG.maxLitCount) {
    state.targetLitCount = Math.min(CONFIG.maxLitCount, state.targetLitCount + CONFIG.rampAmount);
    state.lastRampScore = state.score;

    if (state.targetLitCount > state.maxReachedLitCount) {
      state.maxReachedLitCount = state.targetLitCount;
    }

    updateLevelDisplay();
    playLevelUp();
  }
}

// ===== HUD UPDATES =====
function updateHUD() {
  DOM.scoreDisplay.textContent = state.score;
  DOM.streakDisplay.textContent = state.streak;
  updateBestScoreDisplays();
}

function updateTimerDisplay() {
  const seconds = Math.ceil(state.timeRemaining);
  DOM.timerDisplay.textContent = seconds;

  DOM.timerDisplay.classList.remove('warning', 'danger');
  if (seconds <= 10) {
    DOM.timerDisplay.classList.add('danger');
  } else if (seconds <= 20) {
    DOM.timerDisplay.classList.add('warning');
  }
}

function updateLevelDisplay() {
  if (DOM.levelDisplay) {
    DOM.levelDisplay.textContent = state.targetLitCount;
  }
}

// ===== GAME END =====
function endGame() {
  state.screen = 'gameover';

  // Stop game loop
  if (state.gameLoopId) {
    cancelAnimationFrame(state.gameLoopId);
    state.gameLoopId = null;
  }

  // Clear lights
  clearAllLights();
  hideQuiz();

  // Check for new best score
  const isNewBest = state.score > state.bestScore;
  if (isNewBest) {
    state.bestScore = state.score;
    saveBestScore();
  }

  // Update game over screen
  const accuracy = state.totalPresses > 0
    ? Math.round((state.totalHits / state.totalPresses) * 100)
    : 0;

  DOM.finalScore.textContent = state.score;
  DOM.finalStreak.textContent = state.bestStreak;
  DOM.finalHits.textContent = state.totalHits;
  if (DOM.finalMath) {
    DOM.finalMath.textContent = state.mathCorrect;
  }
  DOM.finalAccuracy.textContent = `${accuracy}%`;

  // Show/hide new best badge
  if (DOM.newBestBadge) {
    DOM.newBestBadge.classList.toggle('hidden', !isNewBest);
  }

  // Set title/subtitle based on performance
  if (isNewBest && state.score > 0) {
    DOM.gameoverTitle.textContent = 'NEW BEST!';
    DOM.gameoverSubtitle.textContent = 'You beat your high score!';
  } else if (state.score >= 10000) {
    DOM.gameoverTitle.textContent = 'INCREDIBLE!';
    DOM.gameoverSubtitle.textContent = 'Lightning reflexes!';
  } else if (state.score >= 5000) {
    DOM.gameoverTitle.textContent = 'GREAT JOB!';
    DOM.gameoverSubtitle.textContent = 'You\'re getting fast!';
  } else if (state.score >= 2000) {
    DOM.gameoverTitle.textContent = 'NICE TRY!';
    DOM.gameoverSubtitle.textContent = 'Keep practicing!';
  } else {
    DOM.gameoverTitle.textContent = 'GAME OVER';
    DOM.gameoverSubtitle.textContent = 'Try again!';
  }

  showScreen('gameover');
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
  // Mode selection
  DOM.modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.modeButtons.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.mode = btn.dataset.mode;
    });
  });

  // Start button
  DOM.startBtn.addEventListener('click', () => {
    initAudio();
    resumeAudio();
    initGame();
  });

  // Light buttons (click/touch only)
  DOM.lightButtons.forEach((btn, index) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      handleButtonPress(index);
    });
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      handleButtonPress(index);
    }, { passive: false });
  });

  // Quiz option buttons
  DOM.quizOptions.forEach((btn, index) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      handleQuizAnswer(index);
    });
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      handleQuizAnswer(index);
    }, { passive: false });
  });

  // Sound toggle
  DOM.soundToggle.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    DOM.soundToggle.textContent = state.soundEnabled ? '🔊' : '🔇';
    DOM.soundToggle.classList.toggle('muted', !state.soundEnabled);
  });

  // Game over buttons
  DOM.restartBtn.addEventListener('click', () => {
    initGame();
  });

  DOM.menuBtn.addEventListener('click', () => {
    showScreen('menu');
  });

  // Prevent context menu on long press (mobile)
  document.addEventListener('contextmenu', (e) => {
    if (e.target.classList.contains('light-btn') || e.target.classList.contains('quiz-option')) {
      e.preventDefault();
    }
  });
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
  loadBestScore();
  setupEventListeners();
  showScreen('menu');
});
