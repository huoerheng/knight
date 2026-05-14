import "./style.css";

type GameState = "menu" | "playing" | "paused" | "gameover" | "victory";
type Owner = "player" | "enemy";
type EnemyKind = "chaser" | "shooter" | "boss";

type Vec2 = {
  x: number;
  y: number;
};

type Wall = {
  x: number;
  y: number;
  w: number;
  h: number;
};

type Door = Wall & {
  open: boolean;
};

type Bullet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  owner: Owner;
  life: number;
  color: string;
};

type Enemy = {
  kind: EnemyKind;
  x: number;
  y: number;
  radius: number;
  speed: number;
  hp: number;
  maxHp: number;
  damage: number;
  touchCooldown: number;
  shootCooldown: number;
  color: string;
};

type EnemySpawn = {
  kind: EnemyKind;
  x: number;
  y: number;
};

type Room = {
  name: string;
  accent: string;
  walls: Wall[];
  spawns: EnemySpawn[];
  isBossRoom?: boolean;
};

const foundCanvas = document.querySelector<HTMLCanvasElement>("#game");

if (!foundCanvas) {
  throw new Error("找不到 #game canvas");
}

const foundContext = foundCanvas.getContext("2d");

if (!foundContext) {
  throw new Error("浏览器不支持 Canvas 2D");
}

const canvas = foundCanvas;
const ctx = foundContext;

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const PLAYER_START = { x: 140, y: HEIGHT / 2 };
const keys = new Set<string>();
const bullets: Bullet[] = [];
let enemies: Enemy[] = [];
let mouse = { x: WIDTH / 2, y: HEIGHT / 2, down: false };
let state: GameState = "menu";
let lastTime = performance.now();
let roomIndex = 0;
let shake = 0;
let messageTimer = 0;

const player = {
  x: PLAYER_START.x,
  y: PLAYER_START.y,
  radius: 16,
  speed: 260,
  hp: 100,
  maxHp: 100,
  invincibleTime: 0,
  shootCooldown: 0,
  color: "#63d8ff",
};

const baseWalls: Wall[] = [
  { x: 36, y: 36, w: WIDTH - 72, h: 30 },
  { x: 36, y: HEIGHT - 66, w: WIDTH - 72, h: 30 },
  { x: 36, y: 36, w: 30, h: HEIGHT - 72 },
  { x: WIDTH - 66, y: 36, w: 30, h: HEIGHT - 72 },
];

const rooms: Room[] = [
  {
    name: "房间 1 / 3",
    accent: "#5abf83",
    walls: [
      ...baseWalls,
      { x: 332, y: 170, w: 44, h: 150 },
      { x: 560, y: 322, w: 44, h: 145 },
    ],
    spawns: [
      { kind: "chaser", x: 610, y: 190 },
      { kind: "chaser", x: 710, y: 430 },
    ],
  },
  {
    name: "房间 2 / 3",
    accent: "#d5a247",
    walls: [
      ...baseWalls,
      { x: 220, y: 158, w: 190, h: 30 },
      { x: 220, y: 452, w: 190, h: 30 },
      { x: 542, y: 240, w: 30, h: 160 },
    ],
    spawns: [
      { kind: "chaser", x: 620, y: 152 },
      { kind: "chaser", x: 695, y: 465 },
      { kind: "shooter", x: 748, y: 304 },
    ],
  },
  {
    name: "Boss 房",
    accent: "#c86dd7",
    walls: [
      ...baseWalls,
      { x: 205, y: 188, w: 76, h: 76 },
      { x: 205, y: 376, w: 76, h: 76 },
      { x: 690, y: 188, w: 76, h: 76 },
      { x: 690, y: 376, w: 76, h: 76 },
    ],
    spawns: [{ kind: "boss", x: 720, y: HEIGHT / 2 }],
    isBossRoom: true,
  },
];

const door: Door = {
  x: WIDTH - 67,
  y: HEIGHT / 2 - 46,
  w: 34,
  h: 92,
  open: false,
};

