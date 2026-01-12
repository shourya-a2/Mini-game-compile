/**
 * GRAVITY CHAOS - Game Engine
 * Handles game loop, input, and state management
 */

import { Player } from './player.js';
import { Level } from './level.js';
import { ChaosManager } from './chaos.js';
import { QuizManager } from './quiz.js';

// ===========================================
// INPUT HANDLER
// ===========================================

class InputHandler {
    constructor() {
        // Track which keys are currently pressed
        this.keys = {
            // Player 1 (WASD)
            w: false,
            a: false,
            d: false,
            // Player 2 (Arrows)
            ArrowUp: false,
            ArrowLeft: false,
            ArrowRight: false,
        };
        
        // Bind event listeners
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleKeyUp = this.handleKeyUp.bind(this);
        
        window.addEventListener('keydown', this.handleKeyDown);
        window.addEventListener('keyup', this.handleKeyUp);
    }
    
    handleKeyDown(e) {
        const key = e.key.toLowerCase() === e.key ? e.key : e.key; // Preserve arrow key names
        if (key in this.keys || key.toLowerCase() in this.keys) {
            this.keys[key.toLowerCase() === key ? key : key] = true;
            // Also handle lowercase wasd
            if (['w', 'a', 'd'].includes(key.toLowerCase())) {
                this.keys[key.toLowerCase()] = true;
            }
        }
    }
    
    handleKeyUp(e) {
        const key = e.key.toLowerCase() === e.key ? e.key : e.key;
        if (key in this.keys || key.toLowerCase() in this.keys) {
            this.keys[key.toLowerCase() === key ? key : key] = false;
            if (['w', 'a', 'd'].includes(key.toLowerCase())) {
                this.keys[key.toLowerCase()] = false;
            }
        }
    }
    
    // Get input state for a player (handles control inversion)
    getPlayerInput(playerNum, inverted = false) {
        let left, right, jump;
        
        if (playerNum === 1) {
            left = this.keys['a'];
            right = this.keys['d'];
            jump = this.keys['w'];
        } else {
            left = this.keys['ArrowLeft'];
            right = this.keys['ArrowRight'];
            jump = this.keys['ArrowUp'];
        }
        
        // Invert left/right if controls are inverted
        if (inverted) {
            [left, right] = [right, left];
        }
        
        return { left, right, jump };
    }
    
    // Clean up event listeners
    destroy() {
        window.removeEventListener('keydown', this.handleKeyDown);
        window.removeEventListener('keyup', this.handleKeyUp);
    }
}

// ===========================================
// GAME CLASS
// ===========================================

export class Game {
    constructor(canvas, config, ui) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.config = config;
        this.ui = ui; // UI callback functions
        
        // Set canvas size
        this.canvas.width = config.canvasWidth;
        this.canvas.height = config.canvasHeight;
        
        // Game state
        this.state = 'COUNTDOWN'; // COUNTDOWN, PLAYING, QUIZ, GAMEOVER
        this.timeRemaining = config.matchDuration;
        this.lastTime = 0;
        this.animationId = null;
        
        // Countdown state
        this.countdownValue = 3;
        this.countdownTimer = 0;
        
        // Input
        this.input = new InputHandler();
        
        // Level
        this.level = new Level(config.canvasWidth, config.canvasHeight);
        
        // Players
        const spawns = this.level.getSpawnPoints();
        this.player1 = new Player(1, spawns.p1.x, spawns.p1.y, '#00d4ff', config);
        this.player2 = new Player(2, spawns.p2.x, spawns.p2.y, '#ff6b6b', config);
        
        // Chaos system
        this.chaos = new ChaosManager(config, this.ui);
        
        // Quiz system
        this.quiz = new QuizManager(config, this.ui, this.onQuizAnswer.bind(this));
        
