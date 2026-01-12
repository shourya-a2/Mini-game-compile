# Treasure Dig Duel

A thrilling 1v1 treasure hunting game with math duels and sabotage mechanics!

## How to Play

1. **Open `index.html`** in any browser
2. **Click START DIGGING** to begin
3. **Click ground tiles** to dig - you start with 4 digs
4. **Win MATH DUELS** to earn more digs (race the bot!)
5. **Find SABOTAGE ITEMS** to use against the bot
6. **First to find the 💎 diamond wins!**

## Game Mechanics

### Digging
- Start with **4 digs**
- Click any grass tile to dig
- Results:
  - 💨 Empty soil
  - ✨ Near miss - diamond is close!
  - 🪙🦴💍 Small loot (bonus points)
  - 💩 Mud Ball (sabotage item)
  - 🧤 Thief Glove (sabotage item)
  - 💎 DIAMOND - YOU WIN!

### Math Duels (⚔️)
- Random **Speed Duels** interrupt the game
- Both you and the bot race to answer a multiplication question
- **First correct answer wins +2 digs!**
- If you run out of digs, solve a question to continue

### Sabotage Items
| Item | Icon | Effect |
|------|------|--------|
| **Mud Ball** | 💩 | Stun the bot for 4 seconds! |
| **Thief Glove** | 🧤 | Steal 1 dig from the bot! |

Click the item slots in your HUD to use them.

### Power-Ups
| Power-Up | Icon | Effect |
|----------|------|--------|
| **Radar** | 📡 | Scan 3×3 area - hot tiles glow! |
| **Bonus** | ➕ | +1 dig instantly |
| **Scan** | 🔍 | Check if diamond is in row/column |
| **Wild** | 🎲 | Auto-dig a random tile |

### Proximity Meter
The bar at the bottom shows who is closer to the diamond:
- 🧑 Green = Your closest dig
- 🤖 Purple = Bot's closest dig

### Winning
- **Find the diamond** = Instant win!
- **Time runs out** = Closest dig wins
- **Tie** = Loot score decides, then coin flip

## Bot Personality
The bot will taunt you! Watch for chat bubbles:
- "I'm winning!" - When bot is closer
- "Ouch!" - When you sabotage it
- "Too slow!" - When bot wins a duel

## Controls

- **Mouse/Touch**: Click tiles to dig
- **Escape**: Cancel active power-up

## Customization

Edit `game.js` CONFIG object:

```javascript
const CONFIG = {
  gridSize: 8,              // Grid size
  matchDuration: 60,        // Match length (seconds)
  startingDigs: 4,          // Starting digs
  
  // Loot chances
  lootChance: 0.2,          // 20% small loot
  mudChance: 0.08,          // 8% mud ball
  stealChance: 0.05,        // 5% thief glove
  
  // Duel settings
  duelInterval: 15000,      // Duel every ~15s
  duelDuration: 6000,       // 6 seconds to answer
};
```

## Browser Support

- Chrome/Chromium (recommended)
- Firefox
- Safari
- Edge

No installation - just open `index.html`!
