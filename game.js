const GRID_SIZE = 40;
const GRID_ROWS = 24;
const GRID_COLS = 41;

const BG_COLOUR = [28, 33, 43];
const BOX_COLOUR = [25, 35, 40];
const BG_BORDER_COLOUR = [60, 70, 90];
const ALLY_BLUE = [70, 150, 255];
const ENEMY_RED = [240, 80, 80];
const UNIT_BORDER = [200, 200, 100];

const UNIT_SIZE = 28;
const RECT_RAD = 4;
const DEF_BORDER_THICKNESS = 2;

const DEF_HEALTH = 100;
const DEF_DPS = 35;
const DEF_SPEED = 25;

const SEPARATION_STRENGTH = 10;

kaplay({
    width: GRID_COLS*GRID_SIZE,
    height: GRID_ROWS*GRID_SIZE,
    background: BG_COLOUR,
});

let phase = "PREP" // "PREP" / "BATTLE"
let config = [];
let unitData = [[
    "baseCircle",
    [], // Config
    2,  // MaxCount
    0,  // Lvl
    () => circle(UNIT_SIZE/2),  // Shape
    100,    // Health
    35,     // DPS
    65,     // Speed
],[
    "tankSquare",
    [],
    0,
    0, 
    () => rect(UNIT_SIZE, UNIT_SIZE, { radius: 4 }),
    400,
    15,
    30,
],
];

let coins = 0;
let currUnits = 0;
let maxUnits = 2;

function spawnUnit(x, y, type, team) {
    const isAlly = team === "ally";
    let makeshape, uhealth, udps, uspeed;
    for (t of unitData) {
        if (t[0]===type) {
            makeshape = t[4];
            uhealth = t[5];
            udps = t[6];
            uspeed = t[7];
            break;
        }
    }
    
    x = snapCoord(x);
    y = snapCoord(y);
    
    for (const [cx,cy] in config) {
        if (cx===x && cy===y) return;
    }
    
    return add([
        makeshape(),
        pos(x, y),
        anchor("center"),
        area(),
        color(isAlly ? rgb(ALLY_BLUE) : rgb(ENEMY_RED)),
        outline(DEF_BORDER_THICKNESS, rgb(UNIT_BORDER)),
        health(uhealth),
        "unit",
        type,
        team,
        {
            speed: uspeed,
            dps: udps,
            attackCooldown: 0,
        },
    ]);
}

function snapCoord(c) {
    return Math.floor(c / GRID_SIZE) * GRID_SIZE + GRID_SIZE / 2;
}

function setupBattlefield() {
    phase = "PREP";
    destroyAll("unit");

    for (let i = 0; i < 5; i++) {
        spawnUnit(GRID_SIZE*(18+i), GRID_SIZE*(7+Math.abs(i-2)), "baseCircle", "enemy");
    }

    for (const unit of config) {
        spawnUnit(unit[0] , unit[1], "baseCircle", "ally");
    }

    setGridColour(BG_BORDER_COLOUR);
}

// Grid
let Grid = [];
for (let row = 0; row < GRID_ROWS/2; row++) {
    Grid = add([
        rect(width(), 1),
        pos(0, height() / 2 + row*GRID_SIZE),
        color(BG_BORDER_COLOUR),
        "gridline",
        "rowline",
    ]);
}
for (let col = 0; col < GRID_COLS; col++) {
    Grid = add([
        rect(1, height()/2),
        pos(col*GRID_SIZE, height()/2),
        color(BG_BORDER_COLOUR),
        "gridline",
        "colline",
    ]);
}
function setGridColour(c) {
    get("gridline").forEach(line => {
        line.color = rgb(c);
    });
}

// Divider
add([
    rect(width(), 2),
    pos(0, height() / 2),
    color(BG_BORDER_COLOUR),
]);

// UI Header text
const statusText = add([
    text("PREP PHASE: Click left side to place units | SPACE: Fight | R: Reset | B: Buy units", {
        size: 16,
    }),
    pos(20, 16),
    color(220, 225, 235),
]);

// Coins info
function coinsTextRefresh() {
    coinsText.text = "Coins: " + coins;
}
const coinsText = add([
    text("Coins: " + coins, {
        size: 25,
    }),
    pos(20,40),
    color(220, 225, 235),
]);

// Units info
function unitsTextRefresh() {
    unitsText.text = "Units: " + currUnits + "/" + maxUnits;
}
const unitsText = add([
    text("Units: " + currUnits + "/" + maxUnits, {
        size: 25,
    }),
    pos(20,70),
    color(220, 225, 235),
]);

