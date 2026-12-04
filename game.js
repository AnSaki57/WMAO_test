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



let phase = "PREP" // "PREP" / "BATTLE"

// Default unit creator
const createUnit = (overrides) => ({
    config: [],
    currCount: 0,
    maxCount: 0,
    lvl: 0,
    health: DEF_HEALTH,
    dps: DEF_DPS,
    speed: DEF_SPEED,
    ...overrides, // Overwrites only the defaults specified
});

// Data for all units present, by type
const unitData = {
    baseCircle: createUnit({
        maxCount: 2,
        shape: () => circle(UNIT_SIZE / 2),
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

// Spawn a unit (allied or enemy)
function spawnUnit(x, y, type, team, respawn=false) {
    const isAlly = team === "ally";
    
    let sx = snapCoord(x);
    let sy = snapCoord(y);
    
    
    // Add this to its respective config only if it's an ally,
    // and wasn't added previously
    if (isAlly && !respawn) {
        for (const {config} of Object.values(unitData)) {
            for (const {x,y} of config) {
                console.log(sx, sy, x, y);
                if (sx===x && sy===y) return;
            }
        }

        unitData[type].config.push({x: sx,y: sy});
    }
    
    // Add the actual unit into the context
    return add([
        unitData[type].shape(),
        pos(sx, sy),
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

// Helper function for grid alignment
function snapCoord(c) {
    return Math.floor(c / GRID_SIZE) * GRID_SIZE + GRID_SIZE / 2;
}

// Setup the battlefield units before the battle commences
function setupBattlefield() {
    phase = "PREP";
    destroyAll("unit");

    // Enemy placement (TODO: replace based on levelling system)
    for (let i = 0; i < 5; i++) {
        spawnUnit(GRID_SIZE*(18+i), GRID_SIZE*(7+Math.abs(i-2)), "baseCircle", "enemy");
    }

    // Respawn allies from previous battle, exactly where they were
    for (const [unitType, {config}] of Object.entries(unitData)) {
        for (const {x, y} of config) {
            console.log(x, y, config);
            spawnUnit(x , y, unitType, "ally", true);
        }
    }

    // Rematerialise the grid
    setGridColour(BG_BORDER_COLOUR);
}

// Grid of squares, for ease of unit placement
// A bunch of thin rectangles stretched vertically or horiontally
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

// Helper function to reset grid colour during state changes
function setGridColour(c) {
    get("gridline").forEach(line => {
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

// UI Header text for keybinding info
const statusTextContentPrep = "PREP PHASE | Left-Click: Place units | Right-Click: Remove units | Shift: Drag | B: Buy units | SPACE: Fight | R: Reset";
const statusTextContentBattle = "BATTLE IN PROGRESS! | Press R to Reset";
const statusText = add([
    text(statusTextContentPrep, {
        size: TEXT_SIZE-5,
    }),
    pos(TEXT_LBUFFER, TEXT_UBUFFER),
    color(TEXT_COLOUR),
]);

// Coins info
const coinsText = add([
    text("Coins: " + coins, {
        size: TEXT_SIZE,
    }),
    pos(TEXT_LBUFFER,TEXT_UBUFFER+(TEXT_SIZE+TEXT_LSPACE)),
    color(TEXT_COLOUR),
]);

// Helper function for updating coin display with the latest number
function coinsTextRefresh() {
    coinsText.text = "Coins: " + coins;
}

// Units' info display (unit shape: count/maxcount)
const unitsText = add([]);
let i = 0;
for (const [unitType, unit] of Object.entries(unitData)) {
    // Add unit shape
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
    
    // Count of unit type
    unitsText.add([
        text(": " + unit.currCount + "/" + unit.maxCount, {
            size: TEXT_SIZE
        }),
        pos(TEXT_LBUFFER+UNIT_SIZE,TEXT_UBUFFER+(TEXT_SIZE+TEXT_LSPACE)*2+(UNIT_SIZE+TEXT_LSPACE)*i+TEXT_LSPACE),
        color(TEXT_COLOUR),
        "textContent",
        unitType,
    ]);

    i++;
}

// Refresh unit count displays, after an updating event
function unitsTextRefresh() {
    for (const textContent of unitsText.get("textContent")) {
        for (const [unitType, unit] of Object.entries(unitData)) {
            if (textContent.is(unitType)) {
                textContent.text = ": " + unit.currCount + "/" + unit.maxCount;
            }
        }
    }
}

// --- INPUTS ---

// Function to place an allied unit snapped to a grid
function putUnit() {
    if (phase !== "PREP") return;
    
    const m = mousePos();
    // Restrict placement to the left half of the screen
    if (m.y < height() / 2) return;

    const sx = snapCoord(m.x);
    const sy = snapCoord(m.y);

    // Disallow double placement
    for (const unit of get("ally")) {
        if (sx==unit.pos.x && sy==unit.pos.y) {
            return;
        }
    }

    // Allow placement only if max cap has not been hit; update current count then
    if (unitData[currUnitType].currCount >= unitData[currUnitType].maxCount) return;
    unitData[currUnitType].currCount++; 
    unitsTextRefresh();

    spawnUnit(sx, sy, currUnitType, "ally");
};

// Place with left-click; hold shift for continuous placement 
onMousePress("left", putUnit);
onMouseDown("left", () => {
    if (isKeyDown("shift")) {
        putUnit();
    }
});

// Function to remove an allied unit
function removeUnit() {
    if (phase !== "PREP") return;

    const m = mousePos();
    // Restrict removal to the left half of the screen
    if (m.y < height() / 2) return;

    const sx = snapCoord(m.x);
    const sy = snapCoord(m.y);

    // Remove ally if found
    for (const unit of get("ally")) {
        if (sx==snapCoord(unit.pos.x) && sy==snapCoord(unit.pos.y)) {
            destroy(unit);
        }
    }

    // Update config accordingly to remove unit from there too
    for (const [unitType, unit] of Object.entries(unitData)) {
        for (const {x,y} of unit.config) {
            if (sx===x && sy===y) {
                unit.currCount--;
            }
        }
        unit.config = unit.config.filter(({x, y}) => !(sx===x && sy===y));
    }
    
    unitsTextRefresh();
};

// Place with right-click; hold shift for continuous placement 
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
        statusText.text = statusTextContentBattle;
        setGridColour(BOX_COLOUR);
    }
});

// Reset the game
onKeyPress("r", () => {
    if (isKeyDown("shift")) {
        for (const [unitType, unit] of Object.entries(unitData)) {
            unit.config = [];
            unit.currCount = 0;
        }
        unitsTextRefresh();
    }
    setupBattlefield();
    statusText.text = statusTextContentPrep;
});

// Buy more units
onKeyPress("b", () => {
    if (coins<=0) return;
    coins--;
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

    if (unit.attackCooldown>0) unit.attackCooldown -= 1;
});

// Deal damage continuously while colliding
onCollideUpdate("ally", "enemy", (ally, enemy) => {
    if (phase !== "BATTLE") return;

    if (enemy.attackCooldown <= 0) {
        ally.hurt(enemy.dps);
        enemy.attackCooldown = 1/dt();
    }
    if (ally.attackCooldown <= 0) {
        enemy.hurt(ally.dps);
        ally.attackCooldown = 1/dt();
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

// Start off with an initial setup
setupBattlefield();