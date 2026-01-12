/**
 * GRAVITY CHAOS - Player Class
 * Handles player physics, movement, and effects
 */

export class Player {
    constructor(playerNum, x, y, color, config) {
        this.playerNum = playerNum;
        this.x = x;
        this.y = y;
        this.color = color;
        this.config = config;
        
        // Dimensions
        this.width = 40;
        this.height = 50;
        
        // Physics
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        
        // Gravity state (can be flipped)
        this.gravityFlipped = false;
        this.gravityDirection = 1; // 1 = down, -1 = up
        
        // Effects
        this.controlsInverted = false;
        this.invertTimer = 0;
        
        this.stunned = false;
        this.stunTimer = 0;
        
        this.boosted = false;
        this.boostTimer = 0;
        
        // Jump state (for detecting new jumps)
        this.wasJumpPressed = false;
        this.canJump = true;
        
        // Visual effects
        this.squash = 1; // For squash/stretch animation
        this.trail = []; // Position trail for visual effect
    }
    
    // ===========================================
    // UPDATE
    // ===========================================
    
    update(input, platforms, dt) {
        let jumped = false;
        
        // Update effect timers
        this.updateEffects(dt);
        
        // Skip movement if stunned
        if (this.stunned) {
            // Still apply gravity when stunned
            this.applyGravity();
            this.handleCollisions(platforms);
            return false;
        }
        
        // Horizontal movement
        const speed = this.boosted ? this.config.playerSpeed * 1.5 : this.config.playerSpeed;
        
        if (input.left) {
            this.vx = -speed;
        } else if (input.right) {
            this.vx = speed;
        } else {
            this.vx *= this.config.friction;
        }
        
        // Jumping
        if (input.jump && !this.wasJumpPressed && this.onGround && this.canJump) {
            this.vy = this.config.jumpForce * this.gravityDirection;
            this.onGround = false;
            this.canJump = false;
            this.squash = 0.6; // Squash on jump
            jumped = true;
        }
        
        // Track jump key state for edge detection
        this.wasJumpPressed = input.jump;
        
        // Apply gravity
        this.applyGravity();
        
        // Apply velocity
        this.x += this.vx;
        this.y += this.vy;
        
        // Handle collisions
        this.handleCollisions(platforms);
        
        // Update visual effects
        this.updateVisuals(dt);
        
        // Update trail
        this.updateTrail();
        
        return jumped;
    }
    
    // ===========================================
    // PHYSICS
    // ===========================================
    
    applyGravity() {
        const gravity = this.config.gravity * this.gravityDirection;
        this.vy += gravity;
        
        // Terminal velocity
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
            // Check if we're colliding with this platform
            if (this.intersects(platform)) {
                // Determine collision side
                const overlapLeft = (this.x + this.width) - platform.x;
                const overlapRight = (platform.x + platform.width) - this.x;
                const overlapTop = (this.y + this.height) - platform.y;
                const overlapBottom = (platform.y + platform.height) - this.y;
                
                // Find smallest overlap
                const minOverlapX = Math.min(overlapLeft, overlapRight);
                const minOverlapY = Math.min(overlapTop, overlapBottom);
                
                if (minOverlapX < minOverlapY) {
                    // Horizontal collision
                    if (overlapLeft < overlapRight) {
                        this.x = platform.x - this.width;
                    } else {
                        this.x = platform.x + platform.width;
                    }
                    this.vx = 0;
                } else {
                    // Vertical collision
                    if (overlapTop < overlapBottom) {
                        // Landing on top (normal gravity)
                        if (this.gravityDirection > 0) {
                            this.y = platform.y - this.height;
                            this.onGround = true;
                            this.canJump = true;
                            if (this.vy > 5) {
                                this.squash = 1.3; // Squash on land
                            }
                        } else {
                            this.y = platform.y - this.height;
                        }
                    } else {
                        // Hitting bottom (or ceiling with flipped gravity)
                        if (this.gravityDirection < 0) {
                            this.y = platform.y + platform.height;
                            this.onGround = true;
                            this.canJump = true;
                            if (this.vy < -5) {
                                this.squash = 1.3;
                            }
                        } else {
                            this.y = platform.y + platform.height;
                        }
                    }
                    this.vy = 0;
                }
            }
        }
        
        // Boundary collision (keep in canvas)
        const canvasWidth = this.config.canvasWidth;
        const canvasHeight = this.config.canvasHeight;
        