        // Particles for visual effects
        this.particles = [];
    }
    
    // ===========================================
    // GAME LOOP
    // ===========================================
    
    start() {
        this.lastTime = performance.now();
        this.state = 'COUNTDOWN';
        this.countdownValue = 3;
        this.countdownTimer = 0;
        
        // Update UI to show countdown
        this.ui.updateChaosRule('GET READY!');
        this.ui.updateTimer(this.config.matchDuration);
        
        this.gameLoop(this.lastTime);
    }
    
    gameLoop(currentTime) {
        const deltaTime = (currentTime - this.lastTime) / 1000; // Convert to seconds
        this.lastTime = currentTime;
        
        if (this.state === 'COUNTDOWN') {
            this.updateCountdown(deltaTime);
        } else if (this.state === 'PLAYING') {
            this.update(deltaTime);
        }
        
        this.render();
        
        if (this.state !== 'GAMEOVER') {
            this.animationId = requestAnimationFrame((t) => this.gameLoop(t));
        }
    }
    
    updateCountdown(dt) {
        this.countdownTimer += dt;
        
        if (this.countdownTimer >= 1) {
            this.countdownTimer = 0;
            this.countdownValue--;
            
            if (this.countdownValue <= 0) {
                // Start the actual game
                this.state = 'PLAYING';
                this.chaos.start();
                this.quiz.start();
                this.ui.updateChaosRule('GO!');
                this.ui.triggerFlash('rgba(0, 255, 136, 0.4)');
            }
        }
    }
    
    // ===========================================
    // UPDATE
    // ===========================================
    
    update(dt) {
        // Update timer
        this.timeRemaining -= dt;
        this.ui.updateTimer(this.timeRemaining);
        
        if (this.timeRemaining <= 0) {
            this.endGame(null, 'Time ran out - It\'s a tie!');
            return;
        }
        
        // Check for chaos rule changes
        const newRule = this.chaos.update();
        if (newRule) {
            this.applyNewChaosRule(newRule);
        }
        
        // Check for quiz interruption
        if (this.quiz.shouldTrigger()) {
            this.state = 'QUIZ';
            this.quiz.show();
            return;
        }
        
        // Get current chaos rule for special input handling
        const currentRule = this.chaos.getCurrentRule();
        
        // Get input for each player (apply MIRROR rule if active)
        let input1 = this.input.getPlayerInput(1, this.player1.controlsInverted);
        let input2 = this.input.getPlayerInput(2, this.player2.controlsInverted);
        
        // MIRROR rule: swap left/right for both players
        if (currentRule.id === 'MIRROR') {
            input1 = { ...input1, left: input1.right, right: input1.left };
            input2 = { ...input2, left: input2.right, right: input2.left };
        }
        
        // Get modified physics based on current chaos rule
        const modifiedConfig = this.chaos.getModifiedPhysics(this.config);
        
        // Apply modified physics to players temporarily
        const origConfig1 = { ...this.player1.config };
        const origConfig2 = { ...this.player2.config };
        
        this.player1.config = { ...this.player1.config, ...modifiedConfig };
        this.player2.config = { ...this.player2.config, ...modifiedConfig };
        
        // Track if players jumped this frame (for chaos effects)
        const p1Jumped = this.player1.update(input1, this.level.platforms, dt);
        const p2Jumped = this.player2.update(input2, this.level.platforms, dt);
        
        // Restore original config
        this.player1.config = origConfig1;
        this.player2.config = origConfig2;
        
        // Apply chaos effects based on actions
        this.applyChaosEffects(p1Jumped, p2Jumped);
        
        // Update particles
        this.updateParticles(dt);
        
        // Check win conditions
        this.checkWinConditions();
    }
    
    // ===========================================
    // CHAOS EFFECTS
    // ===========================================
    
    applyNewChaosRule(rule) {
        this.ui.updateChaosRule(rule.name);
        this.ui.triggerFlash(rule.color || 'rgba(255,255,255,0.3)');
        
        // Apply any immediate effects
        if (rule.id === 'SWAP') {
            // Swap player positions
            const tempX = this.player1.x;
            const tempY = this.player1.y;
            this.player1.x = this.player2.x;
            this.player1.y = this.player2.y;
            this.player2.x = tempX;
            this.player2.y = tempY;
            this.spawnParticles(this.player1.x, this.player1.y, '#00d4ff', 10);
            this.spawnParticles(this.player2.x, this.player2.y, '#ff6b6b', 10);
        }
    }
    
    applyChaosEffects(p1Jumped, p2Jumped) {
        const currentRule = this.chaos.getCurrentRule();
        
        // Newton's Nightmare: Jumping flips opponent's gravity
        if (currentRule.id === 'NEWTON') {
            if (p1Jumped) {
                this.player2.flipGravity();
                this.ui.triggerFlash('rgba(255, 107, 107, 0.3)');
                this.spawnParticles(this.player2.x, this.player2.y, '#ff6b6b', 8);
            }
            if (p2Jumped) {
                this.player1.flipGravity();
                this.ui.triggerFlash('rgba(0, 212, 255, 0.3)');
                this.spawnParticles(this.player1.x, this.player1.y, '#00d4ff', 8);
            }
        }
        
        // Mirror: Players move in mirrored directions
        // (Handled in input processing)
        
        // Check checkpoint triggers
        const p1Checkpoint = this.level.checkCheckpoint(this.player1);
        const p2Checkpoint = this.level.checkCheckpoint(this.player2);
        
        if (p1Checkpoint) {
            this.player2.invertControls(this.config.invertDuration);
            this.ui.triggerFlash('rgba(255, 107, 107, 0.4)');
        }
        if (p2Checkpoint) {
            this.player1.invertControls(this.config.invertDuration);
            this.ui.triggerFlash('rgba(0, 212, 255, 0.4)');
        }
    }
    
    // ===========================================
    // QUIZ HANDLING
    // ===========================================
    
    onQuizAnswer(correct, playerWhoAnswered) {
        this.state = 'PLAYING';
        
        // Any answer triggers a rule change
        this.chaos.forceChange();
        
        // Spawn particles to show quiz effect
        this.spawnParticles(this.config.canvasWidth / 2, this.config.canvasHeight / 2, 
            correct ? '#00ff88' : '#ff6b6b', 15);
        
        // Correct answers give a small advantage (random bias)
        if (correct) {
            // 70% chance to get the boost yourself, 30% opponent gets stunned
            if (Math.random() > 0.3) {
                const boostedPlayer = Math.random() > 0.5 ? this.player1 : this.player2;
                boostedPlayer.applyBoost(this.config.boostDuration);
                this.spawnParticles(boostedPlayer.x, boostedPlayer.y, '#00ff88', 10);
            } else {
                const stunnedPlayer = Math.random() > 0.5 ? this.player1 : this.player2;
                stunnedPlayer.applyStun(this.config.stunDuration * 0.5);
            }
        } else {
            // Wrong answer: chaos happens to someone random
            const affectedPlayer = Math.random() > 0.5 ? this.player1 : this.player2;
            
            // Random negative effect
            const effect = Math.floor(Math.random() * 3);
            switch (effect) {
                case 0:
                    affectedPlayer.applyStun(this.config.stunDuration);
                    break;
                case 1:
                    affectedPlayer.invertControls(this.config.invertDuration);
                    break;
                case 2:
                    affectedPlayer.flipGravity();
                    break;
            }
            this.spawnParticles(affectedPlayer.x, affectedPlayer.y, '#ff6b6b', 10);
        }
        
        // Flash effect
        this.ui.triggerFlash(correct ? 'rgba(0, 255, 136, 0.3)' : 'rgba(255, 107, 107, 0.3)');
    }
    
    // ===========================================
    // WIN CONDITIONS
    // ===========================================
    
    checkWinConditions() {
        // Check if player 1 reached goal
        if (this.level.checkGoal(this.player1)) {
            this.endGame(1, 'Reached the goal first!');
            return;
        }
        
        // Check if player 2 reached goal
        if (this.level.checkGoal(this.player2)) {
            this.endGame(2, 'Reached the goal first!');
            return;
        }
    }
    
    endGame(winner, reason) {
        this.state = 'GAMEOVER';
        this.chaos.stop();
        this.quiz.stop();
        this.input.destroy();
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        // If tie, pick random winner for fun
        if (winner === null) {
            winner = Math.random() > 0.5 ? 1 : 2;
            reason = 'Closest to goal when time ran out!';
        }
        
        this.ui.showGameOver(winner, reason);
    }
    
    // ===========================================
    // PARTICLES
    // ===========================================
    
    spawnParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                size: Math.random() * 8 + 4,
                color: color,
                life: 1.0,
            });
        }
    }
    
    updateParticles(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= dt * 2;
            p.size *= 0.95;
            
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    // ===========================================
    // RENDER
    // ===========================================
    
    render() {
        const ctx = this.ctx;
        
        // Clear canvas
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw level
        this.level.render(ctx);
        
        // Draw particles
        this.renderParticles(ctx);
        
        // Draw players
        this.player1.render(ctx);
        this.player2.render(ctx);
        
        // Draw player labels
        this.renderPlayerLabels(ctx);
        
        // Draw countdown overlay
        if (this.state === 'COUNTDOWN') {
            this.renderCountdown(ctx);
        }
    }
    
    renderCountdown(ctx) {
        // Semi-transparent overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Countdown number
        const text = this.countdownValue > 0 ? this.countdownValue.toString() : 'GO!';
        const scale = 1 + (1 - this.countdownTimer) * 0.5; // Pulse effect
        
        ctx.save();
        ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        ctx.scale(scale, scale);
        
        ctx.fillStyle = this.countdownValue > 0 ? '#fff' : '#00ff88';
        ctx.font = 'bold 120px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 0, 0);
        
        ctx.restore();
        
        // Instructions
        ctx.fillStyle = '#aaa';
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('P1: W A D    |    P2: ↑ ← →', this.canvas.width / 2, this.canvas.height / 2 + 100);
    }
    
    renderParticles(ctx) {
        for (const p of this.particles) {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
        }
        ctx.globalAlpha = 1;
    }
    
    renderPlayerLabels(ctx) {
        // P1 label
        ctx.fillStyle = '#00d4ff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('P1', this.player1.x + this.player1.width/2, this.player1.y - 10);
        
        // P2 label
        ctx.fillStyle = '#ff6b6b';
        ctx.fillText('P2', this.player2.x + this.player2.width/2, this.player2.y - 10);
        
        // Show effect indicators
        if (this.player1.controlsInverted) {
            ctx.fillStyle = '#ffcc00';
            ctx.fillText('⟳', this.player1.x + this.player1.width/2, this.player1.y - 25);
        }
        if (this.player2.controlsInverted) {
            ctx.fillStyle = '#ffcc00';
            ctx.fillText('⟳', this.player2.x + this.player2.width/2, this.player2.y - 25);
        }
        
        // Show gravity direction
        if (this.player1.gravityFlipped) {
            ctx.fillText('↑', this.player1.x + this.player1.width/2 + 15, this.player1.y - 10);
        }
        if (this.player2.gravityFlipped) {
            ctx.fillText('↑', this.player2.x + this.player2.width/2 + 15, this.player2.y - 10);
        }
    }
}
