/* Obstacle map builders */
window.SnakeObstacles = {
    createRingObstacles(size, margin, gateHalf) {
        const cells = [], min = margin, max = size - margin - 1, mid = Math.floor(size / 2);
        for (let x = min; x <= max; x++) {
            if (Math.abs(x - mid) <= gateHalf) continue;
            cells.push({x, y: min}, {x, y: max});
        }
        for (let y = min + 1; y <= max - 1; y++) {
            if (Math.abs(y - mid) <= gateHalf) continue;
            cells.push({x: min, y}, {x: max, y});
        }
        return cells;
    },
    createCrossObstacles(size) {
        const cells = [], c = Math.floor(size / 2);
        for (let x = 3; x < size - 3; x++) {
            if (Math.abs(x - c) <= 1) continue;
            cells.push({x, y: c - 4}, {x, y: c + 4});
        }
        for (let y = 3; y < size - 3; y++) {
            if (Math.abs(y - c) <= 1) continue;
            cells.push({x: c - 4, y}, {x: c + 4, y});
        }
        return cells;
    },
    createPillarObstacles(size, spacing) {
        const cells = [];
        for (let y = spacing; y < size - spacing; y += spacing + 1) {
            for (let x = spacing; x < size - spacing; x += spacing + 1) {
                if (Math.abs(x - Math.floor(size / 2)) <= 1 && Math.abs(y - Math.floor(size / 2)) <= 1) continue;
                cells.push({x, y});
            }
        }
        return cells;
    },
    createAlleyObstacles(size) {
        const cells = [];
        for (let x = 4; x < size - 4; x += 4) {
            for (let y = 2; y < size - 2; y++) {
                if (y === Math.floor(size / 2) || y === Math.floor(size / 2) - 1) continue;
                cells.push({x, y});
            }
        }
        return cells;
    },
    createBorderObstacles(size) {
        const cells = [];
        for (let i = 0; i < size; i++) {
            if (i > 2 && i < size - 3) {
                cells.push({x: i, y: 0}, {x: i, y: size - 1}, {x: 0, y: i}, {x: size - 1, y: i});
            }
        }
        const mid = Math.floor(size / 2);
        return cells.filter(c => !(
            (c.y === 0 && Math.abs(c.x - mid) <= 1) ||
            (c.y === size - 1 && Math.abs(c.x - mid) <= 1) ||
            (c.x === 0 && Math.abs(c.y - mid) <= 1) ||
            (c.x === size - 1 && Math.abs(c.y - mid) <= 1)
        ));
    }
};
