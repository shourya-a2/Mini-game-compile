/**
 * GRAVITY CHAOS - Single Player vs Bot
 * All game code in one file for compatibility
 */

// ===========================================
// CHAOS RULES DEFINITION
// ===========================================

const CHAOS_RULES = [
    {
        id: 'NORMAL',
        name: 'NORMAL',
        description: 'No special rules',
        color: 'rgba(100, 100, 100, 0.3)'
    },
    {
        id: 'NEWTON',
        name: "NEWTON'S NIGHTMARE",
        description: 'Jumping flips opponent gravity!',
        color: 'rgba(147, 51, 234, 0.4)'
    },
    {
        id: 'MIRROR',
        name: 'MIRROR WORLD',
        description: 'Controls are mirrored!',
        color: 'rgba(59, 130, 246, 0.4)'
    },
    {
        id: 'SWAP',
        name: 'POSITION SWAP!',
        description: 'Players swap positions!',
        color: 'rgba(236, 72, 153, 0.5)'
    },
    {
        id: 'CHAOS',
        name: 'TOTAL CHAOS',
        description: 'Everything is random!',
        color: 'rgba(245, 158, 11, 0.4)'
    },
    {
        id: 'SLIPPERY',
        name: 'ICE FLOOR',
        description: 'Very slippery movement!',
        color: 'rgba(56, 189, 248, 0.4)'
    },
    {
        id: 'BOUNCY',
        name: 'SUPER BOUNCE',
        description: 'Extra jump power!',
        color: 'rgba(34, 197, 94, 0.4)'
    }
];

// ===========================================
// QUESTION BANK
// ===========================================

const QUESTIONS = [
    { question: "5 + 7 = ?", answers: ["10", "12", "14"], correct: 1 },
    { question: "8 × 3 = ?", answers: ["21", "24", "27"], correct: 1 },
    { question: "15 - 9 = ?", answers: ["4", "6", "8"], correct: 1 },
    { question: "36 ÷ 6 = ?", answers: ["5", "6", "7"], correct: 1 },
    { question: "9 × 9 = ?", answers: ["72", "81", "90"], correct: 1 },
    { question: "100 - 37 = ?", answers: ["63", "67", "73"], correct: 0 },
    { question: "12 × 4 = ?", answers: ["44", "48", "52"], correct: 1 },
    { question: "7 + 8 + 9 = ?", answers: ["22", "24", "26"], correct: 1 },
    { question: "How many legs does a spider have?", answers: ["6", "8", "10"], correct: 1 },
    { question: "What color is a stop sign?", answers: ["Yellow", "Red", "Orange"], correct: 1 },
    { question: "How many days in a week?", answers: ["5", "6", "7"], correct: 2 },
    { question: "What planet are we on?", answers: ["Mars", "Earth", "Venus"], correct: 1 },
    { question: "Which is biggest?", answers: ["Cat", "Elephant", "Dog"], correct: 1 },
    { question: "What comes after 99?", answers: ["100", "98", "101"], correct: 0 },
    { question: "How many sides on a triangle?", answers: ["3", "4", "5"], correct: 0 },
    { question: "What's the opposite of hot?", answers: ["Warm", "Cold", "Cool"], correct: 1 },
    { question: "2, 4, 6, 8, ... ?", answers: ["9", "10", "12"], correct: 1 },
    { question: "1, 3, 5, 7, ... ?", answers: ["8", "9", "10"], correct: 1 },
    { question: "10, 20, 30, ... ?", answers: ["35", "40", "45"], correct: 1 },
    { question: "Pick the BIGGEST number!", answers: ["99", "100", "98"], correct: 1 },
    { question: "Which rhymes with 'cat'?", answers: ["Dog", "Bat", "Fish"], correct: 1 },
    { question: "How many fingers on two hands?", answers: ["8", "10", "12"], correct: 1 },
    { question: "What shape is a pizza?", answers: ["Square", "Circle", "Triangle"], correct: 1 },
    { question: "Half of 20 is?", answers: ["5", "10", "15"], correct: 1 }
];

// ===========================================
// GAME CONFIGURATION
// ===========================================

const CONFIG = {
    canvasWidth: 900,
    canvasHeight: 600,
    matchDuration: 60,
    gravity: 0.6,
    friction: 0.85,
    playerSpeed: 5,
    jumpForce: -14,
    chaosInterval: 10000,
    quizInterval: 15000,
    quizDuration: 6000,
    invertDuration: 3000,
    stunDuration: 1500,
    boostDuration: 3000,
};

// ===========================================
// PLAYER CLASS
// ===========================================

class Player {
    constructor(playerNum, x, y, color, config) {
        this.playerNum = playerNum;
        this.x = x;
        this.y = y;
        this.color = color;
        this.config = config;
        
        this.width = 40;
        this.height = 50;
        
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        
        this.gravityFlipped = false;
        this.gravityDirection = 1;
        
        this.controlsInverted = false;
        this.invertTimer = 0;
        
        this.stunned = false;
        this.stunTimer = 0;
        
        this.boosted = false;
        this.boostTimer = 0;
        
        this.wasJumpPressed = false;
        this.canJump = true;
        
        this.squash = 1;
        this.trail = [];
    }
    
