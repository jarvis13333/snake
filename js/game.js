/* Main game loop, UI screens, rendering */
(function () {
    const C = window.SnakeConfig;
    const {
        BOARD_SIZE, INPUT_BUFFER_MAX, SCORE_KEY, BEST_KEY, SKIN_KEY, STARS_KEY, SETTINGS_KEY, MAX_LIVES,
        COLORS, PATTERNS, FOOD_TYPES, levels, snakeStyles, enemyPalettes, INITIAL_SNAKE, START_KEYS
    } = C;

/* ---------- DOM ---------- */
    const screens = {
        menu: document.getElementById("screen-menu"),
        levels: document.getElementById("screen-levels"),
        play: document.getElementById("screen-play"),
        over: document.getElementById("screen-over"),
        workshop: document.getElementById("screen-workshop")
    };

    const board = document.getElementById("board");
    const ctx = board.getContext("2d");
    const overlay = document.getElementById("board-overlay");
    const overlayContent = document.getElementById("overlay-content");
    const scoreEl = document.getElementById("score");
    const bestEl = document.getElementById("best-score");
    const livesEl = document.getElementById("lives");
    const speedLabel = document.getElementById("speed-label");
    const speedBar = document.getElementById("speed-bar");
    const nextFoodCanvas = document.getElementById("next-food");
    const nextFoodCtx = nextFoodCanvas.getContext("2d");
    const nextFoodLabel = document.getElementById("next-food-label");
    const effectLabel = document.getElementById("effect-label");
    const effectTimer = document.getElementById("effect-timer");
    const multBadge = document.getElementById("mult-badge");
    const overStats = document.getElementById("over-stats");
    const levelGrid = document.getElementById("level-grid");
    const levelDesc = document.getElementById("level-desc");
    const levelDescTitle = document.getElementById("level-desc-title");
    const tagSpeed = document.getElementById("tag-speed");
    const tagObs = document.getElementById("tag-obs");
    const tagBest = document.getElementById("tag-best");
    const goalProgress = document.getElementById("goal-progress");
    const skinList = document.getElementById("skin-list");
    const skinPreview = document.getElementById("skin-preview");
    const skinPreviewCtx = skinPreview.getContext("2d");
    const colorSwatches = document.getElementById("color-swatches");
    const patternSwatches = document.getElementById("pattern-swatches");
    const btnMute = document.getElementById("btn-mute");
    const btnCrt = document.getElementById("btn-crt");
    const btnSettings = document.getElementById("btn-settings");
    const settingsPanel = document.getElementById("settings-panel");
    const setSound = document.getElementById("set-sound");
    const setCrt = document.getElementById("set-crt");
    const setNoise = document.getElementById("set-noise");

    const settings = loadSettings();

    // Hook mute into audio module
    if (window.SnakeAudio) {
        window.SnakeAudio.isMuted = () => !!settings.muted;
    }

    let bootReady = false;
    let shutterBusy = false;
    const shutterEl = document.getElementById("pixel-shutter");
    const shutterGrid = document.getElementById("shutter-grid");
    const shutterLabel = document.getElementById("shutter-label");

    function buildShutterGrid() {
        if (!shutterGrid || shutterGrid.childElementCount) return;
        const frag = document.createDocumentFragment();
        for (let i = 0; i < 16 * 12; i++) {
            const cell = document.createElement("span");
            cell.className = "shutter-cell";
            const row = Math.floor(i / 16);
            const col = i % 16;
            // Diagonal stagger for pixel-block wipe
            cell.style.animationDelay = `${(row + col) * 12}ms`;
            frag.appendChild(cell);
        }
        shutterGrid.appendChild(frag);
    }

    function runShutter(label, onMid) {
        return new Promise((resolve) => {
            if (!shutterEl) {
                onMid && onMid();
                resolve();
                return;
            }
            if (shutterBusy) {
                onMid && onMid();
                resolve();
                return;
            }
            shutterBusy = true;
            buildShutterGrid();
            shutterLabel.textContent = label || "LOADING";
            shutterEl.classList.add("active", "closing");
            shutterEl.classList.remove("opening");
            window.SnakeAudio?.sfx("shutter");

            const closeMs = 620;
            const openMs = 420;
            setTimeout(() => {
                onMid && onMid();
                shutterEl.classList.remove("closing");
                shutterEl.classList.add("opening");
                window.SnakeAudio?.sfx("shutter");
                setTimeout(() => {
                    shutterEl.classList.remove("active", "opening", "closing");
                    shutterBusy = false;
                    resolve();
                }, openMs);
            }, closeMs);
        });
    }

    /* ---------- State ---------- */
    let currentScreen = "menu";
    let currentLevel = levels[0];
    let selectedLevelId = levels[0].id;
    let currentStyle = loadSkin();
    let draftStyle = {...currentStyle};

    let cellSize = 0, canvasSize = 0;
    let snake = [], direction = {x:1,y:0}, inputBuffer = [];
    let food = null, nextFoodType = "apple", foodSpawnAt = 0;
    let obstacles = [], obstacleSet = new Set();
    let enemies = [], enemyStepCounter = 0;
    let particles = [];
    let score = 0, bestScore = loadBest(), foodsEaten = 0, foodsSinceSpecial = 0;
    let speed = 6, speedLevel = 1, lives = MAX_LIVES;
    let isRunning = false, lastTimestamp = 0, accumulator = 0, moveProgress = 0;
    let activeEffect = null, scoreMult = 1;
    let runStartedAt = 0, touchStart = null, eatAudioCtx = null;
    let previewAnimId = 0;

    const directionMap = {
        ArrowUp:{x:0,y:-1}, ArrowDown:{x:0,y:1}, ArrowLeft:{x:-1,y:0}, ArrowRight:{x:1,y:0},
        w:{x:0,y:-1}, s:{x:0,y:1}, a:{x:-1,y:0}, d:{x:1,y:0}
    };
    const dirs4 = [{x:0,y:-1},{x:0,y:1},{x:-1,y:0},{x:1,y:0}];

    /* ---------- Screens ---------- */
    function showScreen(name) {
        Object.values(screens).forEach(el => el.classList.remove("active"));
        screens[name].classList.add("active");
        currentScreen = name;

        if (name === "workshop") {
            draftStyle = {...currentStyle};
            renderWorkshop();
            startPreviewLoop();
        } else {
            stopPreviewLoop();
        }

        if (name === "play") {
            requestAnimationFrame(() => { resizeCanvas(); draw(); });
            window.SnakeAudio?.startBgm("play");
        } else if (name === "levels") {
            renderLevelGrid();
            window.SnakeAudio?.startBgm("levels");
        } else if (name === "menu" || name === "workshop") {
            window.SnakeAudio?.startBgm("menu");
        } else if (name === "over") {
            window.SnakeAudio?.setBgmMode("menu");
        }
    }

    function transitionTo(name, label) {
        return runShutter(label || "LOADING", () => showScreen(name));
    }

    /* ---------- Logo: clean chomp snake above title ---------- */
    function drawLogo() {
        const c = document.getElementById("logo-snake");
        if (!c) return;
        const g = c.getContext("2d");
        const W = 160, H = 56;
        g.clearRect(0, 0, W, H);

        const cs = 14;
        const oy = 14;
        // Thick horizontal snake facing right
        const body = [0, 1, 2, 3, 4, 5, 6, 7];
        body.forEach((x, i) => {
            const isHead = i === body.length - 1;
            g.fillStyle = isHead ? "#2ecf55" : (i % 2 ? "#5cff6a" : "#3de7ff");
            g.fillRect(8 + x * cs, oy, cs - 2, cs - 2);
            g.strokeStyle = "#111";
            g.lineWidth = 2;
            g.strokeRect(8 + x * cs, oy, cs - 2, cs - 2);
        });
        // Eyes on head
        const hx = 8 + 7 * cs;
        g.fillStyle = "#fff";
        g.fillRect(hx + 7, oy + 2, 3, 3);
        g.fillRect(hx + 7, oy + 7, 3, 3);
        g.fillStyle = "#111";
        g.fillRect(hx + 8, oy + 3, 2, 2);
        g.fillRect(hx + 8, oy + 8, 2, 2);
        // Apple
        const ax = 8 + 9 * cs;
        g.fillStyle = "#ff3b4a";
        g.fillRect(ax, oy, cs - 2, cs - 2);
        g.strokeStyle = "#111";
        g.lineWidth = 2;
        g.strokeRect(ax, oy, cs - 2, cs - 2);
        g.fillStyle = "#2aa84a";
        g.fillRect(ax + 4, oy - 4, 4, 5);
        g.fillStyle = "#111";
        g.fillRect(ax + 5, oy + 4, 2, 2);
    }

    function getLevelBest(levelId) {
        const scores = loadScores().filter(s => s.level === levelId);
        return scores.length ? scores[0].value : 0;
    }

    function isLevelUnlocked(levelId) {
        const idx = levels.findIndex(l => l.id === levelId);
        if (idx <= 0) return true;
        const prev = levels[idx - 1];
        return isLevelCleared(prev.id) || getLevelBest(prev.id) > 0 || (loadStars()[prev.id] || 0) >= 1;
    }

    function updateLevelDetail(level) {
        if (!level) return;
        levelDescTitle.textContent = level.name.toUpperCase();
        levelDesc.textContent = level.description;
        tagSpeed.textContent = `SPEED: ${level.speedTag || "NORMAL"}`;
        tagObs.textContent = `OBSTACLES: ${level.obstaclesTag || "NONE"}`;
        tagBest.textContent = `BEST: ${padScore(getLevelBest(level.id))}`;
        const goal = level.goalFood || 0;
        const goalEl = document.getElementById("tag-goal");
        if (goalEl) {
            goalEl.textContent = goal > 0 ? `GOAL: ${goal} FOOD` : "GOAL: ENDLESS";
        }
    }

    /* ---------- Level thumbs ---------- */
    function renderLevelGrid() {
        const starsMap = loadStars();
        if (!isLevelUnlocked(selectedLevelId)) {
            selectedLevelId = levels.find(l => isLevelUnlocked(l.id))?.id || levels[0].id;
        }
        currentLevel = levels.find(l => l.id === selectedLevelId) || levels[0];

        levelGrid.innerHTML = levels.map(level => {
            const stars = starsMap[level.id] || 0;
            const unlocked = isLevelUnlocked(level.id);
            const selected = level.id === selectedLevelId ? "selected" : "";
            const locked = unlocked ? "" : "locked";
            const best = getLevelBest(level.id);
            return `<button type="button" class="level-card ${selected} ${locked}" data-id="${level.id}" ${unlocked ? "" : "disabled"} aria-disabled="${!unlocked}">
                ${unlocked ? "" : `<span class="level-lock" aria-hidden="true">🔒</span>`}
                <canvas class="level-thumb" width="64" height="64" data-level="${level.id}"></canvas>
                <p class="level-best">${unlocked ? (best ? `BEST ${padScore(best)}` : "BEST ------") : "LOCKED"}</p>
                <p class="level-name">${escapeHtml(level.name)}</p>
                <div class="stars">${[1,2,3].map(i => `<span class="${i<=stars?"":"empty"}">★</span>`).join("")}</div>
            </button>`;
        }).join("");

        levelGrid.querySelectorAll(".level-card").forEach(card => {
            card.addEventListener("click", () => {
                if (card.classList.contains("locked")) return;
                selectedLevelId = card.dataset.id;
                currentLevel = levels.find(l => l.id === selectedLevelId) || levels[0];
                renderLevelGrid();
            });
        });

        levelGrid.querySelectorAll("canvas.level-thumb").forEach(cv => {
            drawLevelThumb(cv, levels.find(l => l.id === cv.dataset.level));
        });

        updateLevelDetail(currentLevel);
    }

    function drawLevelThumb(cv, level) {
        if (!level) return;
        const g = cv.getContext("2d");
        const n = 12, cs = 64 / n;
        g.fillStyle = "#1a1f2e";
        g.fillRect(0,0,64,64);
        const obs = (level.obstacleBuilder(n) || []).filter(c => c.x < n && c.y < n);
        g.fillStyle = level.obstacleColor || "#3de7ff";
        obs.forEach(c => g.fillRect(c.x*cs, c.y*cs, cs-0.5, cs-0.5));
        g.fillStyle = "#5cff6a";
        [[3,6],[4,6],[5,6]].forEach(([x,y]) => g.fillRect(x*cs,y*cs,cs-0.5,cs-0.5));
        g.fillStyle = "#ff4d4d";
        g.fillRect(8*cs, 6*cs, cs-0.5, cs-0.5);
        if (level.id === "retroboss") {
            g.fillStyle = "#ffe135";
            g.fillRect(5*cs, 2*cs, 3*cs, 2*cs);
            g.fillStyle = "#111";
            g.fillRect(5.5*cs, 2.4*cs, cs*0.5, cs*0.5);
            g.fillRect(7*cs, 2.4*cs, cs*0.5, cs*0.5);
        }
    }

    /* ---------- Workshop ---------- */
    function renderWorkshop() {
        skinList.innerHTML = snakeStyles.map(s => {
            const selected = draftStyle.id === s.id ? "selected" : "";
            return `<button type="button" class="skin-item ${selected}" data-id="${s.id}">
                <canvas class="skin-swatch" width="48" height="20" data-skin="${s.id}"></canvas>
                <span>${escapeHtml(s.name)}</span>
            </button>`;
        }).join("");

        skinList.querySelectorAll(".skin-item").forEach(item => {
            item.addEventListener("click", () => {
                const base = snakeStyles.find(s => s.id === item.dataset.id);
                draftStyle = {
                    id: base.id,
                    name: base.name,
                    particleColor: base.particleColor,
                    color: draftStyle.color || base.base,
                    pattern: draftStyle.pattern || "solid",
                    base: base.base,
                    alt: base.alt,
                    rainbow: !!base.rainbow
                };
                renderWorkshop();
            });
        });

        skinList.querySelectorAll("canvas.skin-swatch").forEach(cv => {
            const s = snakeStyles.find(x => x.id === cv.dataset.skin);
            const g = cv.getContext("2d");
            for (let i = 0; i < 6; i++) {
                g.fillStyle = s.rainbow
                    ? `hsl(${i*50},80%,60%)`
                    : (i % 2 ? s.base : s.alt);
                g.fillRect(i*8, 2, 7, 16);
                g.strokeStyle = "#111";
                g.strokeRect(i*8, 2, 7, 16);
            }
        });

        colorSwatches.innerHTML = COLORS.map(c =>
            `<button type="button" class="swatch ${draftStyle.color===c?"selected":""}" data-c="${c}" style="background:${c}"></button>`
        ).join("");
        colorSwatches.querySelectorAll(".swatch").forEach(el => {
            el.addEventListener("click", () => {
                draftStyle.color = el.dataset.c;
                renderWorkshop();
            });
        });

        patternSwatches.innerHTML = PATTERNS.map(p =>
            `<canvas class="pattern-tile ${draftStyle.pattern===p?"selected":""}" width="32" height="32" data-p="${p}"></canvas>`
        ).join("");
        patternSwatches.querySelectorAll(".pattern-tile").forEach(cv => {
            drawPatternTile(cv, cv.dataset.p, draftStyle.color || draftStyle.base || "#5cff6a");
            cv.addEventListener("click", () => {
                draftStyle.pattern = cv.dataset.p;
                renderWorkshop();
            });
        });
    }

    function drawPatternTile(cv, pattern, color) {
        const g = cv.getContext("2d");
        g.fillStyle = "#1a1f2e";
        g.fillRect(0,0,32,32);
        const alt = "#111";
        for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
            let use = color;
            if (pattern === "stripe" && x % 2) use = alt;
            if (pattern === "check" && (x+y) % 2) use = alt;
            if (pattern === "dots" && (x+y) % 2 === 0) use = alt;
            if (pattern === "gradient") use = `hsl(${(x+y)*30},80%,55%)`;
            g.fillStyle = use;
            g.fillRect(x*8, y*8, 7, 7);
        }
    }

    function startPreviewLoop() {
        stopPreviewLoop();
        const tick = (t) => {
            drawSkinPreview(t);
            previewAnimId = requestAnimationFrame(tick);
        };
        previewAnimId = requestAnimationFrame(tick);
    }

    function stopPreviewLoop() {
        if (previewAnimId) cancelAnimationFrame(previewAnimId);
        previewAnimId = 0;
    }

    function drawSkinPreview(t) {
        const g = skinPreviewCtx;
        const w = skinPreview.width, h = skinPreview.height;
        g.fillStyle = "#1a1f2e";
        g.fillRect(0,0,w,h);
        g.strokeStyle = "rgba(255,255,255,0.08)";
        for (let i = 0; i < 16; i++) {
            g.beginPath();
            g.moveTo(i*20,0); g.lineTo(i*20,h);
            g.moveTo(0,i*20); g.lineTo(w,i*20);
            g.stroke();
        }
        const len = 8;
        const cx = w/2, cy = h/2;
        const phase = (t/400) % (Math.PI*2);
        for (let i = len-1; i >= 0; i--) {
            const a = phase - i * 0.35;
            const x = cx + Math.cos(a) * 70 - 10;
            const y = cy + Math.sin(a) * 40 - 10;
            paintSegment(g, x, y, 18, i, len, draftStyle);
        }
        g.fillStyle = "#ff4d4d";
        g.fillRect(cx + 90, cy - 8, 16, 16);
        g.strokeStyle = "#111";
        g.lineWidth = 2;
        g.strokeRect(cx + 90, cy - 8, 16, 16);
    }

    function paintSegment(g, x, y, size, index, total, style) {
        const color = segmentColor(style, index, total);
        g.fillStyle = color;
        g.fillRect(x, y, size-1, size-1);
        g.strokeStyle = "#111";
        g.lineWidth = 2;
        g.strokeRect(x, y, size-1, size-1);
        if (index === 0) {
            g.fillStyle = "#fff";
            g.fillRect(x + size*0.55, y + size*0.2, 3, 3);
            g.fillRect(x + size*0.55, y + size*0.55, 3, 3);
        }
    }

    function segmentColor(style, index, total) {
        const c = style.color || style.base || "#5cff6a";
        const alt = style.alt || "#111";
        if (style.rainbow) return `hsl(${(index / Math.max(1,total-1)) * 280}, 85%, 60%)`;
        if (style.pattern === "stripe") return index % 2 ? c : alt;
        if (style.pattern === "check") return index % 2 ? c : alt;
        if (style.pattern === "gradient") return `hsl(${140 + index * 12}, 80%, 55%)`;
        if (style.pattern === "dots") return index % 3 === 0 ? alt : c;
        return index === 0 ? c : shade(c, index * 3);
    }

    function shade(hex, amt) {
        const n = parseInt(hex.replace("#",""), 16);
        let r = (n >> 16) - amt, g = ((n >> 8) & 0xff) - amt, b = (n & 0xff) - amt;
        r = Math.max(0, Math.min(255, r));
        g = Math.max(0, Math.min(255, g));
        b = Math.max(0, Math.min(255, b));
        return `rgb(${r},${g},${b})`;
    }

    /* ---------- Game core ---------- */
    function applyLevel(level) {
        currentLevel = level;
        speed = level.baseSpeed;
        speedLevel = 1;
    }

    function initGame(keepScore = false) {
        applyLevel(levels.find(l => l.id === selectedLevelId) || levels[0]);
        snake = INITIAL_SNAKE.map(c => ({...c}));
        direction = {x:1,y:0};
        inputBuffer = [];
        if (!keepScore) {
            score = 0;
            foodsEaten = 0;
            foodsSinceSpecial = 0;
            lives = MAX_LIVES;
            runStartedAt = performance.now();
            scoreMult = 1;
        }
        particles = [];
        enemies = [];
        enemyStepCounter = 0;
        activeEffect = null;
        food = null;
        nextFoodType = pickFoodType(true);
        obstacles = buildObstacles(currentLevel);
        obstacleSet = new Set(obstacles.map(c => `${c.x},${c.y}`));
        spawnEnemies();
        placeFood(true);
        updateHUD();
        hideOverlay();
        draw();
    }

    function startRun() {
        if (!isLevelUnlocked(selectedLevelId)) {
            selectedLevelId = levels.find(l => isLevelUnlocked(l.id))?.id || "classic";
        }
        window.SnakeAudio?.unlock();
        window.SnakeAudio?.sfx("start");
        runShutter("GET READY!", () => {
            initGame(false);
            showScreen("play");
            isRunning = true;
            lastTimestamp = performance.now();
            accumulator = 0;
            requestAnimationFrame(loop);
        });
    }

    function pauseGame() {
        if (!isRunning || currentScreen !== "play") return;
        isRunning = false;
        showOverlay(`<h3>PAUSED</h3><p>SPACE or PAUSE to resume</p><button class="comic-btn pink" id="ov-resume">RESUME</button>`);
        document.getElementById("ov-resume")?.addEventListener("click", resumeGame);
    }

    function resumeGame() {
        if (isRunning) return;
        if (currentScreen !== "play") showScreen("play");
        isRunning = true;
        hideOverlay();
        lastTimestamp = performance.now();
        requestAnimationFrame(loop);
    }

    function goMenu() {
        isRunning = false;
        hideOverlay();
        window.SnakeAudio?.sfx("cancel");
        transitionTo("menu", "MENU");
    }

    function getEffectiveSpeed() {
        let s = speed;
        if (activeEffect?.speedFactor) s *= activeEffect.speedFactor;
        return Math.max(2.5, s);
    }

    function loop(ts) {
        if (!isRunning) return;
        const delta = Math.min(64, ts - lastTimestamp);
        lastTimestamp = ts;
        tickEffect(ts);
        accumulator += delta;
        const step = 1000 / getEffectiveSpeed();
        while (accumulator >= step) {
            update();
            accumulator -= step;
            moveProgress = 0;
            if (!isRunning) break;
        }
        moveProgress = Math.min(1, accumulator / step);
        draw();
        if (isRunning) requestAnimationFrame(loop);
    }

    function tickEffect(now) {
        if (!activeEffect) return;
        if (now >= activeEffect.endsAt) {
            activeEffect = null;
            scoreMult = 1;
            updateHUD();
        } else {
            updateHUD();
        }
    }

    function queueDirection(dir) {
        if (!dir) return;
        const ref = inputBuffer.length ? inputBuffer[inputBuffer.length-1] : direction;
        if (isOpposite(dir, ref) || isSame(dir, ref)) return;
        if (inputBuffer.length >= INPUT_BUFFER_MAX) return;
        inputBuffer.push({x:dir.x, y:dir.y});
    }

    function consumeBuffer() {
        while (inputBuffer.length) {
            const n = inputBuffer.shift();
            if (isOpposite(n, direction) || isSame(n, direction)) continue;
            direction = n;
            return;
        }
    }

    function update() {
        consumeBuffer();
        const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};

        if (isCollision(head) || isEnemyAt(head.x, head.y)) {
            loseLife(head);
            return;
        }

        snake.unshift(head);

        if (food && head.x === food.x && head.y === food.y) {
            const type = FOOD_TYPES[food.type] || FOOD_TYPES.apple;
            const gained = Math.round(currentLevel.foodValue * type.scoreMult * scoreMult);
            score += gained;
            foodsEaten++;
            handleSpeedIncrease();
            applyFoodEffect(type);
            spawnBurst(head, currentStyle.particleColor || "90,255,120", type.id === "cherry" ? 30 : 18);
            playEatSound(type.id);
            updateHUD();
            const goal = currentLevel.goalFood || 0;
            if (goal > 0 && foodsEaten >= goal) {
                levelCleared();
                return;
            }
            placeFood();
        } else {
            snake.pop();
        }

        if (enemies.length && stepEnemies()) return;
    }

    function applyFoodEffect(type) {
        if (type.id === "cherry") {
            scoreMult = 2;
            activeEffect = { id: "mult", label: "x2 MULT", endsAt: performance.now() + 6000 };
        } else if (type.id === "slow") {
            activeEffect = {
                id: "slow", label: "SLOWED", endsAt: performance.now() + (type.durationMs || 5000),
                speedFactor: type.speedFactor || 0.55
            };
            scoreMult = 1;
        }
    }

    function loseLife(at) {
        spawnBurst(at || snake[0], "255,60,100", 36);
        lives -= 1;
        updateHUD();
        if (lives <= 0) {
            gameOver();
            return;
        }
        // brief invuln respawn
        snake = INITIAL_SNAKE.map(c => ({...c}));
        direction = {x:1,y:0};
        inputBuffer = [];
        isRunning = false;
        showOverlay(`<h3>OUCH!</h3><p>${lives} ${lives===1?"LIFE":"LIVES"} LEFT</p><button class="comic-btn pink" id="ov-continue">CONTINUE</button>`);
        document.getElementById("ov-continue")?.addEventListener("click", () => {
            hideOverlay();
            isRunning = true;
            lastTimestamp = performance.now();
            requestAnimationFrame(loop);
        });
    }

    function gameOver() {
        isRunning = false;
        if (snake[0]) spawnBurst(snake[0], "255,60,100", 36);
        saveBest(Math.max(bestScore, score));
        bestScore = loadBest();
        saveScore(score, currentLevel.id);
        updateStars(currentLevel.id, score);
        const elapsed = formatTime(performance.now() - runStartedAt);
        const burst = document.querySelector(".over-burst span");
        if (burst) burst.innerHTML = "GAME<br>OVER";
        overStats.innerHTML =
            `SCORE …… ${padScore(score)}<br>` +
            `HIGH …… ${padScore(bestScore)}<br>` +
            `LEVEL …… ${escapeHtml(currentLevel.name)}<br>` +
            `FOOD …… ${foodsEaten}${currentLevel.goalFood ? " / " + currentLevel.goalFood : ""}<br>` +
            `TIME …… ${elapsed}`;
        showScreen("over");
    }

    function levelCleared() {
        isRunning = false;
        if (snake[0]) spawnBurst(snake[0], "255,220,80", 40);
        const bonus = Math.round(speedLevel * 15 + (currentLevel.goalFood || 0) * 2);
        score += bonus;
        saveBest(Math.max(bestScore, score));
        bestScore = loadBest();
        saveScore(score, currentLevel.id);
        updateStars(currentLevel.id, score);
        markLevelCleared(currentLevel.id);
        const elapsed = formatTime(performance.now() - runStartedAt);
        const burst = document.querySelector(".over-burst span");
        if (burst) burst.innerHTML = "LEVEL<br>CLEAR!";
        overStats.innerHTML =
            `CLEARED …… ${escapeHtml(currentLevel.name)}<br>` +
            `SCORE …… ${padScore(score)} (+${bonus})<br>` +
            `FOOD …… ${foodsEaten} / ${currentLevel.goalFood}<br>` +
            `TIME …… ${elapsed}<br>` +
            `NEXT …… unlocked!`;
        updateHUD();
        showScreen("over");
    }

    function isCollision(p) {
        if (p.x < 0 || p.x >= BOARD_SIZE || p.y < 0 || p.y >= BOARD_SIZE) return true;
        if (obstacleSet.has(`${p.x},${p.y}`)) return true;
        return snake.some((s, i) => i !== 0 && s.x === p.x && s.y === p.y);
    }

    function buildObstacles(level) {
        const unique = new Map();
        (level.obstacleBuilder(BOARD_SIZE) || []).forEach(c => {
            const k = `${c.x},${c.y}`;
            if (!unique.has(k) && !START_KEYS.has(k)) unique.set(k, c);
        });
        return [...unique.values()];
    }

    function pickFoodType(forceNormal) {
        if (forceNormal) return "apple";
        foodsSinceSpecial++;
        const force = foodsSinceSpecial >= 8;
        const entries = Object.values(FOOD_TYPES).filter(t => force ? t.id !== "apple" : true);
        let roll = Math.random() * entries.reduce((s,t) => s + t.weight, 0);
        for (const t of entries) {
            roll -= t.weight;
            if (roll <= 0) {
                if (t.id !== "apple") foodsSinceSpecial = 0;
                return t.id;
            }
        }
        return "apple";
    }

    function placeFood(force) {
        const candidates = [];
        for (let y = 0; y < BOARD_SIZE; y++)
            for (let x = 0; x < BOARD_SIZE; x++)
                if (!isOccupied(x,y) && !obstacleSet.has(`${x},${y}`) && !isEnemyAt(x,y))
                    candidates.push({x,y});
        if (!candidates.length) { food = null; return; }

        let pos = null;
        if (force) {
            const c = {x: Math.floor(BOARD_SIZE/2), y: Math.floor(BOARD_SIZE/2)};
            if (!isOccupied(c.x,c.y) && !obstacleSet.has(`${c.x},${c.y}`)) pos = c;
        }
        if (!pos) {
            const head = snake[0];
            candidates.sort((a,b) => manhattan(a,head) - manhattan(b,head));
            const pool = candidates.slice(0, Math.max(10, Math.ceil(candidates.length*0.35)));
            pos = pool[Math.floor(Math.random()*pool.length)];
        }

        const type = force ? "apple" : nextFoodType;
        nextFoodType = pickFoodType(false);
        food = { x: pos.x, y: pos.y, type };
        foodSpawnAt = performance.now();
        drawNextFood();
    }

    function isOccupied(x,y) { return snake.some(s => s.x===x && s.y===y); }
    function manhattan(a,b) { return Math.abs(a.x-b.x)+Math.abs(a.y-b.y); }
    function isEnemyAt(x,y) { return enemies.some(e => e.x===x && e.y===y); }
    function isSame(a,b) { return a&&b&&a.x===b.x&&a.y===b.y; }
    function isOpposite(a,b) { return a&&b&&a.x===-b.x&&a.y===-b.y; }

    function spawnEnemies() {
        enemies = [];
        const count = currentLevel.enemyCount || 0;
        let tries = 0;
        while (enemies.length < count && tries++ < 400) {
            const c = { x: Math.floor(Math.random()*BOARD_SIZE), y: Math.floor(Math.random()*BOARD_SIZE) };
            if (isOccupied(c.x,c.y) || obstacleSet.has(`${c.x},${c.y}`) || isEnemyAt(c.x,c.y)) continue;
            if (manhattan(c, snake[0]) < 5) continue;
            enemies.push({
                ...c,
                dir: dirs4[Math.floor(Math.random()*4)],
                palette: enemyPalettes[enemies.length % enemyPalettes.length]
            });
        }
    }

    function stepEnemies() {
        enemyStepCounter++;
        if (enemyStepCounter < Math.max(1, currentLevel.enemyStepInterval||1)) return false;
        enemyStepCounter = 0;
        const occ = new Set(enemies.map(e => `${e.x},${e.y}`));
        for (const enemy of enemies) {
            occ.delete(`${enemy.x},${enemy.y}`);
            const order = [enemy.dir, ...dirs4.sort(() => Math.random()-0.5)];
            for (const d of order) {
                const nx = enemy.x + d.x, ny = enemy.y + d.y;
                if (nx<0||nx>=BOARD_SIZE||ny<0||ny>=BOARD_SIZE) continue;
                if (obstacleSet.has(`${nx},${ny}`) || occ.has(`${nx},${ny}`)) continue;
                enemy.x = nx; enemy.y = ny; enemy.dir = d;
                if (snake.some(s => s.x===nx && s.y===ny)) {
                    loseLife({x:nx,y:ny});
                    return true;
                }
                if (food && food.x===nx && food.y===ny) placeFood();
                break;
            }
            occ.add(`${enemy.x},${enemy.y}`);
        }
        return false;
    }

    function handleSpeedIncrease() {
        const lv = currentLevel;
        speed = parseFloat(Math.min(lv.maxSpeed, lv.baseSpeed + foodsEaten * lv.speedBoostPerFood).toFixed(2));
        speedLevel = Math.max(1, Math.floor((speed - lv.baseSpeed) / Math.max(lv.speedBoostPerFood, 0.0001)) + 1);
    }

    /* ---------- Draw ---------- */
    function draw() {
        ctx.clearRect(0, 0, canvasSize, canvasSize);
        drawBackground();
        drawObstacles();
        drawFood();
        drawEnemies();
        drawSnake();
        updateParticles();
    }

    function drawBackground() {
        ctx.fillStyle = "#1a1f2e";
        ctx.fillRect(0,0,canvasSize,canvasSize);
        ctx.strokeStyle = "rgba(255,255,255,0.07)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= BOARD_SIZE; i++) {
            const p = i * cellSize + 0.5;
            ctx.moveTo(p,0); ctx.lineTo(p,canvasSize);
            ctx.moveTo(0,p); ctx.lineTo(canvasSize,p);
        }
        ctx.stroke();
    }

    function drawObstacles() {
        if (!obstacles.length) return;
        ctx.fillStyle = currentLevel.obstacleColor || "#3de7ff";
        obstacles.forEach(c => {
            const x = c.x*cellSize, y = c.y*cellSize;
            ctx.fillRect(x+1, y+1, cellSize-2, cellSize-2);
            ctx.strokeStyle = "#111";
            ctx.lineWidth = 2;
            ctx.strokeRect(x+1, y+1, cellSize-2, cellSize-2);
        });
    }

    function drawSnake() {
        const total = snake.length;
        const pulse = 0.5 + 0.5 * Math.sin(performance.now()/280);
        snake.forEach((seg, i) => {
            const x = seg.x * cellSize, y = seg.y * cellSize;
            const pad = i === 0 ? 1 - pulse*0.5 : 2;
            ctx.fillStyle = segmentColor(currentStyle, i, total);
            ctx.fillRect(x+pad, y+pad, cellSize-pad*2, cellSize-pad*2);
            ctx.strokeStyle = "#111";
            ctx.lineWidth = 2;
            ctx.strokeRect(x+pad, y+pad, cellSize-pad*2, cellSize-pad*2);
            if (i === 0) {
                ctx.fillStyle = "#fff";
                const ex = direction.x !== 0 ? (direction.x > 0 ? 0.62 : 0.22) : 0.42;
                const ey = direction.y !== 0 ? (direction.y > 0 ? 0.62 : 0.22) : 0.35;
                ctx.fillRect(x + cellSize*ex, y + cellSize*ey, 3, 3);
                ctx.fillRect(x + cellSize*ex, y + cellSize*(ey+0.28), 3, 3);
            }
        });
    }

    function drawFood() {
        if (!food) return;
        const type = FOOD_TYPES[food.type] || FOOD_TYPES.apple;
        const age = Math.min(1, (performance.now() - foodSpawnAt) / 250);
        const scale = 0.55 + age * 0.45;
        const pulse = Math.sin(performance.now()/150) * 0.04;
        const r = cellSize * (0.36 + pulse) * scale;
        const cx = food.x*cellSize + cellSize/2;
        const cy = food.y*cellSize + cellSize/2;
        const grd = ctx.createRadialGradient(cx,cy,r*0.2,cx,cy,r);
        grd.addColorStop(0, type.colors[0]);
        grd.addColorStop(0.55, type.colors[1]);
        grd.addColorStop(1, type.colors[2]);
        ctx.fillStyle = grd;
        ctx.shadowColor = type.glow;
        ctx.shadowBlur = 14;
        ctx.fillRect(cx-r, cy-r, r*2, r*2);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 2;
        ctx.strokeRect(cx-r, cy-r, r*2, r*2);
    }

    function drawEnemies() {
        enemies.forEach(e => {
            const x = e.x*cellSize, y = e.y*cellSize;
            const pulse = 1 + Math.sin(performance.now()/180 + e.x)*0.08;
            const s = (cellSize-4) * pulse;
            const ox = x + (cellSize-s)/2, oy = y + (cellSize-s)/2;
            ctx.fillStyle = e.palette.core;
            ctx.shadowColor = e.palette.aura;
            ctx.shadowBlur = 12;
            ctx.fillRect(ox, oy, s, s);
            ctx.shadowBlur = 0;
            ctx.strokeStyle = "#111";
            ctx.lineWidth = 2;
            ctx.strokeRect(ox, oy, s, s);
            ctx.fillStyle = "#111";
            ctx.fillRect(ox+s*0.2, oy+s*0.25, 3, 3);
            ctx.fillRect(ox+s*0.6, oy+s*0.25, 3, 3);
        });
    }

    function spawnBurst(origin, color, count) {
        for (let i = 0; i < count; i++) {
            particles.push({
                x: origin.x+0.5, y: origin.y+0.5,
                angle: Math.random()*Math.PI*2,
                velocity: 0.03+Math.random()*0.18,
                life: 360+Math.random()*200,
                size: 2+Math.random()*3,
                color: color || "90,255,120"
            });
        }
        if (particles.length > 200) particles = particles.slice(-200);
    }

    function updateParticles() {
        const d = 16;
        particles = particles.filter(p => p.life > 0).map(p => {
            const nx = p.x + Math.cos(p.angle)*p.velocity*d;
            const ny = p.y + Math.sin(p.angle)*p.velocity*d;
            const life = p.life - d;
            ctx.fillStyle = `rgba(${p.color},${Math.max(0, life/500)})`;
            ctx.fillRect(nx*cellSize, ny*cellSize, p.size, p.size);
            return {...p, x:nx, y:ny, life, velocity: p.velocity*0.97};
        });
    }

    function drawNextFood() {
        const type = FOOD_TYPES[nextFoodType] || FOOD_TYPES.apple;
        nextFoodLabel.textContent = type.label;
        nextFoodCtx.clearRect(0,0,36,36);
        nextFoodCtx.fillStyle = "#1a1f2e";
        nextFoodCtx.fillRect(0,0,36,36);
        nextFoodCtx.fillStyle = type.colors[1];
        nextFoodCtx.fillRect(8,8,20,20);
        nextFoodCtx.strokeStyle = "#111";
        nextFoodCtx.lineWidth = 2;
        nextFoodCtx.strokeRect(8,8,20,20);
    }

    /* ---------- HUD ---------- */
    function padScore(n) {
        return String(Math.max(0, Math.floor(n))).padStart(6, "0");
    }

    function updateHUD() {
        scoreEl.textContent = padScore(score);
        bestEl.textContent = padScore(Math.max(bestScore, score));
        livesEl.textContent = Array.from({length: MAX_LIVES}, (_, i) => i < lives ? "♥" : "♡").join(" ");
        const ratio = (speed - currentLevel.baseSpeed) / Math.max(0.01, currentLevel.maxSpeed - currentLevel.baseSpeed);
        const bars = Math.max(1, Math.min(5, Math.round(ratio * 5) || 1));
        const labels = ["SLOW","STEADY","MEDIUM","FAST","MAX!!"];
        speedLabel.textContent = labels[bars-1];
        [...speedBar.children].forEach((el, i) => el.classList.toggle("on", i < bars));
        multBadge.textContent = `x${scoreMult}`;
        const goal = currentLevel.goalFood || 0;
        if (goalProgress) {
            goalProgress.textContent = goal > 0 ? `${foodsEaten} / ${goal}` : `${foodsEaten} ∞`;
        }
        if (activeEffect) {
            effectLabel.textContent = activeEffect.label;
            const left = Math.max(0, activeEffect.endsAt - performance.now());
            effectTimer.textContent = `${(left/1000).toFixed(1)}s`;
        } else {
            effectLabel.textContent = "READY";
            effectTimer.textContent = "";
        }
        drawNextFood();
    }

    function showOverlay(html) {
        overlayContent.innerHTML = html;
        overlay.classList.add("show");
    }

    function hideOverlay() {
        overlay.classList.remove("show");
        overlayContent.innerHTML = "";
    }

    function resizeCanvas() {
        const wrap = board.parentElement;
        const rect = wrap.getBoundingClientRect();
        let size = Math.floor(Math.min(rect.width, rect.height));
        if (size < 40) size = Math.floor(Math.min(window.innerWidth * 0.6, window.innerHeight - 80));
        const ratio = window.devicePixelRatio || 1;
        board.width = size * ratio;
        board.height = size * ratio;
        board.style.width = "100%";
        board.style.height = "100%";
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        canvasSize = size;
        cellSize = size / BOARD_SIZE;
        draw();
    }

    /* ---------- Persistence ---------- */
    function loadBest() {
        return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    }
    function saveBest(v) {
        localStorage.setItem(BEST_KEY, String(v));
        bestScore = v;
    }
    function saveScore(value, levelId) {
        const store = loadScores();
        store.push({ value, level: levelId, timestamp: Date.now() });
        store.sort((a,b) => b.value - a.value);
        localStorage.setItem(SCORE_KEY, JSON.stringify(store.slice(0, 80)));
    }
    function loadScores() {
        try {
            const p = JSON.parse(localStorage.getItem(SCORE_KEY) || "[]");
            return Array.isArray(p) ? p : [];
        } catch { return []; }
    }
    function loadStars() {
        try { return JSON.parse(localStorage.getItem(STARS_KEY) || "{}"); }
        catch { return {}; }
    }
    function updateStars(levelId, sc) {
        const map = loadStars();
        const thresholds = [50, 150, 300];
        let stars = 0;
        thresholds.forEach(t => { if (sc >= t) stars++; });
        map[levelId] = Math.max(map[levelId] || 0, stars);
        localStorage.setItem(STARS_KEY, JSON.stringify(map));
    }
    function clearedKey() { return STARS_KEY + "-cleared"; }
    function loadCleared() {
        try { return JSON.parse(localStorage.getItem(clearedKey()) || "{}"); }
        catch { return {}; }
    }
    function isLevelCleared(levelId) {
        return !!loadCleared()[levelId];
    }
    function markLevelCleared(levelId) {
        const map = loadCleared();
        map[levelId] = true;
        localStorage.setItem(clearedKey(), JSON.stringify(map));
    }
    function loadSkin() {
        try {
            const raw = JSON.parse(localStorage.getItem(SKIN_KEY) || "null");
            if (raw?.id) return raw;
        } catch {}
        const s = snakeStyles[0];
        return { id: s.id, name: s.name, particleColor: s.particleColor, color: s.base, pattern: "solid", base: s.base, alt: s.alt, rainbow: !!s.rainbow };
    }
    function saveSkin(style) {
        localStorage.setItem(SKIN_KEY, JSON.stringify(style));
        currentStyle = style;
    }

    function formatTime(ms) {
        const s = Math.floor(ms/1000);
        const h = Math.floor(s/3600);
        const m = Math.floor((s%3600)/60);
        const sec = s % 60;
        return [h,m,sec].map(n => String(n).padStart(2,"0")).join(":");
    }

    function escapeHtml(v) {
        return String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
    }

    function playEatSound(typeId) {
        if (settings.muted) return;
        if (!eatAudioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            eatAudioCtx = new AC();
        }
        const now = eatAudioCtx.currentTime;
        const osc = eatAudioCtx.createOscillator();
        const gain = eatAudioCtx.createGain();
        osc.type = typeId === "cherry" ? "square" : typeId === "slow" ? "sine" : "triangle";
        osc.frequency.value = (typeId === "cherry" ? 320 : typeId === "slow" ? 140 : 200) + Math.random()*100;
        gain.gain.value = 0.001;
        gain.gain.exponentialRampToValueAtTime(0.16, now+0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now+0.22);
        osc.connect(gain).connect(eatAudioCtx.destination);
        osc.start(now); osc.stop(now+0.23);
    }

    function loadSettings() {
        try {
            const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
            return {
                muted: !!raw.muted,
                crt: !!raw.crt,
                noise: raw.noise !== false
            };
        } catch {
            return { muted: false, crt: false, noise: true };
        }
    }

    function saveSettings() {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }

    function applySettings() {
        document.body.classList.toggle("crt-on", settings.crt);
        document.body.classList.toggle("noise-off", !settings.noise);
        btnMute.textContent = settings.muted ? "🔇" : "🔊";
        btnMute.classList.toggle("muted", settings.muted);
        btnCrt.classList.toggle("active", settings.crt);
        setSound.classList.toggle("on", !settings.muted);
        setSound.textContent = settings.muted ? "OFF" : "ON";
        setCrt.classList.toggle("on", settings.crt);
        setCrt.textContent = settings.crt ? "ON" : "OFF";
        setNoise.classList.toggle("on", settings.noise);
        setNoise.textContent = settings.noise ? "ON" : "OFF";
        window.SnakeAudio?.setMuted(!!settings.muted);
        if (!settings.muted && bootReady) {
            const mode = currentScreen === "play" ? "play" : currentScreen === "levels" ? "levels" : "menu";
            window.SnakeAudio?.startBgm(mode);
        }
    }

    function spawnBgBits() {
        const host = document.getElementById("bg-bits");
        if (!host || host.childElementCount) return;
        const colors = ["#ff4d9d", "#3de7ff", "#5cff6a", "#ffe135", "#b46bff", "#ff9a3c"];
        for (let i = 0; i < 14; i++) {
            const bit = document.createElement("span");
            bit.className = "bg-bit";
            bit.style.left = `${Math.random() * 100}%`;
            bit.style.background = colors[i % colors.length];
            bit.style.animationDuration = `${10 + Math.random() * 16}s`;
            bit.style.animationDelay = `${-Math.random() * 18}s`;
            bit.style.width = bit.style.height = `${6 + (i % 3) * 2}px`;
            host.appendChild(bit);
        }
    }

