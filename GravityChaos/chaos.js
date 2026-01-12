/**
 * GRAVITY CHAOS - Chaos System
 * Manages the rotating chaos rules that make the game unpredictable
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
// CHAOS MANAGER CLASS
// ===========================================

export class ChaosManager {
    constructor(config, ui) {
        this.config = config;
        this.ui = ui;
        
        // Current rule index
        this.currentRuleIndex = 0;
        
        // Timer for rule changes
        this.timeSinceLastChange = 0;
        this.changeInterval = config.chaosInterval;
        
        // For forced changes (from quiz answers)
        this.forceNextChange = false;
        
        // Running state
        this.running = false;
        this.lastTime = 0;
    }
    
    // ===========================================
    // LIFECYCLE
    // ===========================================
    
    start() {
        this.running = true;
        this.lastTime = performance.now();
        this.currentRuleIndex = 0;
        this.timeSinceLastChange = 0;
        
        // Show initial rule
        this.ui.updateChaosRule(this.getCurrentRule().name);
    }
    
    stop() {
        this.running = false;
    }
    
    // ===========================================
    // UPDATE
    // ===========================================
    
    update() {
        if (!this.running) return null;
        
        const now = performance.now();
        const delta = now - this.lastTime;
        this.lastTime = now;
        
        this.timeSinceLastChange += delta;
        
        // Check if it's time for a new rule
        if (this.forceNextChange || this.timeSinceLastChange >= this.changeInterval) {
            this.forceNextChange = false;
            this.timeSinceLastChange = 0;
            
            // Pick a new random rule (different from current)
            const newRule = this.pickNewRule();
            return newRule;
        }
        
        return null;
    }
    
    // ===========================================
    // RULE MANAGEMENT
    // ===========================================
    
    getCurrentRule() {
        return CHAOS_RULES[this.currentRuleIndex];
    }
    
    pickNewRule() {
        // Get a random rule that's different from current
        let newIndex;
        do {
            newIndex = Math.floor(Math.random() * CHAOS_RULES.length);
        } while (newIndex === this.currentRuleIndex && CHAOS_RULES.length > 1);
        
        this.currentRuleIndex = newIndex;
        return CHAOS_RULES[newIndex];
    }
    
    forceChange() {
        // Force a rule change on next update (called after quiz)
        this.forceNextChange = true;
    }
    
    // ===========================================
    // RULE HELPERS
    // ===========================================
    
    isRuleActive(ruleId) {
        return this.getCurrentRule().id === ruleId;
    }
    
    // Get modified physics values based on current rule
    getModifiedPhysics(baseConfig) {
        const rule = this.getCurrentRule();
        const modified = { ...baseConfig };
        
        switch (rule.id) {
            case 'SLIPPERY':
                modified.friction = 0.98; // Much more slippery
                break;
            case 'BOUNCY':
                modified.jumpForce = baseConfig.jumpForce * 1.4; // Higher jumps
                break;
            case 'CHAOS':
                // Random small modifications
                modified.gravity = baseConfig.gravity * (0.8 + Math.random() * 0.4);
                modified.playerSpeed = baseConfig.playerSpeed * (0.9 + Math.random() * 0.2);
                break;
        }
        
        return modified;
    }
}

// ===========================================
// EXPORTS
// ===========================================

export { CHAOS_RULES };