    update(input, platforms, dt) {
        let jumped = false;
        
        this.updateEffects(dt);
        
        if (this.stunned) {
            this.applyGravity();
            this.handleCollisions(platforms);
            return false;
        }
        
        const speed = this.boosted ? this.config.playerSpeed * 1.5 : this.config.playerSpeed;
        
        if (input.left) {
            this.vx = -speed;
        } else if (input.right) {
            this.vx = speed;
        } else {
            this.vx *= this.config.friction;
        }
        
        if (input.jump && !this.wasJumpPressed && this.onGround && this.canJump) {
            this.vy = this.config.jumpForce * this.gravityDirection;
            this.onGround = false;
            this.canJump = false;
            this.squash = 0.6;
            jumped = true;
        }
        
        this.wasJumpPressed = input.jump;
        
        this.applyGravity();
        
        this.x += this.vx;
        this.y += this.vy;
        
        this.handleCollisions(platforms);
        this.updateVisuals(dt);
        this.updateTrail();
        
        return jumped;
    }
    
    applyGravity() {
        const gravity = this.config.gravity * this.gravityDirection;
        this.vy += gravity;
        
        const maxFall = 15;
        if (this.gravityDirection > 0) {
            this.vy = Math.min(this.vy, maxFall);
        } else {
            this.vy = Math.max(this.vy, -maxFall);
        }
    }
    
    handleCollisions(platforms) {
        this.onGround = false;
        
        for (const platform of platforms) {
            if (this.intersects(platform)) {
                const overlapLeft = (this.x + this.width) - platform.x;
                const overlapRight = (platform.x + platform.width) - this.x;
                const overlapTop = (this.y + this.height) - platform.y;
                const overlapBottom = (platform.y + platform.height) - this.y;
                
                const minOverlapX = Math.min(overlapLeft, overlapRight);
                const minOverlapY = Math.min(overlapTop, overlapBottom);
                
                if (minOverlapX < minOverlapY) {
                    if (overlapLeft < overlapRight) {
                        this.x = platform.x - this.width;
                    } else {
                        this.x = platform.x + platform.width;
                    }
                    this.vx = 0;
                } else {
                    if (overlapTop < overlapBottom) {
                        if (this.gravityDirection > 0) {
                            this.y = platform.y - this.height;
                            this.onGround = true;
                            this.canJump = true;
                            if (this.vy > 5) this.squash = 1.3;
                        } else {
                            this.y = platform.y - this.height;
                        }
                    } else {
                        if (this.gravityDirection < 0) {
                            this.y = platform.y + platform.height;
                            this.onGround = true;
                            this.canJump = true;
                            if (this.vy < -5) this.squash = 1.3;
                        } else {
                            this.y = platform.y + platform.height;
                        }
                    }
                    this.vy = 0;
                }
            }
        }
        
        const canvasWidth = this.config.canvasWidth;
        const canvasHeight = this.config.canvasHeight;
        
        if (this.x < 0) { this.x = 0; this.vx = 0; }
        if (this.x + this.width > canvasWidth) { this.x = canvasWidth - this.width; this.vx = 0; }
        if (this.y < 0) {
            this.y = 0;
            this.vy = 0;
            if (this.gravityDirection < 0) { this.onGround = true; this.canJump = true; }
        }
        if (this.y + this.height > canvasHeight) {
            this.y = canvasHeight - this.height;
            this.vy = 0;
            if (this.gravityDirection > 0) { this.onGround = true; this.canJump = true; }
        }
    }
    
    intersects(rect) {
        return this.x < rect.x + rect.width &&
               this.x + this.width > rect.x &&
               this.y < rect.y + rect.height &&
               this.y + this.height > rect.y;
    }
    
    updateEffects(dt) {
        const dtMs = dt * 1000;
        
        if (this.controlsInverted) {
            this.invertTimer -= dtMs;
            if (this.invertTimer <= 0) this.controlsInverted = false;
        }
        
        if (this.stunned) {
            this.stunTimer -= dtMs;
            if (this.stunTimer <= 0) this.stunned = false;
        }
        
        if (this.boosted) {
            this.boostTimer -= dtMs;
            if (this.boostTimer <= 0) this.boosted = false;
        }
    }
    
    flipGravity() {
        this.gravityFlipped = !this.gravityFlipped;
        this.gravityDirection = this.gravityFlipped ? -1 : 1;
        this.onGround = false;
    }
    
    invertControls(duration) {
        this.controlsInverted = true;
        this.invertTimer = duration;
    }
    
    applyStun(duration) {
        this.stunned = true;
        this.stunTimer = duration;
    }
    
    applyBoost(duration) {
        this.boosted = true;
        this.boostTimer = duration;
    }
    
    updateVisuals(dt) {
        this.squash += (1 - this.squash) * 0.2;
    }
    
    updateTrail() {
        this.trail.push({ x: this.x + this.width/2, y: this.y + this.height/2 });
        if (this.trail.length > 8) this.trail.shift();
    }
    
