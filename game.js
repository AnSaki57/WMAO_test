// Grid constants
const GRID_SIZE = 40;
const GRID_ROWS = 24;
const GRID_COLS = 41;

// Colours
const BG_COLOUR = [28, 33, 43];
const BOX_COLOUR = [25, 35, 40];
const BG_BORDER_COLOUR = [60, 70, 90];
const ALLY_BLUE = [70, 150, 255];
const ENEMY_RED = [240, 80, 80];
const UNIT_BORDER = [200, 200, 100];

// Unit defaults
const UNIT_SIZE = 28;
const RECT_RAD = 4;
const DEF_BORDER_THICKNESS = 2;

const DEF_HEALTH = 100;
const DEF_DPS = 35;
const DEF_SPEED = 60;

// Unit-unit repulsion
const SEPARATION_STRENGTH = 10;

// Main window
kaplay({
    width: GRID_COLS * GRID_SIZE,
    height: GRID_ROWS * GRID_SIZE,
    background: BG_COLOUR,
});

// --- STATIC DEFINITIONS ---

const createUnitDef = (overrides) => ({
    health: DEF_HEALTH,
    dps: DEF_DPS,
    speed: DEF_SPEED,
    ...overrides,
});

const UNIT_DEFS = {
    baseCircle: createUnitDef({
        shape: () => circle(UNIT_SIZE / 2),
    }),
    tankSquare: createUnitDef({
        shape: () => rect(UNIT_SIZE, UNIT_SIZE, { radius: RECT_RAD }),
        health: 400,
        dps: 15,
        speed: 30,
    }),
};

const LEVELS = [
    {
        enemies: [
            { type: "baseCircle", col: 18, row: 9, level: 1 },
            { type: "baseCircle", col: 19, row: 8, level: 1 },
            { type: "baseCircle", col: 20, row: 7, level: 1 },
            { type: "baseCircle", col: 21, row: 8, level: 1 },
            { type: "baseCircle", col: 22, row: 9, level: 1 },
        ],
    },
    {
        enemies: [
            // Front 2x5 block of squares (rows 8–9, cols 18–22)
            { type: "tankSquare", col: 18, row: 8, rows: 2, cols: 5, level: 2 },
            // Back 2x5 block of circles (rows 6–7, cols 18–22)
            { type: "baseCircle", col: 18, row: 6, rows: 2, cols: 5, level: 2 },
        ],
    },
    {
        enemies: [
            { type: "tankSquare", col: 4, row: 8, rows: 2, cols: 33, level: 3 },
            { type: "baseCircle", col: 10, row: 5, rows: 3, cols: 5, level: 3 },
            { type: "baseCircle", col: 26, row: 5, rows: 3, cols: 5, level: 3 },
        ]
    },
];

// Compute effective stats for any unit type and level
function getUnitStats(type, level = 1) {
    const def = UNIT_DEFS[type];
    const mult = 1 + (level - 1) * 0.25;
    return {
        health: Math.round(def.health * mult),
        dps: Math.round(def.dps * mult),
        speed: def.speed,
    };
}

// --- MUTABLE GAME STATE ---

const gameState = {
    phase: "PREP", // "PREP" | "BATTLE" | "VICTORY"
    levelIndex: 0,
    coins: 0,
    currUnitType: "baseCircle",
    roster: {
        baseCircle: { maxCount: 2, level: 1 },
        tankSquare: { maxCount: 0, level: 1 },
    },
    placements: [], // [{ type, col, row }]
};

function getPlacedCount(type) {
    return gameState.placements.filter((p) => p.type === type).length;
}

// --- GRID HELPERS ---

function gridToWorld(col, row) {
    return {
        x: col * GRID_SIZE + GRID_SIZE / 2,
        y: row * GRID_SIZE + GRID_SIZE / 2,
    };
}

function worldToGrid(x, y) {
    return {
        col: Math.floor(x / GRID_SIZE),
        row: Math.floor(y / GRID_SIZE),
    };
}

// --- SPAWNING & LEVEL SETUP ---

// Pure entity spawner (does not mutate gameState.placements)
function spawnUnit(col, row, type, team, level = 1) {
    const isAlly = team === "ally";
    const { x, y } = gridToWorld(col, row);
    const stats = getUnitStats(type, level);

    return add([
        UNIT_DEFS[type].shape(),
        pos(x, y),
        anchor("center"),
        area(),
        color(isAlly ? rgb(ALLY_BLUE) : rgb(ENEMY_RED)),
        outline(DEF_BORDER_THICKNESS, rgb(UNIT_BORDER)),
        health(stats.health),
        "unit",
        type,
        team,
        {
            level,
            speed: stats.speed,
            dps: stats.dps,
            attackCooldown: 0,
        },
    ]);
}