// --- INPUTS ---

// Click to place an allied unit snapped to a grid
function putUnit() {
    if (phase !== "PREP") return;
    
    const m = mousePos();
    // Restrict placement to the left half of the screen
    if (m.y < height() / 2) return;
    // Disallow double placement
    for (const unit of get("ally")) {
        if (snapCoord(m.x)==snapCoord(unit.pos.x) && snapCoord(m.y)==snapCoord(unit.pos.y)) {
            return;
        }
    }

    if (currUnits===maxUnits) return;
    currUnits++;
    unitsTextRefresh();

    spawnUnit(m.x, m.y, "baseCircle", "ally");
    config.push([
        snapCoord(m.x),
        snapCoord(m.y),
    ]);
};
onMousePress("left", putUnit);
onMouseDown("left", () => {
    if (isKeyDown("shift")) {
        putUnit();
    }
});

function removeUnit() {
    if (phase !== "PREP") return;

    const m = mousePos();
    // Restrict removal to the left half of the screen
    if (m.y < height() / 2) return;

    const sx = snapCoord(m.x);
    const sy = snapCoord(m.y);

    for (const unit of get("ally")) {
        if (sx==snapCoord(unit.pos.x) && sy==snapCoord(unit.pos.y)) {
            destroy(unit);
            config = config.filter(([x,y]) => !(x === sx && y == sy));
        }
    }
    
    currUnits = 0;
    for (const _ of get("ally")) {
        currUnits++;
    }
    unitsTextRefresh();
};
onMousePress("right", removeUnit);
onMouseDown("right", () => {
    if (isKeyDown("shift")) {
        removeUnit();
    }
});

// Start the battle
onKeyPress("space", () => {
    if (phase === "PREP") {
        phase = "BATTLE";
        statusText.text = "BATTLE IN PROGRESS! | Press R to Reset";
    }
    setGridColour(BOX_COLOUR);
});

// Reset the game
onKeyPress("r", () => {
    if (isKeyDown("shift")) {
        config = [];
        currUnits = 0;
        unitsTextRefresh();
    }
    setupBattlefield();
    statusText.text = "PREP PHASE: Click left side to place units | SPACE: Fight | R: Reset | B: Buy units";
});

// Buy more units
onKeyPress("b", () => {
    if (coins<=0) return;
    coins--;
    maxUnits++;
    coinsTextRefresh();
    unitsTextRefresh();
});

// --- GAME LOOP & COMBAT ---

// Move every unit toward its nearest opponent
onUpdate("unit", (unit) => {
    if (phase !== "BATTLE") return;

    const enemyTag = unit.is("ally") ? "enemy" : "ally";
    const targets = get(enemyTag);
    if (targets.length === 0) return;

    // Find closest target
    let nearest = targets[0];
    let minDist = unit.pos.dist(nearest.pos);

    for (const t of targets) {
        const d = unit.pos.dist(t.pos);
        if (d < minDist) {
        minDist = d;
        nearest = t;
        }
    }

    // 2. Seek toward nearest enemy
    let moveVec = vec2(0, 0);
    if (minDist > UNIT_SIZE - 2) {
        moveVec = moveVec.add(nearest.pos.sub(unit.pos).unit());
    }

    // 3. Separate from any unit that is too close
    for (const other of get("unit")) {
        if (other === unit) continue;

        const isSameTeam = other.is("ally") === unit.is("ally");
        // Keep opponents at UNIT_SIZE - 2 so onCollideUpdate still fires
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

    // 4. Apply movement (clamp length to 1 so tiny overlaps don't jitter)
    const len = moveVec.len();
    if (len > 0) {
        const clamped = len > 1 ? moveVec.unit() : moveVec;
        unit.move(clamped.scale(unit.speed));
    }

    if (unit.attackCooldown>0) unit.attackCooldown -= 1/dt();
});

// Deal damage continuously while colliding
onCollideUpdate("ally", "enemy", (ally, enemy) => {
    if (phase !== "BATTLE") return;

    if (enemy.attackCooldown <= 0) {
        ally.hurt(enemy.dps * dt());
        enemy.attackCooldown = 1;
    }
    if (ally.attackCooldown <= 0) {
        enemy.hurt(ally.dps * dt());
        ally.attackCooldown = 1;
    }
});

// Remove units when health hits 0
on("death", "unit", (unit) => {
    if (unit.is("enemy")) {
        coins++;
        coinsTextRefresh();
    }
    destroy(unit);
});

setupBattlefield();