function createEnemy(spawn: EnemySpawn): Enemy {
  if (spawn.kind === "boss") {
    return {
      kind: "boss",
      x: spawn.x,
      y: spawn.y,
      radius: 42,
      speed: 90,
      hp: 420,
      maxHp: 420,
      damage: 18,
      touchCooldown: 0,
      shootCooldown: 1.2,
      color: "#c86dd7",
    };
  }

  if (spawn.kind === "shooter") {
    return {
      kind: "shooter",
      x: spawn.x,
      y: spawn.y,
      radius: 18,
      speed: 100,
      hp: 55,
      maxHp: 55,
      damage: 10,
      touchCooldown: 0,
      shootCooldown: 1.1,
      color: "#f0b85f",
    };
  }

  return {
    kind: "chaser",
    x: spawn.x,
    y: spawn.y,
    radius: 18,
    speed: 128,
    hp: 45,
    maxHp: 45,
    damage: 12,
    touchCooldown: 0,
    shootCooldown: 0,
    color: "#ff5d65",
  };
}

function currentRoom(): Room {
  return rooms[roomIndex];
}

function loadRoom(index: number) {
  roomIndex = index;
  bullets.length = 0;
  enemies = currentRoom().spawns.map(createEnemy);
  door.open = false;
  player.x = PLAYER_START.x;
  player.y = PLAYER_START.y;
  player.shootCooldown = 0;
  player.invincibleTime = 0.7;
  messageTimer = 1.1;
}

function resetGame() {
  player.hp = player.maxHp;
  state = "playing";
  loadRoom(0);
}

function restartSameRun() {
  if (state === "gameover" || state === "victory") {
    resetGame();
  }
}

function getMousePosition(event: MouseEvent) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * WIDTH;
  mouse.y = ((event.clientY - rect.top) / rect.height) * HEIGHT;
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (["w", "a", "s", "d", " ", "escape", "r", "enter"].includes(key)) {
    event.preventDefault();
  }

  if (state === "menu" && (key === "enter" || key === " ")) {
    resetGame();
    return;
  }

  if (key === "escape") {
    if (state === "playing") {
      state = "paused";
    } else if (state === "paused") {
      state = "playing";
    }
    return;
  }

  if (key === "r") {
    restartSameRun();
    return;
  }

  keys.add(key);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

canvas.addEventListener("mousemove", getMousePosition);
canvas.addEventListener("mousedown", (event) => {
  getMousePosition(event);
  mouse.down = true;

  if (state === "menu") {
    resetGame();
  } else {
    restartSameRun();
  }
});
window.addEventListener("mouseup", () => {
  mouse.down = false;
});

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function distance(a: Vec2, b: Vec2) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function normalize(x: number, y: number): Vec2 {
  const length = Math.hypot(x, y);
  if (length === 0) {
    return { x: 0, y: 0 };
  }
  return { x: x / length, y: y / length };
}

function circleIntersectsCircle(a: Vec2 & { radius: number }, b: Vec2 & { radius: number }) {
  return distance(a, b) <= a.radius + b.radius;
}

function circleIntersectsRect(circle: Vec2 & { radius: number }, rect: Wall) {
  const nearestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const nearestY = clamp(circle.y, rect.y, rect.y + rect.h);
  return Math.hypot(circle.x - nearestX, circle.y - nearestY) <= circle.radius;
}

function getBlockingWalls() {
  const walls = [...currentRoom().walls];
  if (!door.open) {
    walls.push(door);
  }
  return walls;
}

function moveCircleWithWalls(entity: Vec2 & { radius: number }, dx: number, dy: number) {
  const walls = getBlockingWalls();

  entity.x += dx;
  for (const wall of walls) {
    if (circleIntersectsRect(entity, wall)) {
      entity.x -= dx;
      break;
    }
  }

  entity.y += dy;
  for (const wall of walls) {
    if (circleIntersectsRect(entity, wall)) {
      entity.y -= dy;
      break;
    }
  }

  entity.x = clamp(entity.x, 60 + entity.radius, WIDTH - 60 - entity.radius);
  entity.y = clamp(entity.y, 60 + entity.radius, HEIGHT - 60 - entity.radius);
}

function shootFromPlayer() {
  const aim = normalize(mouse.x - player.x, mouse.y - player.y);

  if (aim.x === 0 && aim.y === 0) {
    return;
  }

  bullets.push({
    x: player.x + aim.x * 22,
    y: player.y + aim.y * 22,
    vx: aim.x * 620,
    vy: aim.y * 620,
    radius: 5,
    damage: 18,
    owner: "player",
    life: 1.05,
    color: "#ffd166",
  });
}

