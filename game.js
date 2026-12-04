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
// let config = [];
/*let unitData = [[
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
];*/

const createUnit = (overrides) => ({
    config: [],
    currCount: 0,
    maxCount: 0,
    lvl: 0,
    health: 100,
    dps: 10,
    speed: 50,
    ...overrides, // Overwrites only the defaults you specify
});

const unitData = {
    baseCircle: createUnit({
        maxCount: 2,
        shape: () => circle(UNIT_SIZE / 2),
        dps: 35,
        speed: 65,
    }),
    tankSquare: createUnit({
        shape: () => rect(UNIT_SIZE, UNIT_SIZE, { radius: 4 }),
        health: 400,
        dps: 15,
        speed: 30,
    }),
};

let coins = 0;
let currUnitType = "baseCircle";
// let currUnits = 0;
// let maxUnits = 2;

function spawnUnit(x, y, type, team, respawn=false) {
    const isAlly = team === "ally";
    // let makeshape, uhealth, udps, uspeed;
    // for (t of unitData) {
    //     if (t[0]===type) {
    //         makeshape = t[4];
    //         uhealth = t[5];
    //         udps = t[6];
    //         uspeed = t[7];
    //         break;
    //     }
    // }
    // makeshape = unitData[type].shape;

    
    x = snapCoord(x);
    y = snapCoord(y);
    
    for (const {config} of Object.values(unitData)) {
        for (const {cx,cy} of config) {
            //console.log(cx, cy, x, y, "koko\n");
            if (cx===x && cy===y) return;
        }
    }
    // for (const unitType of unitData) {
    //     if (unitType[0] === type) {
    //         unitType[1].push([x, y]);
    //     }
    // }
    if (isAlly && !respawn) {
        unitData[type].config.push({x: x,y: y});
    }
    
    return add([
        unitData[type].shape(),
        pos(x, y),
        anchor("center"),
        area(),
        color(isAlly ? rgb(ALLY_BLUE) : rgb(ENEMY_RED)),
        outline(DEF_BORDER_THICKNESS, rgb(UNIT_BORDER)),
        health(unitData[type].health),
        "unit",
        type,
        team,
        {
            speed: unitData[type].speed,
            dps: unitData[type].dps,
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

    for (const [unitType, {config}] of Object.entries(unitData)) {
        for (const {x, y} of config) {
            spawnUnit(x , y, unitType, "ally", true);
        }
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

// --- TEXT CONTENT ---

const TEXT_COLOUR = [220, 225, 235];
const TEXT_SIZE = 25;
const TEXT_LBUFFER = 20;
const TEXT_UBUFFER = 15;
const TEXT_LSPACE = 5;

// UI Header text
const statusText = add([
    text("PREP PHASE: Click left side to place units | SPACE: Fight | R: Reset | B: Buy units", {
        size: TEXT_SIZE,
    }),
    pos(TEXT_LBUFFER, TEXT_UBUFFER),
    color(TEXT_COLOUR),
]);

// Coins info
function coinsTextRefresh() {
    coinsText.text = "Coins: " + coins;
}
const coinsText = add([
    text("Coins: " + coins, {
        size: TEXT_SIZE,
    }),
    pos(TEXT_LBUFFER,TEXT_UBUFFER+(TEXT_SIZE+TEXT_LSPACE)),
    color(TEXT_COLOUR),
]);

// Units info
/*function unitsTextRefresh() {
    unitsText.text = "Units: " + currUnits + "/" + maxUnits;
}
const unitsText = add([
    text("Units: " + currUnits + "/" + maxUnits, {
        size: 25,
    }),
    pos(20,70),
    color(220, 225, 235),
]);*/

const unitsText = add([]);
let i = 0;
for ([unitType, unit] of Object.entries(unitData)) {
    unitsText.add([
        unit.shape(),
        pos(TEXT_LBUFFER+UNIT_SIZE/2,TEXT_UBUFFER+(TEXT_SIZE+TEXT_LSPACE)*2+(UNIT_SIZE+TEXT_LSPACE)*i+UNIT_SIZE/2),
        anchor("center"),
        area(),
        color(ALLY_BLUE),
        outline(DEF_BORDER_THICKNESS, rgb(UNIT_BORDER)),
        "textIcon",
        unitType,
    ]);
    let uc = 0;
    get(unitType).forEach(_ => {uc++;});
    unitsText.add([
        text(": " + uc + "/" + unit.maxCount, {
            size: TEXT_SIZE
        }),
        pos(TEXT_LBUFFER+UNIT_SIZE,TEXT_UBUFFER+(TEXT_SIZE+TEXT_LSPACE)*2+(UNIT_SIZE+TEXT_LSPACE)*i+TEXT_LSPACE),
        color(TEXT_COLOUR),
        "textContent",
        unitType,
    ]);

    i++;
}
function unitsTextRefresh() {
    // let i = 0;
    // unitsText.get("*").forEach(unitType => {
    //     let uc = 0;
    //     get(unitType).forEach(_ => {uc++;});
    //     unitType.get("textContent").text = ": " + uc + "/" + unitType.maxCount;

    //     i++;
    // });
    for (textContent of unitsText.get("textContent")) {
        // console.log(textContent.text);
        for ([unitType, unit] of Object.entries(unitData)) {
            // console.log(unitType, textContent);
            if (textContent.is(unitType)) {
                // console.log("koko");
                textContent.text = ": " + unit.currCount + "/" + unit.maxCount;
            }
        }
        // textContent.text = 
    }
}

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

    //if (currUnits===maxUnits) return;
    if (unitData[currUnitType].currCount >= unitData[currUnitType].maxCount) return;
    unitData[currUnitType].currCount++; 
    unitsTextRefresh();

    spawnUnit(m.x, m.y, currUnitType, "ally");
    // config.push([
    //     snapCoord(m.x),
    //     snapCoord(m.y),
    // ]);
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
            // console.log(unitData, unit, unit.type);
            // unitData[unit.type].currCount--;
            destroy(unit);
            // console.log("koko");
            // config = config.filter(([x,y]) => !(x === sx && y == sy));
            // unitData[unit.type].config = unitData[unit.type].config.filter(({x, y}) => !(x===sx && y===sy));
        }
    }
    for (const [unitType, unit] of Object.entries(unitData)) {
        for (const {x,y} of unit.config) {
            if (sx===x && sy===y) {
                // unit.config = unit.config.filter(({x, y}) => !(sx===x && sy===y));
                unit.currCount--;
            }
        }
        unit.config = unit.config.filter(({x, y}) => !(sx===x && sy===y));
        // unit.currCount--;
    }
    
    // currUnits = 0;
    // for (const _ of get("ally")) {
    //     currUnits++;
    // }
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
        // config = [];
        for (const [unitType, unit] of Object.entries(unitData)) {
            unit.config = [];
        }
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
    // maxUnits++;
    unitData[currUnitType].maxCount++;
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