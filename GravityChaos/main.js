/**
 * GRAVITY CHAOS - Main Entry Point
 * A chaotic 1v1 platformer where players' actions affect each other
 */

import { Game } from './engine.js';

// ===========================================
// DOM REFERENCES
// ===========================================

const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const quizOverlay = document.getElementById('quiz-overlay');

const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');

const canvas = document.getElementById('game-canvas');
const timerDisplay = document.getElementById('timer');
const chaosRuleDisplay = document.getElementById('chaos-rule');
const effectFlash = document.getElementById('effect-flash');

const winnerText = document.getElementById('winner-text');
const winReason = document.getElementById('win-reason');

// ===========================================
// GAME CONFIGURATION
// ===========================================

const CONFIG = {
    // Canvas dimensions (will be responsive)
    canvasWidth: 900,
    canvasHeight: 600,
    
    // Match settings
    matchDuration: 60, // seconds
    
    // Physics
    gravity: 0.6,
    friction: 0.85,
    playerSpeed: 5,
    jumpForce: -14,
    
    // Chaos settings
    chaosInterval: 10000, // ms between chaos rule changes
    quizInterval: 15000,  // ms between quiz interruptions
    quizDuration: 6000,   // ms to answer quiz
    
    // Effect durations
    invertDuration: 3000, // ms for control inversion
    stunDuration: 1500,   // ms for stun effect
    boostDuration: 3000,  // ms for speed boost
};

// ===========================================
// GAME INSTANCE
// ===========================================

let game = null;

// ===========================================
// SCREEN MANAGEMENT
// ===========================================

function showScreen(screenId) {
    // Hide all screens
    menuScreen.classList.remove('active');
    gameScreen.classList.remove('active');
    gameoverScreen.classList.remove('active');
    quizOverlay.classList.remove('active');
    
    // Show requested screen
    document.getElementById(screenId).classList.add('active');
}

// ===========================================
// UI UPDATE FUNCTIONS (called by game engine)
// ===========================================

function updateTimer(seconds) {
    timerDisplay.textContent = Math.ceil(seconds);
    
    // Flash red when low
    if (seconds <= 10) {
        timerDisplay.style.color = '#ff6b6b';
    } else {
        timerDisplay.style.color = '#fff';
    }
}

function updateChaosRule(ruleName) {
    chaosRuleDisplay.textContent = ruleName;
    chaosRuleDisplay.style.animation = 'none';
    // Trigger reflow to restart animation
    chaosRuleDisplay.offsetHeight;
    chaosRuleDisplay.style.animation = 'rulePulse 0.5s ease-out';
}

function triggerFlash(color) {
    effectFlash.style.background = color;
    effectFlash.classList.add('flash');
    setTimeout(() => effectFlash.classList.remove('flash'), 300);
}

function showGameOver(winner, reason) {
    const winnerNum = winner === 1 ? 'PLAYER 1' : 'PLAYER 2';
    winnerText.textContent = `${winnerNum} WINS!`;
    winnerText.className = winner === 1 ? 'p1-win' : 'p2-win';
    winReason.textContent = reason;
    showScreen('gameover-screen');
}

// ===========================================
// QUIZ UI
// ===========================================

const quizQuestion = document.getElementById('quiz-question');
const quizAnswers = document.getElementById('quiz-answers');
const quizTimerBar = document.getElementById('quiz-timer-bar');

function showQuiz(question, answers, correctIndex, onAnswer) {
    quizQuestion.textContent = question;
    quizAnswers.innerHTML = '';
    
    answers.forEach((answer, index) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-btn';
        btn.textContent = answer;
        btn.dataset.answer = index;
        btn.addEventListener('click', () => {
            // Disable all buttons
            quizAnswers.querySelectorAll('.quiz-btn').forEach(b => {
                b.disabled = true;
            });
            
            // Show result
            if (index === correctIndex) {
                btn.classList.add('correct');
            } else {
                btn.classList.add('wrong');
                quizAnswers.children[correctIndex].classList.add('correct');
            }
            
            // Callback after brief delay
            setTimeout(() => {
                hideQuiz();
                onAnswer(index === correctIndex);
            }, 800);
        });
        quizAnswers.appendChild(btn);
    });
    
    quizOverlay.classList.add('active');
    
    // Start timer bar animation
    quizTimerBar.style.width = '100%';
    quizTimerBar.style.transition = 'none';
    quizTimerBar.offsetHeight; // Reflow
    quizTimerBar.style.transition = `width ${CONFIG.quizDuration}ms linear`;
    quizTimerBar.style.width = '0%';
}

function hideQuiz() {
    quizOverlay.classList.remove('active');
}

// ===========================================
// EVENT LISTENERS
// ===========================================

startBtn.addEventListener('click', () => {
    showScreen('game-screen');
    
    // Create and start game
    game = new Game(canvas, CONFIG, {
        updateTimer,
        updateChaosRule,
        triggerFlash,
        showGameOver,
        showQuiz,
        hideQuiz,
    });
    
    game.start();
});

restartBtn.addEventListener('click', () => {
    showScreen('game-screen');
    game = new Game(canvas, CONFIG, {
        updateTimer,
        updateChaosRule,
        triggerFlash,
        showGameOver,
        showQuiz,
        hideQuiz,
    });
    game.start();
});

menuBtn.addEventListener('click', () => {
    showScreen('menu-screen');
});

// ===========================================
// INITIAL SETUP
// ===========================================

// Prevent arrow keys from scrolling
window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
    }
});

// Show menu on load
showScreen('menu-screen');

console.log('🎮 Gravity Chaos loaded!');