function shootAtPlayer(enemy: Enemy, speed = 280) {
  const aim = normalize(player.x - enemy.x, player.y - enemy.y);

  bullets.push({
    x: enemy.x + aim.x * (enemy.radius + 8),
    y: enemy.y + aim.y * (enemy.radius + 8),
    vx: aim.x * speed,
    vy: aim.y * speed,
    radius: enemy.kind === "boss" ? 7 : 6,
    damage: enemy.kind === "boss" ? 14 : 10,
    owner: "enemy",
    life: 2.8,
    color: enemy.kind === "boss" ? "#f59cff" : "#ff8b6b",
  });
}

function shootBossRing(enemy: Enemy) {
  const count = 14;
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count;
    bullets.push({
      x: enemy.x + Math.cos(angle) * (enemy.radius + 8),
      y: enemy.y + Math.sin(angle) * (enemy.radius + 8),
      vx: Math.cos(angle) * 245,
      vy: Math.sin(angle) * 245,
      radius: 7,
      damage: 14,
      owner: "enemy",
      life: 3,
      color: "#f59cff",
    });
  }
}

function damagePlayer(amount: number) {
  if (player.invincibleTime > 0) {
    return;
  }

  player.hp = Math.max(0, player.hp - amount);
  player.invincibleTime = 0.85;
  shake = 0.18;

  if (player.hp <= 0) {
    state = "gameover";
  }
}

function updatePlayer(dt: number) {
  let dx = 0;
  let dy = 0;

  if (keys.has("w")) dy -= 1;
  if (keys.has("s")) dy += 1;
  if (keys.has("a")) dx -= 1;
  if (keys.has("d")) dx += 1;

  const direction = normalize(dx, dy);
  moveCircleWithWalls(player, direction.x * player.speed * dt, direction.y * player.speed * dt);

  player.invincibleTime = Math.max(0, player.invincibleTime - dt);
  player.shootCooldown = Math.max(0, player.shootCooldown - dt);

  if (mouse.down && player.shootCooldown <= 0) {
    shootFromPlayer();
    player.shootCooldown = 0.18;
  }
}

function updateEnemies(dt: number) {
  for (const enemy of enemies) {
    enemy.touchCooldown = Math.max(0, enemy.touchCooldown - dt);
    enemy.shootCooldown = Math.max(0, enemy.shootCooldown - dt);

    const toPlayer = normalize(player.x - enemy.x, player.y - enemy.y);
    const playerDistance = distance(enemy, player);

    if (enemy.kind === "chaser") {
      moveCircleWithWalls(enemy, toPlayer.x * enemy.speed * dt, toPlayer.y * enemy.speed * dt);
    }

    if (enemy.kind === "shooter") {
      const desiredDistance = 250;
      const moveSign = playerDistance < desiredDistance ? -1 : 1;
      if (Math.abs(playerDistance - desiredDistance) > 38) {
        moveCircleWithWalls(
          enemy,
          toPlayer.x * enemy.speed * moveSign * dt,
          toPlayer.y * enemy.speed * moveSign * dt,
        );
      }

      if (enemy.shootCooldown <= 0) {
        shootAtPlayer(enemy);
        enemy.shootCooldown = 1.35;
      }
    }

    if (enemy.kind === "boss") {
      if (playerDistance > 210) {
        moveCircleWithWalls(enemy, toPlayer.x * enemy.speed * dt, toPlayer.y * enemy.speed * dt);
      }

      if (enemy.shootCooldown <= 0) {
        shootBossRing(enemy);
        shootAtPlayer(enemy, 320);
        enemy.shootCooldown = enemy.hp < enemy.maxHp * 0.45 ? 1.45 : 2.05;
      }
    }

    if (circleIntersectsCircle(enemy, player) && enemy.touchCooldown <= 0) {
      damagePlayer(enemy.damage);
      enemy.touchCooldown = 0.8;
    }
  }
}

