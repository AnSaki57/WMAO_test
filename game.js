const GRID_SIZE = 40;

kaplay({
    width: 41*GRID_SIZE,
    height: 24*GRID_SIZE,
    background: [28, 33, 43],
});

let phase = "PREP" // "PREP" / "BATTLE"
let config = [];
let unitCounts = [[
    "basicCircle",
    0,
    0,
],[
    "tankSquare",
    0,
    0,
],
];

function spawnUnit(x, y, team) {
    const isAlly = team === "ally";

    return add([
        rect(28, 28, { radius: 4 }),
        pos(x, y),
        anchor("center"),
        area(),
        color(isAlly ? rgb(70, 150, 255) : rgb(240, 80, 80)),
        outline(2, rgb(200, 200, 100)),
        health(isAlly ? 100 : 100),
        "unit",
        team,
        {
            speed: 75,
            dps: 35,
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

    /*for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 2; col++) {
            units.push(spawnUnit(snapCoord(GRID_SIZE*5 + col*240), snapCoord(GRID_SIZE*5 + row*240), "enemy"));
        }
    }*/
    for (let i = 0; i < 5; i++) {
        spawnUnit(snapCoord(GRID_SIZE*18+i*40), snapCoord(GRID_SIZE*7 + Math.abs(i-2)*40), "enemy");
    }

    for (const unit of config) {
        spawnUnit(unit[0] , unit[1], "ally");
    }
}

add([
    rect(width(), 2),
    pos(0, height() / 2),
    color(60, 70, 90),
]);

// UI Header text
const statusText = add([
  text("PREP PHASE: Click left side to place units | SPACE: Fight | R: Reset", {
    size: 16,
  }),
  pos(20, 16),
  color(220, 225, 235),
]);

// --- INPUTS ---

// Click to place an allied unit snapped to a grid
onMousePress("left", () => {
    if (phase !== "PREP") return;

    const m = mousePos();
    // Restrict placement to the left half of the screen
    if (m.y < height() / 2 - GRID_SIZE / 2) return;

    spawnUnit(snapCoord(m.x), snapCoord(m.y), "ally");
    config.push([
        snapCoord(m.x),
        snapCoord(m.y),
    ]);
});

onMousePress("right", () => {
    if (phase !== "PREP") return;

    const m = mousePos();
    // Restrict removal to the left half of the screen
    if (m.y < height() / 2 - GRID_SIZE / 2) return;

    const sx = snapCoord(m.x);
    const sy = snapCoord(m.y);

    for (const unit of get("ally")) {
        console.log(unit);
        if (sx==snapCoord(unit.pos.x) && sy==snapCoord(unit.pos.y)) {
            destroy(unit);
            config = config.filter(([x,y]) => !(x === sx && y == sy));
        }
    }
});

// Start the battle
onKeyPress("space", () => {
  if (phase === "PREP") {
    phase = "BATTLE";
    statusText.text = "BATTLE IN PROGRESS! | Press R to Reset";
  }
});

// Reset the game
onKeyPress("r", () => {
  setupBattlefield();
  statusText.text = "PREP PHASE: Click left side to place units | SPACE: Fight | R: Reset";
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

  // Move toward target if not already touching
  if (minDist > 26) {
    const dir = nearest.pos.sub(unit.pos).unit();
    unit.move(dir.scale(unit.speed));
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

    //enemy.hurt(ally.dps * dt());
});

// Remove units when health hits 0
on("death", "unit", (unit) => {
  destroy(unit);
});

setupBattlefield();