        if (this.x < 0) {
            this.x = 0;
            this.vx = 0;
        }
        if (this.x + this.width > canvasWidth) {
            this.x = canvasWidth - this.width;
            this.vx = 0;
        }
        if (this.y < 0) {
            this.y = 0;
            this.vy = 0;
            if (this.gravityDirection < 0) {
                this.onGround = true;
                this.canJump = true;
            }
        }
        if (this.y + this.height > canvasHeight) {
            this.y = canvasHeight - this.height;
            this.vy = 0;
            if (this.gravityDirection > 0) {
                this.onGround = true;
                this.canJump = true;
            }
        }
    }
    
    intersects(rect) {
        return this.x < rect.x + rect.width &&
               this.x + this.width > rect.x &&
               this.y < rect.y + rect.height &&
               this.y + this.height > rect.y;
    }
    
    // ===========================================
    // EFFECTS
    // ===========================================
    
    updateEffects(dt) {
        const dtMs = dt * 1000;
        
        // Control inversion timer
        if (this.controlsInverted) {
            this.invertTimer -= dtMs;
            if (this.invertTimer <= 0) {
                this.controlsInverted = false;
            }
        }
        
        // Stun timer
        if (this.stunned) {
            this.stunTimer -= dtMs;
            if (this.stunTimer <= 0) {
                this.stunned = false;
            }
        }
        
        // Boost timer
        if (this.boosted) {
            this.boostTimer -= dtMs;
            if (this.boostTimer <= 0) {
                this.boosted = false;
            }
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
    
    // ===========================================
    // VISUALS
    // ===========================================
    
    updateVisuals(dt) {
        // Smoothly return squash to normal
        this.squash += (1 - this.squash) * 0.2;
    }
    
    updateTrail() {
        // Add current position to trail
        this.trail.push({ x: this.x + this.width/2, y: this.y + this.height/2 });
        
        // Keep trail short
        if (this.trail.length > 8) {
            this.trail.shift();
        }
    }
    
    render(ctx) {
        // Draw trail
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
        
        // Calculate squash/stretch dimensions
        const drawWidth = this.width * (2 - this.squash);
        const drawHeight = this.height * this.squash;
        const drawX = this.x + (this.width - drawWidth) / 2;
        const drawY = this.y + (this.height - drawHeight);
        
        // Draw player body
        ctx.fillStyle = this.stunned ? '#666' : this.color;
        
        // Add glow effect when boosted
        if (this.boosted) {
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 20;
        }
        
        // Main body (rounded rectangle)
        this.roundRect(ctx, drawX, drawY, drawWidth, drawHeight, 8);
        
        // Reset shadow
        ctx.shadowBlur = 0;
        
        // Draw eyes
        const eyeY = drawY + drawHeight * 0.3;
        const eyeSize = 8;
        const eyeSpacing = drawWidth * 0.3;
        
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(drawX + drawWidth/2 - eyeSpacing/2, eyeY, eyeSize, 0, Math.PI * 2);
        ctx.arc(drawX + drawWidth/2 + eyeSpacing/2, eyeY, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Pupils (look in direction of movement)
        const pupilOffset = Math.sign(this.vx) * 3;
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.arc(drawX + drawWidth/2 - eyeSpacing/2 + pupilOffset, eyeY, 4, 0, Math.PI * 2);
        ctx.arc(drawX + drawWidth/2 + eyeSpacing/2 + pupilOffset, eyeY, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Stunned indicator (X eyes)
        if (this.stunned) {
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 2;
            const ex1 = drawX + drawWidth/2 - eyeSpacing/2;
            const ex2 = drawX + drawWidth/2 + eyeSpacing/2;
            
            // X on left eye
            ctx.beginPath();
            ctx.moveTo(ex1 - 5, eyeY - 5);
            ctx.lineTo(ex1 + 5, eyeY + 5);
            ctx.moveTo(ex1 + 5, eyeY - 5);
            ctx.lineTo(ex1 - 5, eyeY + 5);
            ctx.stroke();
            
            // X on right eye
            ctx.beginPath();
            ctx.moveTo(ex2 - 5, eyeY - 5);
            ctx.lineTo(ex2 + 5, eyeY + 5);
            ctx.moveTo(ex2 + 5, eyeY - 5);
            ctx.lineTo(ex2 - 5, eyeY + 5);
            ctx.stroke();
        }
        
        // Inverted controls indicator (spiral above head)
        if (this.controlsInverted) {
            ctx.fillStyle = '#ffcc00';
            ctx.font = 'bold 20px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⟳', this.x + this.width/2, this.y - 5);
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