// Setup the battlefield units before the battle commences
function setupBattlefield() {
    gameState.phase = "PREP";
    destroyAll("unit");

    // Spawn enemies defined for the current level
    const levelData = LEVELS[gameState.levelIndex];
    for (const { type, col, row, level = 1, rows = 1, cols = 1 } of levelData.enemies) {
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                spawnUnit(col + c, row + r, type, "enemy", level);
            }
        }
    }

    // Respawn allies from saved placements using current roster levels
    for (const { type, col, row } of gameState.placements) {
        const level = gameState.roster[type].level;
        spawnUnit(col, row, type, "ally", level);
    }

    setGridColour(BG_BORDER_COLOUR);
    statusText.text = getStatusText();
}

// --- GRID VISUALS ---

for (let row = 0; row < GRID_ROWS / 2; row++) {
    add([
        rect(width(), 1),
        pos(0, height() / 2 + row * GRID_SIZE),
        color(BG_BORDER_COLOUR),
        "gridline",
        "rowline",
    ]);
}
for (let col = 0; col < GRID_COLS; col++) {
    add([
        rect(1, height() / 2),
        pos(col * GRID_SIZE, height() / 2),
        color(BG_BORDER_COLOUR),
        "gridline",
        "colline",
    ]);
}

function setGridColour(c) {
    get("gridline").forEach((line) => {
        line.color = rgb(c);
    });
}

// Divider between enemy and ally territory
add([
    rect(width(), 2),
    pos(0, height() / 2),
    color(BG_BORDER_COLOUR),
]);

// --- TEXT CONTENT ---

const TEXT_COLOUR = [220, 225, 235];
const TEXT_SIZE = 25;
const TEXT_LBUFFER = 20;
const TEXT_UBUFFER = 15;
const TEXT_LSPACE = 5;

function getStatusText() {
    const lvl = `LEVEL ${gameState.levelIndex + 1}/${LEVELS.length}`;
    if (gameState.phase === "BATTLE") {
        return `${lvl} | BATTLE IN PROGRESS! | Press R to Reset`;
    }
    if (gameState.phase === "VICTORY") {
        const hasNext = gameState.levelIndex < LEVELS.length - 1;
        return hasNext
            ? `${lvl} CLEARED! | N: Next Level | R: Replay`
            : `${lvl} CLEARED! All levels complete | R: Replay`;
    }
    return `${lvl} | PREP PHASE | Left-Click: Place | Right-Click: Remove | Shift: Drag | B: Buy | SPACE: Fight | R: Reset`;
}

const statusText = add([
    text(getStatusText(), {
        size: TEXT_SIZE - 5,
    }),
    pos(TEXT_LBUFFER, TEXT_UBUFFER),
    color(TEXT_COLOUR),
]);

const coinsText = add([
    text("Coins: " + gameState.coins, {
        size: TEXT_SIZE,
    }),
    pos(TEXT_LBUFFER, TEXT_UBUFFER + (TEXT_SIZE + TEXT_LSPACE)),
    color(TEXT_COLOUR),
]);

function coinsTextRefresh() {
    coinsText.text = "Coins: " + gameState.coins;
}

// Units' info display (unit shape: count/maxCount)
const unitsText = add([]);
let i = 0;
for (const [unitType, def] of Object.entries(UNIT_DEFS)) {
    const rosterEntry = gameState.roster[unitType];

    unitsText.add([
        def.shape(),
        pos(
            TEXT_LBUFFER + UNIT_SIZE / 2,
            TEXT_UBUFFER + (TEXT_SIZE + TEXT_LSPACE) * 2 + (UNIT_SIZE + TEXT_LSPACE) * i + UNIT_SIZE / 2
        ),
        anchor("center"),
        area(),
        color(ALLY_BLUE),
        outline(DEF_BORDER_THICKNESS, rgb(UNIT_BORDER)),
        "textIcon",
        unitType,
    ]);

    unitsText.add([
        text(": " + getPlacedCount(unitType) + "/" + rosterEntry.maxCount, {
            size: TEXT_SIZE,
        }),
        pos(
            TEXT_LBUFFER + UNIT_SIZE,
            TEXT_UBUFFER + (TEXT_SIZE + TEXT_LSPACE) * 2 + (UNIT_SIZE + TEXT_LSPACE) * i + TEXT_LSPACE
        ),
        color(TEXT_COLOUR),
        "textContent",
        unitType,
    ]);

    i++;
}

function unitsTextRefresh() {
    for (const textContent of unitsText.get("textContent")) {
        for (const [unitType, rosterEntry] of Object.entries(gameState.roster)) {
            if (textContent.is(unitType)) {
                textContent.text = ": " + getPlacedCount(unitType) + "/" + rosterEntry.maxCount;
            }
        }
    }
}

// --- INPUTS ---