    render(ctx) {
        if (this.boosted) {
            ctx.globalAlpha = 0.3;
            for (let i = 0; i < this.trail.length; i++) {
                const t = this.trail[i];
                const size = (i / this.trail.length) * this.width * 0.8;
                ctx.fillStyle = this.color;
                ctx.fillRect(t.x - size/2, t.y - size/2, size, size);
            }
            ctx.globalAlpha = 1;
        }
        
        const drawWidth = this.width * (2 - this.squash);
        const drawHeight = this.height * this.squash;
        const drawX = this.x + (this.width - drawWidth) / 2;
        const drawY = this.y + (this.height - drawHeight);
        
        ctx.fillStyle = this.stunned ? '#666' : this.color;
        
        if (this.boosted) {
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 20;
        }
        
        this.roundRect(ctx, drawX, drawY, drawWidth, drawHeight, 8);
        ctx.shadowBlur = 0;
        
        const eyeY = drawY + drawHeight * 0.3;
        const eyeSize = 8;
        const eyeSpacing = drawWidth * 0.3;
        
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(drawX + drawWidth/2 - eyeSpacing/2, eyeY, eyeSize, 0, Math.PI * 2);
        ctx.arc(drawX + drawWidth/2 + eyeSpacing/2, eyeY, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        
        const pupilOffset = Math.sign(this.vx) * 3;
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.arc(drawX + drawWidth/2 - eyeSpacing/2 + pupilOffset, eyeY, 4, 0, Math.PI * 2);
        ctx.arc(drawX + drawWidth/2 + eyeSpacing/2 + pupilOffset, eyeY, 4, 0, Math.PI * 2);
        ctx.fill();
        
        if (this.stunned) {
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 2;
            const ex1 = drawX + drawWidth/2 - eyeSpacing/2;
            const ex2 = drawX + drawWidth/2 + eyeSpacing/2;
            
            ctx.beginPath();
            ctx.moveTo(ex1 - 5, eyeY - 5);
            ctx.lineTo(ex1 + 5, eyeY + 5);
            ctx.moveTo(ex1 + 5, eyeY - 5);
            ctx.lineTo(ex1 - 5, eyeY + 5);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(ex2 - 5, eyeY - 5);
            ctx.lineTo(ex2 + 5, eyeY + 5);
            ctx.moveTo(ex2 + 5, eyeY - 5);
            ctx.lineTo(ex2 - 5, eyeY + 5);
            ctx.stroke();
        }
    }
    
    roundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.fill();
    }
}

// ===========================================
// BOT CLASS
// ===========================================

class Bot {
    constructor(player, level, config) {
        this.player = player;
        this.level = level;
        this.config = config;
        
        // Bot decision timing
        this.thinkTimer = 0;
        this.thinkInterval = 100; // Think every 100ms
        
        // Current decision
        this.currentInput = { left: false, right: false, jump: false };
        
        // Pathfinding state
        this.targetPlatform = null;
        this.stuckTimer = 0;
        this.lastX = 0;
        this.lastY = 0;
        
        // Randomness for imperfection
        this.mistakeChance = 0.05; // 5% chance to make a "mistake"
    }
    
    think(opponent, chaosRule, dt) {
        this.thinkTimer += dt * 1000;
        
        // Check if stuck
        if (Math.abs(this.player.x - this.lastX) < 1 && Math.abs(this.player.y - this.lastY) < 1) {
            this.stuckTimer += dt * 1000;
        } else {
            this.stuckTimer = 0;
        }
        this.lastX = this.player.x;
        this.lastY = this.player.y;
        
        if (this.thinkTimer < this.thinkInterval) {
            return this.currentInput;
        }
        
        this.thinkTimer = 0;
        
        // Random mistake - sometimes do nothing or wrong thing
        if (Math.random() < this.mistakeChance) {
            this.currentInput = { left: false, right: false, jump: Math.random() > 0.5 };
            return this.currentInput;
        }
        
        const goal = this.level.goal;
        const playerCenterX = this.player.x + this.player.width / 2;
        const playerCenterY = this.player.y + this.player.height / 2;
        const goalCenterX = goal.x + goal.width / 2;
        const goalCenterY = goal.y + goal.height / 2;
        
        let moveLeft = false;
        let moveRight = false;
        let jump = false;
        
        // Basic navigation: move towards goal X position
        const xDiff = goalCenterX - playerCenterX;
        const xThreshold = 20;
        
        if (xDiff > xThreshold) {
            moveRight = true;
        } else if (xDiff < -xThreshold) {
            moveLeft = true;
        }
        
        // Jump logic
        const shouldJump = this.shouldJump(opponent, chaosRule, goalCenterY);
        jump = shouldJump;
        
        // If stuck, try jumping
        if (this.stuckTimer > 500) {
            jump = true;
            // Also try changing direction
            if (Math.random() > 0.5) {
                moveLeft = !moveLeft;
                moveRight = !moveRight;
            }
        }
        
        // Handle inverted controls (bot knows its controls are inverted)
        if (this.player.controlsInverted) {
            [moveLeft, moveRight] = [moveRight, moveLeft];
        }
        
        this.currentInput = { left: moveLeft, right: moveRight, jump: jump };
        return this.currentInput;
    }
    