function updateBullets(dt: number) {
  for (let i = bullets.length - 1; i >= 0; i -= 1) {
    const bullet = bullets[i];
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;

    const hitWall = getBlockingWalls().some((wall) => circleIntersectsRect(bullet, wall));
    const outOfBounds =
      bullet.x < 0 || bullet.x > WIDTH || bullet.y < 0 || bullet.y > HEIGHT || bullet.life <= 0;

    if (hitWall || outOfBounds) {
      bullets.splice(i, 1);
      continue;
    }

    if (bullet.owner === "player") {
      const target = enemies.find((enemy) => circleIntersectsCircle(bullet, enemy));
      if (target) {
        target.hp -= bullet.damage;
        bullets.splice(i, 1);
        shake = Math.max(shake, 0.07);
      }
    } else if (circleIntersectsCircle(bullet, player)) {
      damagePlayer(bullet.damage);
      bullets.splice(i, 1);
    }
  }

  const before = enemies.length;
  enemies = enemies.filter((enemy) => enemy.hp > 0);
  if (before > enemies.length) {
    shake = Math.max(shake, 0.12);
  }
}

function updateRoom(dt: number) {
  if (enemies.length === 0) {
    door.open = true;
  }

  if (door.open && circleIntersectsRect(player, door)) {
    if (roomIndex >= rooms.length - 1) {
      state = "victory";
      return;
    }

    loadRoom(roomIndex + 1);
  }

  messageTimer = Math.max(0, messageTimer - dt);
}

function update(dt: number) {
  if (state !== "playing") {
    return;
  }

  shake = Math.max(0, shake - dt);
  updatePlayer(dt);
  updateEnemies(dt);
  updateBullets(dt);
  updateRoom(dt);
}

function drawRoundedRect(x: number, y: number, w: number, h: number, radius: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 1;

  for (let x = 72; x < WIDTH - 72; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 68);
    ctx.lineTo(x, HEIGHT - 68);
    ctx.stroke();
  }

  for (let y = 72; y < HEIGHT - 72; y += 48) {
    ctx.beginPath();
    ctx.moveTo(68, y);
    ctx.lineTo(WIDTH - 68, y);
    ctx.stroke();
  }
}

function drawRoom() {
  const room = currentRoom();
  ctx.fillStyle = "#242933";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#2f3540";
  ctx.fillRect(64, 64, WIDTH - 128, HEIGHT - 128);
  drawGrid();

  ctx.fillStyle = room.accent;
  ctx.globalAlpha = 0.12;
  ctx.fillRect(66, 66, WIDTH - 132, HEIGHT - 132);
  ctx.globalAlpha = 1;

  for (const wall of room.walls) {
    ctx.fillStyle = "#14171d";
    drawRoundedRect(wall.x, wall.y, wall.w, wall.h, 7);
    ctx.fillStyle = "#3a414d";
    drawRoundedRect(wall.x + 4, wall.y + 4, wall.w - 8, wall.h - 8, 5);
  }

  ctx.fillStyle = door.open ? "#5abf83" : "#783f4b";
  drawRoundedRect(door.x, door.y, door.w, door.h, 7);
  ctx.fillStyle = door.open ? "#b8ffd0" : "#ffabb3";
  ctx.fillRect(door.x + 11, door.y + 12, 12, door.h - 24);
}

