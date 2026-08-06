/* Game configuration: levels, food, skins */
(function () {
    const O = window.SnakeObstacles;

    const BOARD_SIZE = 24;
    const INPUT_BUFFER_MAX = 2;
    const SCORE_KEY = "snake-comic-scores-v2";
    const BEST_KEY = "snake-comic-best-v2";
    const SKIN_KEY = "snake-comic-skin-v2";
    const STARS_KEY = "snake-comic-stars-v2";
    const SETTINGS_KEY = "snake-comic-settings-v2";
    const MAX_LIVES = 3;

    const COLORS = ["#5cff6a", "#3de7ff", "#ffe135", "#ff4d9d", "#b46bff", "#ff9a3c", "#ffffff", "#111111"];
    const PATTERNS = ["solid", "stripe", "check", "dots", "gradient"];

    const FOOD_TYPES = {
        apple: {
            id: "apple", label: "APPLE", scoreMult: 1, weight: 70,
            colors: ["#ffe8a0", "#ff4d4d", "#c01040"], glow: "rgba(255,80,100,0.8)"
        },
        cherry: {
            id: "cherry", label: "CHERRY", scoreMult: 2, weight: 18,
            colors: ["#ffd0e8", "#ff4d9d", "#a01050"], glow: "rgba(255,80,160,0.9)"
        },
        slow: {
            id: "slow", label: "SLOW PILL", scoreMult: 1, weight: 12,
            colors: ["#e0f8ff", "#3de7ff", "#2080c0"], glow: "rgba(60,220,255,0.85)",
            durationMs: 5000, speedFactor: 0.55
        }
    };

    const levels = [
        {
            id: "classic", name: "Classic",
            description: "Open field. Pure snake vibes. Eat 10 food to clear.",
            speedTag: "NORMAL", obstaclesTag: "NONE", goalFood: 10,
            baseSpeed: 6, speedBoostPerFood: 0.25, maxSpeed: 15, foodValue: 10,
            obstacleColor: "#3de7ff", enemyCount: 0, enemyStepInterval: 3,
            obstacleBuilder: () => []
        },
        {
            id: "pixelpark", name: "Pixel Park",
            description: "Central ring with gateways. Clear with 12 food.",
            speedTag: "NORMAL", obstaclesTag: "RING", goalFood: 12,
            baseSpeed: 6.4, speedBoostPerFood: 0.28, maxSpeed: 16, foodValue: 12,
            obstacleColor: "#ff9a3c", enemyCount: 1, enemyStepInterval: 3,
            obstacleBuilder: s => O.createRingObstacles(s, 5, 2)
        },
        {
            id: "arcade", name: "Arcade Alley",
            description: "Vertical lanes force tight turns. Goal: 12 food.",
            speedTag: "NORMAL", obstaclesTag: "ALLEYS", goalFood: 12,
            baseSpeed: 6.2, speedBoostPerFood: 0.28, maxSpeed: 16.5, foodValue: 12,
            obstacleColor: "#b46bff", enemyCount: 2, enemyStepInterval: 3,
            obstacleBuilder: s => O.createAlleyObstacles(s)
        },
        {
            id: "neongrid", name: "Neon Grid",
            description: "Enclosed border — no escape. Goal: 14 food.",
            speedTag: "BRISK", obstaclesTag: "BORDER", goalFood: 14,
            baseSpeed: 6.5, speedBoostPerFood: 0.3, maxSpeed: 17, foodValue: 14,
            obstacleColor: "#ff4d9d", enemyCount: 2, enemyStepInterval: 2,
            obstacleBuilder: s => O.createBorderObstacles(s)
        },
        {
            id: "wallmaze", name: "Wall Maze",
            description: "Pillars everywhere. Narrow paths. Goal: 14 food.",
            speedTag: "BRISK", obstaclesTag: "PILLARS", goalFood: 14,
            baseSpeed: 6.6, speedBoostPerFood: 0.32, maxSpeed: 17.5, foodValue: 14,
            obstacleColor: "#5cff6a", enemyCount: 2, enemyStepInterval: 2,
            obstacleBuilder: s => O.createPillarObstacles(s, 3)
        },
        {
            id: "speedrun", name: "Speed Run",
            description: "Starts fast. Gets faster. Goal: 16 food.",
            speedTag: "MAX", obstaclesTag: "CROSS", goalFood: 16,
            baseSpeed: 9, speedBoostPerFood: 0.4, maxSpeed: 20, foodValue: 16,
            obstacleColor: "#ffe135", enemyCount: 1, enemyStepInterval: 2,
            obstacleBuilder: s => O.createCrossObstacles(s)
        },
        {
            id: "endless", name: "Endless",
            description: "No clear goal — survive and chase high score!",
            speedTag: "FAST", obstaclesTag: "NONE", goalFood: 0,
            baseSpeed: 7, speedBoostPerFood: 0.35, maxSpeed: 18, foodValue: 15,
            obstacleColor: "#3de7ff", enemyCount: 0, enemyStepInterval: 3,
            obstacleBuilder: () => []
        },
        {
            id: "retroboss", name: "Retro Boss",
            description: "Hostile sprites hunt the grid. Goal: 18 food.",
            speedTag: "FAST", obstaclesTag: "BOSS ZONE", goalFood: 18,
            baseSpeed: 7.2, speedBoostPerFood: 0.36, maxSpeed: 19, foodValue: 18,
            obstacleColor: "#ff9a3c", enemyCount: 4, enemyStepInterval: 2,
            obstacleBuilder: s => O.createRingObstacles(s, 4, 3)
        }
    ];

    const snakeStyles = [
        { id: "neon", name: "Neon Glow", particleColor: "90,255,120", base: "#5cff6a", alt: "#2aa84a" },
        { id: "cyan", name: "Cyan Blocks", particleColor: "60,230,255", base: "#3de7ff", alt: "#1a90b0" },
        { id: "stripe", name: "Bee Stripe", particleColor: "255,220,60", base: "#ffe135", alt: "#111111" },
        { id: "candy", name: "Candy Pop", particleColor: "255,80,160", base: "#ff4d9d", alt: "#ff9a3c" },
        { id: "prism", name: "Prism Mix", particleColor: "180,120,255", base: "#b46bff", alt: "#3de7ff", rainbow: true }
    ];

    const enemyPalettes = [
        { core: "#ff4d9d", aura: "rgba(255,50,120,0.5)" },
        { core: "#ff9a3c", aura: "rgba(255,150,40,0.5)" },
        { core: "#3de7ff", aura: "rgba(40,180,255,0.5)" },
        { core: "#b46bff", aura: "rgba(160,80,255,0.5)" }
    ];

    const INITIAL_SNAKE = [{x: 11, y: 12}, {x: 10, y: 12}, {x: 9, y: 12}];
    const START_KEYS = new Set(INITIAL_SNAKE.map(c => `${c.x},${c.y}`));

    window.SnakeConfig = {
        BOARD_SIZE,
        INPUT_BUFFER_MAX,
        SCORE_KEY,
        BEST_KEY,
        SKIN_KEY,
        STARS_KEY,
        SETTINGS_KEY,
        MAX_LIVES,
        COLORS,
        PATTERNS,
        FOOD_TYPES,
        levels,
        snakeStyles,
        enemyPalettes,
        INITIAL_SNAKE,
        START_KEYS
    };
})();
