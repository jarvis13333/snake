# 🐍 Snake — Retro Comic Arcade

A browser-based Snake game with a retro comic / pixel arcade look. Pick levels, customize your snake, chase high scores, and clear goals before the grid takes you out.

---

## ✨ Features

- 🎮 **Classic Snake Gameplay**: Grow by eating food, avoid walls, obstacles, and your own body.
- 🗺️ **Level Select**: Multiple stages with different layouts — open field, rings, alleys, borders, mazes, speed runs, endless, and a boss zone.
- 🔒 **Progression**: Clear goals to unlock the next level; per-level best scores and star tracking saved locally.
- 🎨 **Snake Workshop**: Pick skins, colors, and patterns, then preview before you play.
- 🍎 **Food Variants**: Apples for base points, cherries for double score, and slow pills that temporarily reduce speed.
- 👾 **Enemies**: Hostile sprites patrol tougher levels and can steal your food or end a life.
- ❤️ **Lives & Goals**: Three lives per run, goal food targets on most stages, endless mode for pure high-score chasing.
- 🔊 **Audio & FX**: BGM / SFX with mute toggle, optional CRT filter, and noise background settings.
- 📱 **Controls**: Arrow keys or WASD on desktop; swipe to steer on mobile. Pause from HUD or keyboard.
- 💾 **Local Persistence**: Scores, bests, unlock stars, skin choice, and settings stored in `localStorage`.

---

## 🏗️ Tech Stack

| Category | Technology |
| --- | --- |
| 🖥️ Frontend | HTML5, custom CSS, Canvas 2D |
| 🎨 UI | Press Start 2P, comic-panel layout, pixel / CRT overlays |
| ⚙️ Game Logic | Vanilla JavaScript (modular scripts) |
| 🔙 Serve | PHP (Apache / XAMPP) — thin page shell |
| 💾 Persistence | Browser `localStorage` |
| 🛠️ Local Dev | XAMPP (Apache) or any static / PHP host |

---

## 🚀 Quick Start

### 1. Requirements

- PHP 7.4+ (optional — any static server works if you rename / serve `index.php` as HTML)
- Apache (XAMPP recommended for local use)
- Modern browser with Canvas and Web Audio support

### 2. Install

1. Place the project under your web root, e.g. `C:\xampp\htdocs\snake`

2. Start Apache (XAMPP Control Panel).

3. Open `http://localhost/snake` and play.

No database setup is required.

### 3. Controls

| Input | Action |
| --- | --- |
| Arrow keys / WASD | Steer |
| Space (in play) | Pause / resume |
| Swipe (touch) | Steer on mobile |
| Top bar icons | Mute, CRT filter, Settings |

---

## 🎬 Project Walkthrough

One video covering the full game — menu, levels, workshop, gameplay, and game over:

<!-- Paste your walkthrough video link here -->

---

## 📁 Project Structure

```text
snake/
├── index.php              # Page shell & screen markup
├── css/
│   ├── base.css           # Tokens, layout, comic UI chrome
│   └── screens.css        # Menu, levels, play HUD, workshop, game over
├── js/
│   ├── config.js          # Levels, food types, skins, storage keys
│   ├── obstacles.js       # Obstacle layout builders
│   ├── audio.js           # BGM / SFX helpers
│   └── game.js            # Screens, loop, scoring, rendering
└── README.md
```

---

## 🖼️ Project Screenshots

<table border="0">
  <tr>
    <td>
      <!-- Main menu -->
      <img src="" width="400" style="border-radius: 8px; border: 1px solid #e1e4e8; margin: 4px;" alt="Main menu" />
    </td>
    <td>
      <!-- Level select -->
      <img src="" width="400" style="border-radius: 8px; border: 1px solid #e1e4e8; margin: 4px;" alt="Level select" />
    </td>
  </tr>
  <tr>
    <td>
      <!-- In-game HUD -->
      <img src="" width="400" style="border-radius: 8px; border: 1px solid #e1e4e8; margin: 4px;" alt="Gameplay" />
    </td>
    <td>
      <!-- Snake workshop -->
      <img src="" width="400" style="border-radius: 8px; border: 1px solid #e1e4e8; margin: 4px;" alt="Snake workshop" />
    </td>
  </tr>
  <tr>
    <td>
      <!-- Game over -->
      <img src="" width="400" style="border-radius: 8px; border: 1px solid #e1e4e8; margin: 4px;" alt="Game over" />
    </td>
    <td></td>
  </tr>
</table>