function putUnit() {
    if (gameState.phase !== "PREP") return;

    const m = mousePos();
    if (m.y < height() / 2) return;

    const { col, row } = worldToGrid(m.x, m.y);

    // Disallow double placement
    if (gameState.placements.some((p) => p.col === col && p.row === row)) {
        return;
    }

    const type = gameState.currUnitType;
    const rosterEntry = gameState.roster[type];
    if (getPlacedCount(type) >= rosterEntry.maxCount) return;

    gameState.placements.push({ type, col, row });
    spawnUnit(col, row, type, "ally", rosterEntry.level);
    unitsTextRefresh();
}

onMousePress("left", putUnit);
onMouseDown("left", () => {
    if (isKeyDown("shift")) {
        putUnit();
    }
});

function removeUnit() {
    if (gameState.phase !== "PREP") return;

    const m = mousePos();
    if (m.y < height() / 2) return;

    const { col, row } = worldToGrid(m.x, m.y);

    const prevLen = gameState.placements.length;
    gameState.placements = gameState.placements.filter((p) => !(p.col === col && p.row === row));
    if (gameState.placements.length === prevLen) return;

    for (const unit of get("ally")) {
        const unitGrid = worldToGrid(unit.pos.x, unit.pos.y);
        if (unitGrid.col === col && unitGrid.row === row) {
            destroy(unit);
        }
    }

    unitsTextRefresh();
}

onMousePress("right", removeUnit);
onMouseDown("right", () => {
    if (isKeyDown("shift")) {
        removeUnit();
    }
});

// Start the battle
onKeyPress("space", () => {
    if (gameState.phase === "PREP") {
        gameState.phase = "BATTLE";
        statusText.text = getStatusText();
        setGridColour(BOX_COLOUR);
    }
});

// Advance to the next level after victory
onKeyPress("n", () => {
    if (gameState.phase !== "VICTORY") return;
    if (gameState.levelIndex >= LEVELS.length - 1) return;
    gameState.levelIndex++;
    setupBattlefield();
});

// Reset the current level (Shift+R clears placements)
onKeyPress("r", () => {
    if (isKeyDown("shift")) {
        gameState.placements = [];
        unitsTextRefresh();
    }
    setupBattlefield();
});

// Buy more units
onKeyPress("b", () => {
    if (gameState.coins <= 0) return;
    gameState.coins--;
    gameState.roster[gameState.currUnitType].maxCount++;
    coinsTextRefresh();
    unitsTextRefresh();
});

// --- GAME LOOP & COMBAT ---

onUpdate("unit", (unit) => {
    if (gameState.phase !== "BATTLE") return;

    const enemyTag = unit.is("ally") ? "enemy" : "ally";
    const targets = get(enemyTag);
    if (targets.length === 0) return;

    let nearest = targets[0];
    let minDist = unit.pos.dist(nearest.pos);

    for (const t of targets) {
        const d = unit.pos.dist(t.pos);
        if (d < minDist) {
            minDist = d;
            nearest = t;
        }
    }

    let moveVec = vec2(0, 0);
    if (minDist > UNIT_SIZE - 2) {
        moveVec = moveVec.add(nearest.pos.sub(unit.pos).unit());
    }

    for (const other of get("unit")) {
        if (other === unit) continue;

        const isSameTeam = other.is("ally") === unit.is("ally");
        const minSpace = isSameTeam ? UNIT_SIZE + 6 : UNIT_SIZE - 2;

        const diff = unit.pos.sub(other.pos);
        const dist = diff.len();

        if (dist < minSpace) {
            const pushDir = dist === 0
                ? vec2(rand(-1, 1), rand(-1, 1)).unit()
                : diff.unit();
            const weight = (minSpace - dist) / minSpace;
            moveVec = moveVec.add(pushDir.scale(weight * SEPARATION_STRENGTH));
        }
    }

    const len = moveVec.len();
    if (len > 0) {
        const clamped = len > 1 ? moveVec.unit() : moveVec;
        unit.move(clamped.scale(unit.speed));
    }

    if (unit.attackCooldown > 0) unit.attackCooldown -= 1;
});

onCollideUpdate("ally", "enemy", (ally, enemy) => {
    if (gameState.phase !== "BATTLE") return;

    if (enemy.attackCooldown <= 0) {
        ally.hurt(enemy.dps);
        enemy.attackCooldown = 1 / dt();
    }
    if (ally.attackCooldown <= 0) {
        enemy.hurt(ally.dps);
        ally.attackCooldown = 1 / dt();
    }
});

on("death", "unit", (unit) => {
    if (unit.is("enemy")) {
        gameState.coins++;
        coinsTextRefresh();

        const remainingEnemies = get("enemy").filter((e) => e !== unit).length;
        if (remainingEnemies === 0 && gameState.phase === "BATTLE") {
            gameState.phase = "VICTORY";
            statusText.text = getStatusText();
        }
    }
    destroy(unit);
});

// Start off with an initial setup
setupBattlefield();