    shouldJump(opponent, chaosRule, goalY) {
        const player = this.player;
        
        // Can only jump if on ground
        if (!player.onGround) return false;
        
        // Need to go up? Jump if goal is above
        const needToGoUp = (player.gravityDirection > 0 && goalY < player.y) ||
                          (player.gravityDirection < 0 && goalY > player.y);
        
        // Check for obstacles ahead
        const lookAhead = player.vx > 0 ? player.x + player.width + 20 : player.x - 20;
        const hasObstacle = this.level.platforms.some(p => {
            return lookAhead >= p.x && lookAhead <= p.x + p.width &&
                   player.y + player.height > p.y && player.y < p.y + p.height;
        });
        
        // Check for gap ahead
        const hasGap = !this.level.platforms.some(p => {
            const checkX = player.vx > 0 ? player.x + player.width + 30 : player.x - 30;
            return checkX >= p.x && checkX <= p.x + p.width &&
                   p.y > player.y && p.y < player.y + 100;
        });
        
        // Strategic chaos usage: In Newton's Nightmare, jump to flip opponent's gravity
        // when they're in a precarious position
        if (chaosRule && chaosRule.id === 'NEWTON') {
            // Jump to mess with opponent if they're mid-air or near a ledge
            if (!opponent.onGround && Math.random() > 0.3) {
                return true;
            }
        }
        
        // Normal jump decisions
        if (needToGoUp && Math.random() > 0.2) return true;
        if (hasObstacle) return true;
        if (hasGap && player.onGround) return true;
        
        // Random jump sometimes to keep things interesting
        if (Math.random() < 0.02) return true;
        
        return false;
    }
}

// ===========================================
// LEVEL CLASS
// ===========================================

class Level {
    constructor(canvasWidth, canvasHeight) {
        this.width = canvasWidth;
        this.height = canvasHeight;
        
        this.platforms = [];
        this.goal = null;
        this.checkpoints = [];
        this.triggeredCheckpoints = new Set();
        
        this.generateLevel();
    }
    
    generateLevel() {
        const w = this.width;
        const h = this.height;
        
        this.platforms = [];
        this.checkpoints = [];
        this.triggeredCheckpoints.clear();
        
        // Floor
        this.platforms.push({ x: 0, y: h - 30, width: w, height: 30, color: '#3a3a5e' });
        
        // Ceiling
        this.platforms.push({ x: 0, y: 0, width: w, height: 30, color: '#3a3a5e' });
        
        // Walls
        this.platforms.push({ x: 0, y: 0, width: 20, height: h, color: '#3a3a5e' });
        this.platforms.push({ x: w - 20, y: 0, width: 20, height: h, color: '#3a3a5e' });
        
        // Floating platforms
        this.platforms.push({ x: 80, y: h - 150, width: 150, height: 20, color: '#4a4a7e' });
        this.platforms.push({ x: w - 230, y: h - 150, width: 150, height: 20, color: '#4a4a7e' });
        this.platforms.push({ x: 150, y: h - 280, width: 130, height: 20, color: '#4a4a7e' });
        this.platforms.push({ x: w - 280, y: h - 280, width: 130, height: 20, color: '#4a4a7e' });
        this.platforms.push({ x: w/2 - 80, y: h - 200, width: 160, height: 20, color: '#5a5a9e' });
        this.platforms.push({ x: 100, y: h - 400, width: 120, height: 20, color: '#4a4a7e' });
        this.platforms.push({ x: w - 220, y: h - 400, width: 120, height: 20, color: '#4a4a7e' });
        this.platforms.push({ x: w/2 - 100, y: h - 480, width: 200, height: 20, color: '#5a5a9e' });
        this.platforms.push({ x: 300, y: h - 340, width: 80, height: 15, color: '#4a4a7e' });
        this.platforms.push({ x: w - 380, y: h - 340, width: 80, height: 15, color: '#4a4a7e' });
        
        // Goal
        this.goal = { x: w/2 - 40, y: 50, width: 80, height: 60 };
        
        // Checkpoints
        this.checkpoints.push({ id: 'cp1', x: 120, y: h - 420, width: 60, height: 20, color: '#ffcc00' });
        this.checkpoints.push({ id: 'cp2', x: w - 180, y: h - 420, width: 60, height: 20, color: '#ffcc00' });
        this.checkpoints.push({ id: 'cp3', x: w/2 - 30, y: h - 220, width: 60, height: 20, color: '#ffcc00' });
    }
    
    getSpawnPoints() {
        return {
            p1: { x: 100, y: this.height - 100 },
            p2: { x: this.width - 150, y: this.height - 100 }
        };
    }
    
    checkGoal(player) {
        return this.intersects(player, this.goal);
    }
    
    checkCheckpoint(player) {
        for (const cp of this.checkpoints) {
            const triggerId = `${player.playerNum}-${cp.id}`;
            if (!this.triggeredCheckpoints.has(triggerId) && this.intersects(player, cp)) {
                this.triggeredCheckpoints.add(triggerId);
                return cp;
            }
        }
        return null;
    }
    