function drawCircleEntity(x: number, y: number, radius: number, color: string, stroke = "#111318") {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawPlayer() {
  const flashing = player.invincibleTime > 0 && Math.floor(player.invincibleTime * 14) % 2 === 0;
  if (flashing) {
    ctx.globalAlpha = 0.48;
  }

  drawCircleEntity(player.x, player.y, player.radius, player.color);

  const aim = normalize(mouse.x - player.x, mouse.y - player.y);
  ctx.strokeStyle = "#ecf6ff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + aim.x * 26, player.y + aim.y * 26);
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function drawEnemies() {
  for (const enemy of enemies) {
    drawCircleEntity(enemy.x, enemy.y, enemy.radius, enemy.color);

    const barWidth = enemy.radius * 2;
    const barY = enemy.y - enemy.radius - 13;
    ctx.fillStyle = "#191c22";
    ctx.fillRect(enemy.x - enemy.radius, barY, barWidth, 5);
    ctx.fillStyle = enemy.kind === "boss" ? "#f59cff" : "#ffdf8e";
    ctx.fillRect(enemy.x - enemy.radius, barY, barWidth * (enemy.hp / enemy.maxHp), 5);

    if (enemy.kind === "shooter") {
      ctx.fillStyle = "#372019";
      ctx.fillRect(enemy.x - 5, enemy.y - 5, 10, 10);
    }
  }
}

function drawBullets() {
  for (const bullet of bullets) {
    drawCircleEntity(bullet.x, bullet.y, bullet.radius, bullet.color, "rgba(0,0,0,0.38)");
  }
}

function drawBar(x: number, y: number, w: number, h: number, value: number, max: number, color: string) {
  ctx.fillStyle = "rgba(9, 11, 15, 0.76)";
  drawRoundedRect(x, y, w, h, 5);
  ctx.fillStyle = color;
  drawRoundedRect(x + 3, y + 3, (w - 6) * (value / max), h - 6, 4);
}

function drawHud() {
  ctx.save();
  ctx.font = "18px Segoe UI, sans-serif";
  ctx.fillStyle = "#f5f0e8";
  ctx.fillText(currentRoom().name, 28, 34);
  ctx.fillText(`敌人 ${enemies.length}`, 28, 61);

  drawBar(760, 22, 170, 22, player.hp, player.maxHp, "#63d8ff");
  ctx.fillStyle = "#f5f0e8";
  ctx.textAlign = "right";
  ctx.fillText(`HP ${player.hp}/${player.maxHp}`, 930, 62);
  ctx.textAlign = "left";

  const boss = enemies.find((enemy) => enemy.kind === "boss");
  if (boss) {
    drawBar(260, 24, 440, 18, boss.hp, boss.maxHp, "#c86dd7");
    ctx.fillStyle = "#f5f0e8";
    ctx.textAlign = "center";
    ctx.fillText("Boss", WIDTH / 2, 64);
    ctx.textAlign = "left";
  }

  if (messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, messageTimer);
    ctx.font = "26px Segoe UI, sans-serif";
    ctx.fillStyle = "#fff7d1";
    ctx.textAlign = "center";
    ctx.fillText(currentRoom().name, WIDTH / 2, 118);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
  }

  if (door.open && state === "playing") {
    ctx.font = "20px Segoe UI, sans-serif";
    ctx.fillStyle = "#b8ffd0";
    ctx.textAlign = "center";
    ctx.fillText("房间已清空，进入右侧门", WIDTH / 2, HEIGHT - 34);
    ctx.textAlign = "left";
  }

  ctx.restore();
}

function drawOverlay(title: string, subtitle: string) {
  ctx.fillStyle = "rgba(5, 7, 10, 0.72)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f5f0e8";
  ctx.font = "52px Segoe UI, sans-serif";
  ctx.fillText(title, WIDTH / 2, HEIGHT / 2 - 54);

  ctx.font = "22px Segoe UI, sans-serif";
  ctx.fillStyle = "#ccd3dd";
  ctx.fillText(subtitle, WIDTH / 2, HEIGHT / 2);

  ctx.font = "18px Segoe UI, sans-serif";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("WASD 移动   鼠标瞄准   左键射击   Esc 暂停", WIDTH / 2, HEIGHT / 2 + 48);
  ctx.textAlign = "left";
}

function draw() {
  ctx.save();

  if (shake > 0 && state === "playing") {
    ctx.translate((Math.random() - 0.5) * shake * 36, (Math.random() - 0.5) * shake * 36);
  }

  drawRoom();
  drawBullets();
  drawEnemies();
  drawPlayer();
  drawHud();
  ctx.restore();

  if (state === "menu") {
    drawOverlay("Dungeon Spark", "点击鼠标或按 Enter 开始");
  } else if (state === "paused") {
    drawOverlay("Paused", "按 Esc 继续");
  } else if (state === "gameover") {
    drawOverlay("Game Over", "按 R 或点击鼠标重新开始");
  } else if (state === "victory") {
    drawOverlay("Victory", "你完成了第一版可运行关卡，按 R 再来一局");
  }
}

function loop(time: number) {
  const dt = Math.min(0.033, (time - lastTime) / 1000);
  lastTime = time;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}

loadRoom(0);
state = "menu";
requestAnimationFrame(loop);
