<?php
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>SNAKE — Retro Comic Arcade</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="css/base.css">
    <link rel="stylesheet" href="css/screens.css">
</head>
<body>
<div class="bg-bits" id="bg-bits" aria-hidden="true"></div>
<div class="crt-overlay" id="crt-overlay" aria-hidden="true"></div>
<div class="pixel-shutter" id="pixel-shutter" aria-hidden="true">
    <div class="shutter-grid" id="shutter-grid"></div>
    <p class="shutter-label" id="shutter-label">LOADING</p>
</div>

<div class="top-controls">
    <button type="button" class="icon-btn" id="btn-mute" title="Mute / Unmute" aria-label="Toggle sound">🔊</button>
    <button type="button" class="icon-btn" id="btn-crt" title="CRT filter" aria-label="Toggle CRT">📺</button>
    <button type="button" class="icon-btn" id="btn-settings" title="Settings" aria-label="Settings">⚙</button>
</div>

<div class="settings-panel" id="settings-panel">
    <div class="settings-row">
        <span>SOUND</span>
        <button type="button" class="settings-toggle on" id="set-sound">ON</button>
    </div>
    <div class="settings-row">
        <span>CRT FX</span>
        <button type="button" class="settings-toggle" id="set-crt">OFF</button>
    </div>
    <div class="settings-row">
        <span>NOISE BG</span>
        <button type="button" class="settings-toggle on" id="set-noise">ON</button>
    </div>
</div>

<div class="app" id="app">
    <!-- MAIN MENU -->
    <section class="screen active" id="screen-menu">
        <div class="panel menu-wrap">
            <div class="logo-stack">
                <canvas class="logo-snake" id="logo-snake" width="160" height="56" aria-hidden="true"></canvas>
                <h1 class="logo-title">SNAKE</h1>
            </div>
            <p class="logo-sub">CLASSIC GAME. RETRO STYLE.</p>
            <div class="menu-actions">
                <button class="comic-btn pink" id="btn-play"><span class="icon">▶</span> PLAY</button>
                <button class="comic-btn cyan" id="btn-levels"><span class="icon">★</span> LEVELS</button>
                <button class="comic-btn green" id="btn-customize"><span class="icon">◈</span> CUSTOMIZE</button>
            </div>
        </div>
    </section>

    <!-- LEVEL SELECT -->
    <section class="screen" id="screen-levels">
        <div class="panel levels-wrap">
            <div class="levels-header">
                <button class="comic-btn ghost" id="levels-back">← BACK</button>
                <h2 class="panel-title">LEVEL SELECT</h2>
                <button class="comic-btn pink" id="levels-start">START →</button>
            </div>
            <div class="level-grid" id="level-grid"></div>
            <div class="levels-footer">
                <div class="level-desc-box">
                    <p class="level-desc-title" id="level-desc-title">CLASSIC</p>
                    <p id="level-desc">Open field. Pure snake vibes.</p>
                </div>
                <div class="level-tags" id="level-tags">
                    <div class="level-tag speed" id="tag-speed">SPEED: NORMAL</div>
                    <div class="level-tag obs" id="tag-obs">OBSTACLES: NONE</div>
                    <div class="level-tag best" id="tag-best">BEST: 000000</div>
                    <div class="level-tag goal" id="tag-goal">GOAL: 10 FOOD</div>
                </div>
            </div>
        </div>
    </section>

    <!-- IN-GAME -->
    <section class="screen" id="screen-play">
        <div class="play-layout">
            <aside class="hud-col">
                <div class="hud-box score">
                    <p class="hud-label">SCORE</p>
                    <p class="hud-value lg" id="score">000000</p>
                </div>
                <div class="hud-box high">
                    <p class="hud-label">HIGH SCORE</p>
                    <p class="hud-value" id="best-score">000000</p>
                </div>
                <div class="hud-box lives">
                    <p class="hud-label">LIVES</p>
                    <div class="hearts" id="lives">♥ ♥ ♥</div>
                </div>
                <div class="hud-box speed">
                    <p class="hud-label">SPEED · <span id="speed-label">MEDIUM</span></p>
                    <div class="speed-bar" id="speed-bar">
                        <span></span><span></span><span></span><span></span><span></span>
                    </div>
                </div>
                <div class="hud-box goal">
                    <p class="hud-label">GOAL</p>
                    <p class="hud-value" id="goal-progress">0 / 10</p>
                </div>
            </aside>

            <div class="board-wrap">
                <canvas id="board" width="480" height="480"></canvas>
                <div class="board-overlay" id="board-overlay">
                    <div class="overlay-card" id="overlay-content"></div>
                </div>
            </div>

            <aside class="hud-col">
                <div class="hud-box next">
                    <p class="hud-label">NEXT FOOD</p>
                    <canvas class="next-food-preview" id="next-food" width="36" height="36"></canvas>
                    <p class="hud-value" id="next-food-label" style="font-size:7px;margin-top:6px;text-align:center">APPLE</p>
                </div>
                <div class="hud-box boost" id="effect-badge">
                    <p class="hud-label">POWER</p>
                    <p class="hud-value" id="effect-label" style="font-size:9px">READY</p>
                    <p class="hud-value" id="effect-timer" style="font-size:8px;margin-top:4px"></p>
                </div>
                <div class="hud-box mult">
                    <p class="hud-label">MULTIPLIER</p>
                    <p class="mult-badge" id="mult-badge">x1</p>
                </div>
                <div class="play-actions">
                    <button class="comic-btn yellow" id="pause-btn">PAUSE</button>
                    <button class="comic-btn ghost" id="menu-from-play">MENU</button>
                </div>
            </aside>
        </div>
    </section>

    <!-- GAME OVER -->
    <section class="screen" id="screen-over">
        <div class="panel over-wrap">
            <div class="over-burst"><span>GAME<br>OVER</span></div>
            <div class="over-stats" id="over-stats"></div>
            <div class="over-actions">
                <button class="comic-btn pink" id="retry-btn">RETRY</button>
                <button class="comic-btn green" id="next-level-btn">NEXT</button>
                <button class="comic-btn cyan" id="over-menu-btn">MENU</button>
            </div>
        </div>
    </section>

    <!-- WORKSHOP -->
    <section class="screen" id="screen-workshop">
        <div class="panel workshop-wrap">
            <div class="levels-header">
                <button class="comic-btn ghost" id="workshop-back">← BACK</button>
                <h2 class="panel-title">SNAKE WORKSHOP</h2>
                <span></span>
            </div>
            <div class="workshop-grid">
                <div class="skin-list" id="skin-list"></div>
                <div>
                    <div class="preview-box">
                        <canvas id="skin-preview" width="320" height="240"></canvas>
                    </div>
                    <div class="palette-row">
                        <p class="hud-label">COLOR</p>
                        <div class="swatches" id="color-swatches"></div>
                    </div>
                    <div class="pattern-row">
                        <p class="hud-label">PATTERN</p>
                        <div class="swatches" id="pattern-swatches"></div>
                    </div>
                    <div class="workshop-actions">
                        <button class="comic-btn pink" id="workshop-cancel">BACK</button>
                        <button class="comic-btn green" id="workshop-apply">APPLY</button>
                    </div>
                </div>
            </div>
        </div>
    </section>
</div>

<script src="js/obstacles.js" defer></script>
<script src="js/config.js" defer></script>
<script src="js/audio.js" defer></script>
<script src="js/game.js?v=4" defer></script>
</body>
</html>