    intersects(entity, rect) {
        return entity.x < rect.x + rect.width &&
               entity.x + entity.width > rect.x &&
               entity.y < rect.y + rect.height &&
               entity.y + entity.height > rect.y;
    }
    
    render(ctx) {
        for (const platform of this.platforms) {
            ctx.fillStyle = platform.color;
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fillRect(platform.x, platform.y, platform.width, 3);
        }
        
        const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7;
        for (const cp of this.checkpoints) {
            const p1Triggered = this.triggeredCheckpoints.has(`1-${cp.id}`);
            const p2Triggered = this.triggeredCheckpoints.has(`2-${cp.id}`);
            
            ctx.globalAlpha = (p1Triggered && p2Triggered) ? 0.3 : pulse;
            ctx.fillStyle = cp.color;
            ctx.fillRect(cp.x, cp.y, cp.width, cp.height);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚡', cp.x + cp.width/2, cp.y + cp.height/2 + 5);
            ctx.globalAlpha = 1;
        }
        
        this.renderGoal(ctx);
    }
    
    renderGoal(ctx) {
        const g = this.goal;
        const time = Date.now() / 1000;
        const glowSize = Math.sin(time * 3) * 5 + 10;
        
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = glowSize;
        ctx.fillStyle = '#00ff88';
        ctx.fillRect(g.x, g.y, g.width, g.height);
        ctx.fillStyle = '#00cc66';
        ctx.fillRect(g.x + 5, g.y + 5, g.width - 10, g.height - 10);
        
        const gridSize = 15;
        ctx.fillStyle = '#00ff88';
        for (let gx = 0; gx < g.width - 10; gx += gridSize * 2) {
            for (let gy = 0; gy < g.height - 10; gy += gridSize * 2) {
                ctx.fillRect(g.x + 5 + gx, g.y + 5 + gy, gridSize, gridSize);
                ctx.fillRect(g.x + 5 + gx + gridSize, g.y + 5 + gy + gridSize, gridSize, gridSize);
            }
        }
        
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GOAL', g.x + g.width/2, g.y + g.height/2 + 6);
        
        ctx.fillStyle = '#00ff88';
        ctx.beginPath();
        ctx.moveTo(g.x + g.width/2 - 15, g.y + g.height + 5);
        ctx.lineTo(g.x + g.width/2 + 15, g.y + g.height + 5);
        ctx.lineTo(g.x + g.width/2, g.y + g.height + 20);
        ctx.closePath();
        ctx.fill();
    }
}

// ===========================================
// CHAOS MANAGER
// ===========================================

class ChaosManager {
    constructor(config, ui) {
        this.config = config;
        this.ui = ui;
        this.currentRuleIndex = 0;
        this.timeSinceLastChange = 0;
        this.changeInterval = config.chaosInterval;
        this.forceNextChange = false;
        this.running = false;
        this.lastTime = 0;
    }
    
    start() {
        this.running = true;
        this.lastTime = performance.now();
        this.currentRuleIndex = 0;
        this.timeSinceLastChange = 0;
        this.ui.updateChaosRule(this.getCurrentRule().name);
    }
    
    stop() {
        this.running = false;
    }
    
    update() {
        if (!this.running) return null;
        
        const now = performance.now();
        const delta = now - this.lastTime;
        this.lastTime = now;
        this.timeSinceLastChange += delta;
        
        if (this.forceNextChange || this.timeSinceLastChange >= this.changeInterval) {
            this.forceNextChange = false;
            this.timeSinceLastChange = 0;
            return this.pickNewRule();
        }
        
        return null;
    }
    
    getCurrentRule() {
        return CHAOS_RULES[this.currentRuleIndex];
    }
    
    pickNewRule() {
        let newIndex;
        do {
            newIndex = Math.floor(Math.random() * CHAOS_RULES.length);
        } while (newIndex === this.currentRuleIndex && CHAOS_RULES.length > 1);
        
        this.currentRuleIndex = newIndex;
        return CHAOS_RULES[newIndex];
    }
    
    forceChange() {
        this.forceNextChange = true;
    }
    
    getModifiedPhysics(baseConfig) {
        const rule = this.getCurrentRule();
        const modified = { ...baseConfig };
        
        switch (rule.id) {
            case 'SLIPPERY':
                modified.friction = 0.98;
                break;
            case 'BOUNCY':
                modified.jumpForce = baseConfig.jumpForce * 1.4;
                break;
            case 'CHAOS':
                modified.gravity = baseConfig.gravity * (0.8 + Math.random() * 0.4);
                modified.playerSpeed = baseConfig.playerSpeed * (0.9 + Math.random() * 0.2);
                break;
        }
        
        return modified;
    }
}

// ===========================================
// QUIZ MANAGER
// ===========================================

