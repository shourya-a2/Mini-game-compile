# Light Buzzer

A fast-paced arcade reflex game where you race to tap lit buttons before they time out!

## How to Play

1. **Open `index.html`** in any browser
2. **Select a mode** (Rush or Endless)
3. **Click START** to begin
4. When the **BUZZ!** sounds, buttons light up red
5. **Tap/click** the lit buttons or press **keys 1-9** to turn them off
6. Be fast — lights time out and you lose points (or lives)!

## Game Modes

| Mode | Description |
|------|-------------|
| **Rush** | Score as many points as possible in 60 seconds |
| **Endless** | Play until you lose all 3 lives (lights timing out costs a life) |

## Controls

| Input | Action |
|-------|--------|
| **Mouse/Touch** | Click or tap any lit button |
| **Keyboard 1-9** | Press the number matching the button position |

Button layout matches the numpad:

```
[1] [2] [3]
[4] [5] [6]
[7] [8] [9]
```

## Scoring

- **Base points**: 100 per light turned off
- **Reaction bonus**: Up to +50 for fast reactions (under 500ms)
- **Streak multiplier**: +10% every 5 consecutive hits
- **Wrong press**: -25 points and streak reset

## Difficulty Progression

The game gets harder as you play:

| Difficulty | Lights | Timeout |
|------------|--------|---------|
| **Easy** | 1 | 2.5s |
| **Medium** | 2 | 2.0s |
| **Hard** | 3 | 1.5s |
| **Insane** | 4-5 | 0.8-1.0s |

Difficulty increases every 3 rounds.

## Features

- **Web Audio** buzzer and feedback sounds (toggle with 🔊 button)
- **Keyboard + touch/mouse** hybrid controls
- **Responsive design** for mobile and desktop
- **Reduced motion support** for accessibility
- **No dependencies** — just open the HTML file!

## Browser Support

- Chrome/Chromium (recommended)
- Firefox
- Safari
- Edge

## Customization

Edit the `CONFIG` object in `game.js` to tweak:

```javascript
const CONFIG = {
  rushDuration: 60,        // Rush mode length (seconds)
  startingLives: 3,        // Endless mode lives
  initialLightCount: 1,    // Starting simultaneous lights
  maxLightCount: 5,        // Maximum simultaneous lights
  initialTimeout: 2500,    // Starting timeout (ms)
  minTimeout: 800,         // Minimum timeout at max difficulty
  // ... and more
};
```
