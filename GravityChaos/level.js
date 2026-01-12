/**
 * GRAVITY CHAOS - Level System
 * Handles level layout, platforms, checkpoints, and goals
 */

export class Level {
    constructor(canvasWidth, canvasHeight) {
        this.width = canvasWidth;
        this.height = canvasHeight;
        
        // Platform list
        this.platforms = [];
        
        // Goal zone
        this.goal = null;
        
        // Checkpoints (triggers that invert opponent's controls)
        this.checkpoints = [];
        this.triggeredCheckpoints = new Set();
        
        // Generate level
        this.generateLevel();
    }
    
    // ===========================================
    // LEVEL GENERATION
    // ===========================================
    
    generateLevel() {
        const w = this.width;
        const h = this.height;
        
        // Clear existing
        this.platforms = [];
        this.checkpoints = [];
        this.triggeredCheckpoints.clear();
        
        // Floor
        this.platforms.push({
            x: 0,
            y: h - 30,
            width: w,
            height: 30,
            color: '#3a3a5e'
        });
        
        // Ceiling
        this.platforms.push({
            x: 0,
            y: 0,
            width: w,
            height: 30,
            color: '#3a3a5e'
        });
        
        // Left wall
        this.platforms.push({
            x: 0,
            y: 0,
            width: 20,
            height: h,
            color: '#3a3a5e'
        });
        
        // Right wall
        this.platforms.push({
            x: w - 20,
            y: 0,
            width: 20,
            height: h,
            color: '#3a3a5e'
        });
        
        // ===== FLOATING PLATFORMS =====
        
        // Lower left platform
        this.platforms.push({
            x: 80,
            y: h - 150,
            width: 150,
            height: 20,
            color: '#4a4a7e'
        });
        
        // Lower right platform
        this.platforms.push({
            x: w - 230,
            y: h - 150,
            width: 150,
            height: 20,
            color: '#4a4a7e'
        });
        
        // Middle left platform
        this.platforms.push({
            x: 150,
            y: h - 280,
            width: 130,
            height: 20,
            color: '#4a4a7e'
        });
        
        // Middle right platform
        this.platforms.push({
            x: w - 280,
            y: h - 280,
            width: 130,
            height: 20,
            color: '#4a4a7e'
        });
        
        // Center platform (checkpoint!)
        this.platforms.push({
            x: w/2 - 80,
            y: h - 200,
            width: 160,
            height: 20,
            color: '#5a5a9e'
        });
        
        // Upper platforms (leading to goal)
        this.platforms.push({
            x: 100,
            y: h - 400,
            width: 120,
            height: 20,
            color: '#4a4a7e'
        });
        
        this.platforms.push({
            x: w - 220,
            y: h - 400,
            width: 120,
            height: 20,
            color: '#4a4a7e'
        });
        
        // Top center platform (near goal)
        this.platforms.push({
            x: w/2 - 100,
            y: h - 480,
            width: 200,
            height: 20,
            color: '#5a5a9e'
        });
        
        // Small stepping stones
        this.platforms.push({
            x: 300,
            y: h - 340,
            width: 80,
            height: 15,
            color: '#4a4a7e'
        });
        
        this.platforms.push({
            x: w - 380,
            y: h - 340,
            width: 80,
            height: 15,
            color: '#4a4a7e'
        });
        
        // ===== GOAL ZONE =====
        // Goal is at the very top center
        this.goal = {
            x: w/2 - 40,
            y: 50,
            width: 80,
            height: 60
        };
        
        // ===== CHECKPOINTS =====
        // These trigger control inversion on the opponent
        
        // Checkpoint 1 - Left side
        this.checkpoints.push({
            id: 'cp1',
            x: 120,
            y: h - 420,
            width: 60,
            height: 20,
            color: '#ffcc00'
        });
        
        // Checkpoint 2 - Right side
        this.checkpoints.push({
            id: 'cp2',
            x: w - 180,
            y: h - 420,
            width: 60,
            height: 20,
            color: '#ffcc00'
        });
        
        // Checkpoint 3 - Center
        this.checkpoints.push({
            id: 'cp3',
            x: w/2 - 30,
            y: h - 220,
            width: 60,
            height: 20,
            color: '#ffcc00'
        });
    }
    
    // ===========================================
    // SPAWN POINTS
    // ===========================================
    
    getSpawnPoints() {
        return {
            p1: { x: 100, y: this.height - 100 },
            p2: { x: this.width - 150, y: this.height - 100 }
        };
    }
    
    // ===========================================
    // COLLISION CHECKS
    // ===========================================
    
    checkGoal(player) {
        return this.intersects(player, this.goal);
    }
    
    checkCheckpoint(player) {
        for (const cp of this.checkpoints) {
            // Only trigger each checkpoint once per player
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
    
    // ===========================================
    // RENDER
    // ===========================================
    
    render(ctx) {
        // Draw platforms
        for (const platform of this.platforms) {
            ctx.fillStyle = platform.color;
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
            
            // Add subtle highlight on top
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fillRect(platform.x, platform.y, platform.width, 3);
        }
        
        // Draw checkpoints with pulsing effect
        const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7;
        for (const cp of this.checkpoints) {
            // Check if already triggered by both players
            const p1Triggered = this.triggeredCheckpoints.has(`1-${cp.id}`);
            const p2Triggered = this.triggeredCheckpoints.has(`2-${cp.id}`);
            
            if (p1Triggered && p2Triggered) {
                // Dim if fully used
                ctx.globalAlpha = 0.3;
            } else {
                ctx.globalAlpha = pulse;
            }
            
            ctx.fillStyle = cp.color;
            ctx.fillRect(cp.x, cp.y, cp.width, cp.height);
            
            // Star icon
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚡', cp.x + cp.width/2, cp.y + cp.height/2 + 5);
            
            ctx.globalAlpha = 1;
        }
        
        // Draw goal with animated effect
        this.renderGoal(ctx);
    }
    
    renderGoal(ctx) {
        const g = this.goal;
        const time = Date.now() / 1000;
        
        // Glow effect
        const glowSize = Math.sin(time * 3) * 5 + 10;
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = glowSize;
        
        // Goal background
        ctx.fillStyle = '#00ff88';
        ctx.fillRect(g.x, g.y, g.width, g.height);
        
        // Inner pattern
        ctx.fillStyle = '#00cc66';
        ctx.fillRect(g.x + 5, g.y + 5, g.width - 10, g.height - 10);
        
        // Checkered pattern
        const gridSize = 15;
        ctx.fillStyle = '#00ff88';
        for (let gx = 0; gx < g.width - 10; gx += gridSize * 2) {
            for (let gy = 0; gy < g.height - 10; gy += gridSize * 2) {
                ctx.fillRect(g.x + 5 + gx, g.y + 5 + gy, gridSize, gridSize);
                ctx.fillRect(g.x + 5 + gx + gridSize, g.y + 5 + gy + gridSize, gridSize, gridSize);
            }
        }
        
        ctx.shadowBlur = 0;
        
        // Goal label
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GOAL', g.x + g.width/2, g.y + g.height/2 + 6);
        
        // Arrow pointing down
        ctx.fillStyle = '#00ff88';
        ctx.beginPath();
        ctx.moveTo(g.x + g.width/2 - 15, g.y + g.height + 5);
        ctx.lineTo(g.x + g.width/2 + 15, g.y + g.height + 5);
        ctx.lineTo(g.x + g.width/2, g.y + g.height + 20);
        ctx.closePath();
        ctx.fill();
    }
}