class QuizManager {
    constructor(config, ui, onAnswerCallback) {
        this.config = config;
        this.ui = ui;
        this.onAnswer = onAnswerCallback;
        
        this.timeSinceLastQuiz = 0;
        this.quizInterval = config.quizInterval;
        this.quizDuration = config.quizDuration;
        
        this.running = false;
        this.lastTime = 0;
        this.isShowingQuiz = false;
        this.quizTimeout = null;
        this.usedQuestions = new Set();
        
        // For bot auto-answering
        this.currentCorrectIndex = 0;
    }
    
    start() {
        this.running = true;
        this.lastTime = performance.now();
        this.timeSinceLastQuiz = 0;
        this.isShowingQuiz = false;
        this.usedQuestions.clear();
    }
    
    stop() {
        this.running = false;
        if (this.quizTimeout) {
            clearTimeout(this.quizTimeout);
            this.quizTimeout = null;
        }
    }
    
    shouldTrigger() {
        if (!this.running || this.isShowingQuiz) return false;
        
        const now = performance.now();
        const delta = now - this.lastTime;
        this.lastTime = now;
        this.timeSinceLastQuiz += delta;
        
        const randomizedInterval = this.quizInterval + (Math.random() - 0.5) * 5000;
        return this.timeSinceLastQuiz >= randomizedInterval;
    }
    
    show() {
        this.isShowingQuiz = true;
        this.timeSinceLastQuiz = 0;
        
        const question = this.getRandomQuestion();
        this.currentCorrectIndex = question.correct;
        
        this.ui.showQuiz(
            question.question,
            question.answers,
            question.correct,
            (wasCorrect) => {
                this.isShowingQuiz = false;
                this.onAnswer(wasCorrect);
            }
        );
        
        this.quizTimeout = setTimeout(() => {
            if (this.isShowingQuiz) {
                this.isShowingQuiz = false;
                this.ui.hideQuiz();
                this.onAnswer(false);
            }
        }, this.quizDuration);
    }
    
    getRandomQuestion() {
        if (this.usedQuestions.size >= QUESTIONS.length) {
            this.usedQuestions.clear();
        }
        
        let questionIndex;
        do {
            questionIndex = Math.floor(Math.random() * QUESTIONS.length);
        } while (this.usedQuestions.has(questionIndex));
        
        this.usedQuestions.add(questionIndex);
        return this.shuffleAnswers(QUESTIONS[questionIndex]);
    }
    
    shuffleAnswers(question) {
        const answerObjs = question.answers.map((answer, index) => ({
            text: answer,
            isCorrect: index === question.correct
        }));
        
        for (let i = answerObjs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [answerObjs[i], answerObjs[j]] = [answerObjs[j], answerObjs[i]];
        }
        
        const newCorrect = answerObjs.findIndex(a => a.isCorrect);
        
        return {
            question: question.question,
            answers: answerObjs.map(a => a.text),
            correct: newCorrect
        };
    }
}

// ===========================================
// INPUT HANDLER
// ===========================================

class InputHandler {
    constructor() {
        this.keys = {
            w: false, a: false, d: false,
            ArrowUp: false, ArrowLeft: false, ArrowRight: false,
        };
        
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleKeyUp = this.handleKeyUp.bind(this);
        
        window.addEventListener('keydown', this.handleKeyDown);
        window.addEventListener('keyup', this.handleKeyUp);
    }
    
    handleKeyDown(e) {
        if (e.key === 'w' || e.key === 'W') this.keys.w = true;
        if (e.key === 'a' || e.key === 'A') this.keys.a = true;
        if (e.key === 'd' || e.key === 'D') this.keys.d = true;
        if (e.key === 'ArrowUp') this.keys.ArrowUp = true;
        if (e.key === 'ArrowLeft') this.keys.ArrowLeft = true;
        if (e.key === 'ArrowRight') this.keys.ArrowRight = true;
    }
    
    handleKeyUp(e) {
        if (e.key === 'w' || e.key === 'W') this.keys.w = false;
        if (e.key === 'a' || e.key === 'A') this.keys.a = false;
        if (e.key === 'd' || e.key === 'D') this.keys.d = false;
        if (e.key === 'ArrowUp') this.keys.ArrowUp = false;
        if (e.key === 'ArrowLeft') this.keys.ArrowLeft = false;
        if (e.key === 'ArrowRight') this.keys.ArrowRight = false;
    }
    
    getPlayerInput(inverted = false) {
        let left = this.keys.a;
        let right = this.keys.d;
        let jump = this.keys.w;
        
        if (inverted) {
            [left, right] = [right, left];
        }
        
        return { left, right, jump };
    }
    
    destroy() {
        window.removeEventListener('keydown', this.handleKeyDown);
        window.removeEventListener('keyup', this.handleKeyUp);
    }
}

// ===========================================
// GAME CLASS
// ===========================================

class Game {
    constructor(canvas, config, ui) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.config = config;
        this.ui = ui;
        
        this.canvas.width = config.canvasWidth;
        this.canvas.height = config.canvasHeight;
        
        this.state = 'COUNTDOWN';
        this.timeRemaining = config.matchDuration;
        this.lastTime = 0;
        this.animationId = null;
        
        this.countdownValue = 3;
        this.countdownTimer = 0;
        
