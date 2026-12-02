// Initialize the game window
kaplay({
  width: 800,
  height: 500,
  background: [28, 33, 43],
});

const GRID_SIZE = 40;
let phase = "PREP"; // "PREP" or "BATTLE"

// Helper: Spawn an ally or enemy unit
function spawnUnit(x, y, team) {
  const isAlly = team === "ally";

  return add([
    rect(28, 28, { radius: 4 }),
    pos(x, y),
    anchor("center"),
    area(), // Enables collision detection
    color(isAlly ? rgb(70, 150, 255) : rgb(240, 80, 80)),
    outline(2, rgb(255, 255, 255)),
    //health(100),
    health(isAlly ? 100 : 100),
    "unit", // Shared tag for all fighters
    team,   // "ally" or "enemy"
    {
      speed: 75,
      dps: 35, // Damage per second when colliding
    },
  ]);
}

// Helper: Set up the battlefield
function setupBattlefield() {
  phase = "PREP";
  destroyAll("unit");

  // Spawn a default enemy formation on the right side
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 2; col++) {
    	spawnUnit(475 + col * 50, 110 + row * 50, "enemy");
    }
    // spawnUnit(680, 110 + row * 70, "enemy");
  }
}

// Draw the deployment zone divider line
add([
  rect(2, height()),
  pos(width() / 2, 0),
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
  if (m.x > width() / 2 - GRID_SIZE / 2) return;

  const snapX = Math.floor(m.x / GRID_SIZE) * GRID_SIZE + GRID_SIZE / 2;
  const snapY = Math.floor(m.y / GRID_SIZE) * GRID_SIZE + GRID_SIZE / 2;

  spawnUnit(snapX, snapY, "ally");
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
});

// Deal damage continuously while colliding
onCollideUpdate("ally", "enemy", (ally, enemy) => {
  if (phase !== "BATTLE") return;
  ally.hurt(enemy.dps * dt());
  enemy.hurt(ally.dps * dt());
});

// Remove units when health hits 0
on("death", "unit", (unit) => {
  destroy(unit);
});

// Start the first round
setupBattlefield();