/* ---------- Input ---------- */
    function onKey(e) {
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (key === " " || e.code === "Space") {
            if (currentScreen === "play") {
                isRunning ? pauseGame() : resumeGame();
                e.preventDefault();
            }
            return;
        }
        if (currentScreen !== "play") return;
        const mapped = directionMap[key] || directionMap[key.toLowerCase?.()];
        if (!mapped) return;
        e.preventDefault();
        queueDirection(mapped);
    }

    board.addEventListener("touchstart", e => {
        if (e.touches.length !== 1) return;
        touchStart = {x:e.touches[0].clientX, y:e.touches[0].clientY};
    }, {passive:true});
    board.addEventListener("touchmove", e => {
        if (!touchStart || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - touchStart.x;
        const dy = e.touches[0].clientY - touchStart.y;
        if (Math.abs(dx)<18 && Math.abs(dy)<18) return;
        if (Math.abs(dx) > Math.abs(dy)) queueDirection(dx>0?directionMap.ArrowRight:directionMap.ArrowLeft);
        else queueDirection(dy>0?directionMap.ArrowDown:directionMap.ArrowUp);
        touchStart = {x:e.touches[0].clientX, y:e.touches[0].clientY};
    }, {passive:true});
    board.addEventListener("touchend", () => { touchStart = null; });

    /* ---------- Wire UI ---------- */
    document.getElementById("btn-play").addEventListener("click", () => {
        window.SnakeAudio?.unlock();
        startRun();
    });
    document.getElementById("btn-levels").addEventListener("click", () => {
        window.SnakeAudio?.unlock();
        window.SnakeAudio?.sfx("select");
        transitionTo("levels", "LEVELS");
    });
    document.getElementById("btn-customize").addEventListener("click", () => {
        window.SnakeAudio?.unlock();
        window.SnakeAudio?.sfx("select");
        transitionTo("workshop", "WORKSHOP");
    });
    document.getElementById("levels-back").addEventListener("click", () => {
        window.SnakeAudio?.sfx("cancel");
        transitionTo("menu", "MENU");
    });
    document.getElementById("levels-start").addEventListener("click", startRun);
    document.getElementById("pause-btn").addEventListener("click", () => {
        window.SnakeAudio?.sfx("click");
        isRunning ? pauseGame() : resumeGame();
    });
    document.getElementById("menu-from-play").addEventListener("click", goMenu);
    document.getElementById("retry-btn").addEventListener("click", startRun);
    document.getElementById("next-level-btn").addEventListener("click", () => {
        const idx = levels.findIndex(l => l.id === selectedLevelId);
        const next = levels[idx + 1];
        if (next && isLevelUnlocked(next.id)) {
            selectedLevelId = next.id;
            currentLevel = next;
            startRun();
        } else {
            window.SnakeAudio?.sfx("select");
            transitionTo("levels", "LEVELS");
        }
    });
    document.getElementById("over-menu-btn").addEventListener("click", goMenu);
    document.getElementById("workshop-back").addEventListener("click", () => {
        window.SnakeAudio?.sfx("cancel");
        transitionTo("menu", "MENU");
    });
    document.getElementById("workshop-cancel").addEventListener("click", () => {
        window.SnakeAudio?.sfx("cancel");
        transitionTo("menu", "MENU");
    });
    document.getElementById("workshop-apply").addEventListener("click", () => {
        window.SnakeAudio?.sfx("select");
        saveSkin({...draftStyle});
        transitionTo("menu", "SAVED!");
    });

    // Hover boops for main buttons
    ["btn-play", "btn-levels", "btn-customize", "levels-start", "levels-back",
     "pause-btn", "menu-from-play", "retry-btn", "next-level-btn", "over-menu-btn",
     "workshop-back", "workshop-cancel", "workshop-apply", "btn-mute", "btn-crt", "btn-settings"
    ].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener("mouseenter", () => window.SnakeAudio?.sfx("boop"));
    });

    levelGrid.addEventListener("mouseover", (e) => {
        const card = e.target.closest(".level-card:not(.locked)");
        if (card && (!e.relatedTarget || !card.contains(e.relatedTarget))) {
            window.SnakeAudio?.sfx("boop");
        }
    });
    levelGrid.addEventListener("click", (e) => {
        const card = e.target.closest(".level-card:not(.locked)");
        if (card) window.SnakeAudio?.sfx("click");
    });

    btnMute.addEventListener("click", () => {
        settings.muted = !settings.muted;
        saveSettings();
        applySettings();
        window.SnakeAudio?.unlock();
    });
    btnCrt.addEventListener("click", () => {
        settings.crt = !settings.crt;
        saveSettings();
        applySettings();
        window.SnakeAudio?.sfx("click");
    });
    btnSettings.addEventListener("click", () => {
        settingsPanel.classList.toggle("open");
        btnSettings.classList.toggle("active", settingsPanel.classList.contains("open"));
        window.SnakeAudio?.sfx("click");
    });
    setSound.addEventListener("click", () => {
        settings.muted = !settings.muted;
        saveSettings();
        applySettings();
    });
    setCrt.addEventListener("click", () => {
        settings.crt = !settings.crt;
        saveSettings();
        applySettings();
        window.SnakeAudio?.sfx("click");
    });
    setNoise.addEventListener("click", () => {
        settings.noise = !settings.noise;
        saveSettings();
        applySettings();
        window.SnakeAudio?.sfx("click");
    });
    document.addEventListener("click", (e) => {
        if (!settingsPanel.classList.contains("open")) return;
        if (e.target.closest("#settings-panel") || e.target.closest("#btn-settings")) return;
        settingsPanel.classList.remove("open");
        btnSettings.classList.remove("active");
    });

    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", () => { if (currentScreen === "play") resizeCanvas(); });
    document.addEventListener("visibilitychange", () => {
        if (document.hidden && isRunning) pauseGame();
    });

    // First gesture unlocks audio + menu BGM
    const unlockOnce = () => {
        window.SnakeAudio?.unlock();
        if (!settings.muted) window.SnakeAudio?.startBgm("menu");
        document.removeEventListener("pointerdown", unlockOnce);
        document.removeEventListener("keydown", unlockOnce);
    };
    document.addEventListener("pointerdown", unlockOnce);
    document.addEventListener("keydown", unlockOnce);

    /* ---------- Boot ---------- */
    spawnBgBits();
    bootReady = true;
    applySettings();
    drawLogo();
    updateHUD();
    showScreen("menu");
})();