        this.input = new InputHandler();
        this.level = new Level(config.canvasWidth, config.canvasHeight);
        
        const spawns = this.level.getSpawnPoints();
        this.player1 = new Player(1, spawns.p1.x, spawns.p1.y, '#00d4ff', config);
        this.player2 = new Player(2, spawns.p2.x, spawns.p2.y, '#ff6b6b', config);
        
        // Bot for player 2
        this.bot = new Bot(this.player2, this.level, config);
        
        this.chaos = new ChaosManager(config, this.ui);
        this.quiz = new QuizManager(config, this.ui, this.onQuizAnswer.bind(this));
        
        this.particles = [];
    }
    
    start() {
        this.lastTime = performance.now();
        this.state = 'COUNTDOWN';
        this.countdownValue = 3;
        this.countdownTimer = 0;
        
        this.ui.updateChaosRule('GET READY!');
        this.ui.updateTimer(this.config.matchDuration);
        
        this.gameLoop(this.lastTime);
    }
    
    gameLoop(currentTime) {
        const deltaTime = (currentTime - this.lastTime) / 1000;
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
                this.state = 'PLAYING';
                this.chaos.start();
                this.quiz.start();
                this.ui.updateChaosRule('GO!');
                this.ui.triggerFlash('rgba(0, 255, 136, 0.4)');
            }
        }
    }
    
    update(dt) {
        this.timeRemaining -= dt;
        this.ui.updateTimer(this.timeRemaining);
        
        if (this.timeRemaining <= 0) {
            this.endGame(null, 'Time ran out - It\'s a tie!');
            return;
        }
        
        const newRule = this.chaos.update();
        if (newRule) {
            this.applyNewChaosRule(newRule);
        }
        
        if (this.quiz.shouldTrigger()) {
            this.state = 'QUIZ';
            this.quiz.show();
            return;
        }
        
        const currentRule = this.chaos.getCurrentRule();
        
        // Player 1 input
        let input1 = this.input.getPlayerInput(this.player1.controlsInverted);
        
        // Bot input for player 2
        let input2 = this.bot.think(this.player1, currentRule, dt);
        
        // MIRROR rule affects both
        if (currentRule.id === 'MIRROR') {
            input1 = { ...input1, left: input1.right, right: input1.left };
            input2 = { ...input2, left: input2.right, right: input2.left };
        }
        
        const modifiedConfig = this.chaos.getModifiedPhysics(this.config);
        
        const origConfig1 = { ...this.player1.config };
        const origConfig2 = { ...this.player2.config };
        
        this.player1.config = { ...this.player1.config, ...modifiedConfig };
        this.player2.config = { ...this.player2.config, ...modifiedConfig };
        
        const p1Jumped = this.player1.update(input1, this.level.platforms, dt);
        const p2Jumped = this.player2.update(input2, this.level.platforms, dt);
        
        this.player1.config = origConfig1;
        this.player2.config = origConfig2;
        
        this.applyChaosEffects(p1Jumped, p2Jumped);
        this.updateParticles(dt);
        this.checkWinConditions();
    }
    
    applyNewChaosRule(rule) {
        this.ui.updateChaosRule(rule.name);
        this.ui.triggerFlash(rule.color || 'rgba(255,255,255,0.3)');
        
        if (rule.id === 'SWAP') {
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
    
    onQuizAnswer(correct) {
        this.state = 'PLAYING';
        this.chaos.forceChange();
        
        this.spawnParticles(this.config.canvasWidth / 2, this.config.canvasHeight / 2,
            correct ? '#00ff88' : '#ff6b6b', 15);
        
        if (correct) {
            // Player answered correctly - boost player
            this.player1.applyBoost(this.config.boostDuration);
            this.spawnParticles(this.player1.x, this.player1.y, '#00ff88', 10);
        } else {
            // Wrong answer - random effect on player
            const effect = Math.floor(Math.random() * 3);
            switch (effect) {
                case 0:
                    this.player1.applyStun(this.config.stunDuration);
                    break;
                case 1:
                    this.player1.invertControls(this.config.invertDuration);
                    break;
                case 2:
                    this.player1.flipGravity();
                    break;
            }
            this.spawnParticles(this.player1.x, this.player1.y, '#ff6b6b', 10);
        }
        
        this.ui.triggerFlash(correct ? 'rgba(0, 255, 136, 0.3)' : 'rgba(255, 107, 107, 0.3)');
    }
    
    checkWinConditions() {
        if (this.level.checkGoal(this.player1)) {
            this.endGame(1, 'You reached the goal first!');
            return;
        }
        
        if (this.level.checkGoal(this.player2)) {
            this.endGame(2, 'The Bot reached the goal first!');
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
        
        if (winner === null) {
            winner = Math.random() > 0.5 ? 1 : 2;
            reason = 'Time ran out!';
        }
        
        this.ui.showGameOver(winner, reason);
    }
    
    spawnParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x, y: y,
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
    
    render() {
        const ctx = this.ctx;
        
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.level.render(ctx);
        this.renderParticles(ctx);
        
        this.player1.render(ctx);
        this.player2.render(ctx);
        
        this.renderPlayerLabels(ctx);
        
        if (this.state === 'COUNTDOWN') {
            this.renderCountdown(ctx);
        }
    }
    
    renderCountdown(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        const text = this.countdownValue > 0 ? this.countdownValue.toString() : 'GO!';
        const scale = 1 + (1 - this.countdownTimer) * 0.5;
        
        ctx.save();
        ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        ctx.scale(scale, scale);
        
        ctx.fillStyle = this.countdownValue > 0 ? '#fff' : '#00ff88';
        ctx.font = 'bold 120px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 0, 0);
        
        ctx.restore();
        
        ctx.fillStyle = '#aaa';
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('YOU: W A D  |  Race to the GOAL!', this.canvas.width / 2, this.canvas.height / 2 + 100);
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
        ctx.fillStyle = '#00d4ff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('YOU', this.player1.x + this.player1.width/2, this.player1.y - 10);
        
        ctx.fillStyle = '#ff6b6b';
        ctx.fillText('BOT', this.player2.x + this.player2.width/2, this.player2.y - 10);
        
        if (this.player1.controlsInverted) {
            ctx.fillStyle = '#ffcc00';
            ctx.fillText('⟳', this.player1.x + this.player1.width/2, this.player1.y - 25);
        }
        if (this.player2.controlsInverted) {
            ctx.fillStyle = '#ffcc00';
            ctx.fillText('⟳', this.player2.x + this.player2.width/2, this.player2.y - 25);
        }
        
        if (this.player1.gravityFlipped) {
            ctx.fillText('↑', this.player1.x + this.player1.width/2 + 15, this.player1.y - 10);
        }
        if (this.player2.gravityFlipped) {
            ctx.fillText('↑', this.player2.x + this.player2.width/2 + 15, this.player2.y - 10);
        }
    }
}

// ===========================================
// MAIN APP INITIALIZATION
// ===========================================

document.addEventListener('DOMContentLoaded', () => {
    // DOM References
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
    
    const quizQuestion = document.getElementById('quiz-question');
    const quizAnswers = document.getElementById('quiz-answers');
    const quizTimerBar = document.getElementById('quiz-timer-bar');
    
    let game = null;
    
    // Screen Management
    function showScreen(screenId) {
        menuScreen.classList.remove('active');
        gameScreen.classList.remove('active');
        gameoverScreen.classList.remove('active');
        quizOverlay.classList.remove('active');
        document.getElementById(screenId).classList.add('active');
    }
    
    // UI Callbacks
    function updateTimer(seconds) {
        timerDisplay.textContent = Math.ceil(seconds);
        timerDisplay.style.color = seconds <= 10 ? '#ff6b6b' : '#fff';
    }
    
    function updateChaosRule(ruleName) {
        chaosRuleDisplay.textContent = ruleName;
        chaosRuleDisplay.style.animation = 'none';
        chaosRuleDisplay.offsetHeight;
        chaosRuleDisplay.style.animation = 'rulePulse 0.5s ease-out';
    }
    
    function triggerFlash(color) {
        effectFlash.style.background = color;
        effectFlash.classList.add('flash');
        setTimeout(() => effectFlash.classList.remove('flash'), 300);
    }
    
    function showGameOver(winner, reason) {
        const winnerLabel = winner === 1 ? 'YOU WIN!' : 'BOT WINS!';
        winnerText.textContent = winnerLabel;
        winnerText.className = winner === 1 ? 'p1-win' : 'p2-win';
        winReason.textContent = reason;
        showScreen('gameover-screen');
    }
    
    function showQuiz(question, answers, correctIndex, onAnswer) {
        quizQuestion.textContent = question;
        quizAnswers.innerHTML = '';
        
        answers.forEach((answer, index) => {
            const btn = document.createElement('button');
            btn.className = 'quiz-btn';
            btn.textContent = answer;
            btn.addEventListener('click', () => {
                quizAnswers.querySelectorAll('.quiz-btn').forEach(b => b.disabled = true);
                
                if (index === correctIndex) {
                    btn.classList.add('correct');
                } else {
                    btn.classList.add('wrong');
                    quizAnswers.children[correctIndex].classList.add('correct');
                }
                
                setTimeout(() => {
                    hideQuiz();
                    onAnswer(index === correctIndex);
                }, 800);
            });
            quizAnswers.appendChild(btn);
        });
        
        quizOverlay.classList.add('active');
        
        quizTimerBar.style.width = '100%';
        quizTimerBar.style.transition = 'none';
        quizTimerBar.offsetHeight;
        quizTimerBar.style.transition = `width ${CONFIG.quizDuration}ms linear`;
        quizTimerBar.style.width = '0%';
    }
    
    function hideQuiz() {
        quizOverlay.classList.remove('active');
    }
    
    // Event Listeners
    startBtn.addEventListener('click', () => {
        console.log('Start button clicked!');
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
    
    // Prevent scrolling with arrow keys
    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }
    });
    
    // Initialize
    showScreen('menu-screen');
    console.log('🎮 Gravity Chaos loaded!');
});
