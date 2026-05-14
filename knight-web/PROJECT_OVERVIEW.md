# Dungeon Spark 项目介绍与后续开发指南

本文档面向后续接手本项目的 AI 或开发者。读完后应能快速了解当前实现、运行方式、代码结构、核心数据流，以及下一步开发入口。

## 1. 项目概述

项目名称：`Dungeon Spark`

项目类型：网页版俯视角房间制地牢射击游戏原型。

当前目标：做一个可在浏览器运行的 3 房间 Roguelite 射击 Demo，玩法受《元气骑士》这类俯视角地牢射击游戏启发，但所有内容应保持原创，不能直接使用《元气骑士》的角色、美术、音效、武器名、UI、Logo 或关卡设计。

当前版本已经实现：

- Canvas 游戏画面
- 开始界面
- WASD 玩家移动
- 鼠标瞄准
- 鼠标左键射击
- 玩家血量
- 受伤无敌时间
- 普通追踪敌人
- 远程射击敌人
- Boss 敌人
- Boss 环形弹幕
- 3 个房间
- 清怪开门
- 进入下一房间
- 胜利界面
- 失败界面
- 暂停功能
- Vite 开发服务器
- TypeScript 构建检查

## 2. 技术栈

当前技术选择：

- Vite
- TypeScript
- HTML5 Canvas
- 原生浏览器事件
- 原生 `requestAnimationFrame` 游戏循环

没有使用：

- Godot
- Unity
- Phaser
- PixiJS
- React
- 复杂状态管理库

当前 Node/npm 环境：

```text
Node.js v24.14.1
npm 11.11.0
```

## 3. 运行方式

项目目录：

```text
D:\knight\knight-web
```

安装依赖：

```bash
npm install
```

启动开发服务器：

```bash
npm run dev
```

默认访问：

```text
http://127.0.0.1:5173
```

构建生产版本：

```bash
npm run build
```

预览生产构建：

```bash
npm run preview
```

## 4. 文件结构

当前文件结构：

```text
knight-web/
  index.html
  package.json
  package-lock.json
  tsconfig.json
  PROJECT_OVERVIEW.md
  src/
    main.ts
    style.css
```

核心说明：

- `index.html`：页面入口，只包含一个 Canvas 和入口脚本。
- `src/style.css`：页面和 Canvas 的基础视觉样式。
- `src/main.ts`：当前全部游戏逻辑，包含类型定义、游戏状态、输入、更新、绘制、敌人、子弹、房间、UI。
- `PROJECT_OVERVIEW.md`：本文档。

当前是早期原型，因此逻辑集中在 `main.ts`，方便新手理解。后续当 `main.ts` 继续变大时，应拆分模块。

## 5. 游戏操作

当前操作：

```text
W / A / S / D：移动
鼠标移动：瞄准
鼠标左键：射击
Enter / 空格 / 鼠标点击：从开始界面进入游戏
Esc：暂停 / 继续
R：失败或胜利后重新开始
```

## 6. 当前玩法流程

整体流程：

```text
开始界面
  -> 房间 1
  -> 清空敌人
  -> 右侧门打开
  -> 进入房间 2
  -> 清空敌人
  -> 右侧门打开
  -> 进入 Boss 房
  -> 击败 Boss
  -> 胜利界面
```

失败流程：

```text
玩家 HP 归零 -> Game Over -> 按 R 或点击鼠标重新开始
```

## 7. 核心数据结构

当前主要类型都定义在 `src/main.ts` 顶部。

### GameState

```ts
type GameState = "menu" | "playing" | "paused" | "gameover" | "victory";
```

含义：

- `menu`：开始界面
- `playing`：游戏中
- `paused`：暂停
- `gameover`：失败
- `victory`：胜利

### EnemyKind

```ts
type EnemyKind = "chaser" | "shooter" | "boss";
```

含义：

- `chaser`：近战追踪怪
- `shooter`：远程射击怪
- `boss`：Boss

### Player

当前玩家是一个普通对象，不是 class：

```ts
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
```

重点字段：

- `x`, `y`：位置
- `radius`：碰撞半径
- `speed`：移动速度，单位近似为像素/秒
- `hp`, `maxHp`：当前生命和最大生命
- `invincibleTime`：受伤后的无敌时间
- `shootCooldown`：射击冷却

### Bullet

```ts
type Bullet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  owner: "player" | "enemy";
  life: number;
  color: string;
};
```

规则：

- `owner === "player"` 的子弹伤害敌人。
- `owner === "enemy"` 的子弹伤害玩家。
- 子弹碰墙、出界或生命周期结束后删除。

### Enemy

```ts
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
```

敌人由 `createEnemy(spawn)` 根据 `EnemySpawn` 创建。

### Room

```ts
type Room = {
  name: string;
  accent: string;
  walls: Wall[];
  spawns: EnemySpawn[];
  isBossRoom?: boolean;
};
```

当前房间数据在 `rooms` 数组中直接定义。

## 8. 重要全局变量

`src/main.ts` 中的重要状态：

```ts
const keys = new Set<string>();
const bullets: Bullet[] = [];
let enemies: Enemy[] = [];
let mouse = { x: WIDTH / 2, y: HEIGHT / 2, down: false };
let state: GameState = "menu";
let lastTime = performance.now();
let roomIndex = 0;
let shake = 0;
let messageTimer = 0;
```

含义：

- `keys`：当前按下的键。
- `bullets`：当前场上所有子弹。
- `enemies`：当前房间所有敌人。
- `mouse`：鼠标位置和左键状态。
- `state`：当前游戏状态。
- `roomIndex`：当前房间下标。
- `shake`：屏幕震动剩余时间。
- `messageTimer`：房间名称提示显示时间。

## 9. 主要函数说明

### 初始化与流程

- `loadRoom(index)`：加载指定房间，重置敌人、子弹、门、玩家位置。
- `resetGame()`：重置玩家血量并从第一个房间开始。
- `restartSameRun()`：在失败或胜利状态下重新开始。
- `currentRoom()`：返回当前房间数据。

### 输入

- `getMousePosition(event)`：将浏览器鼠标坐标转换为 Canvas 内坐标。
- `keydown` 监听：处理移动键、开始、暂停、重开。
- `keyup` 监听：释放按键。
- `mousedown` / `mouseup`：处理射击和菜单点击。

### 更新逻辑

- `update(dt)`：总更新入口，只在 `playing` 状态执行。
- `updatePlayer(dt)`：玩家移动、无敌时间、射击冷却、开火。
- `updateEnemies(dt)`：敌人 AI、敌人射击、接触伤害。
- `updateBullets(dt)`：子弹移动、碰墙、命中、删除。
- `updateRoom(dt)`：清怪开门、进入下一房间、胜利判断。

### 战斗

- `shootFromPlayer()`：玩家朝鼠标方向发射子弹。
- `shootAtPlayer(enemy, speed)`：敌人朝玩家发射子弹。
- `shootBossRing(enemy)`：Boss 发射环形弹幕。
- `damagePlayer(amount)`：玩家扣血，触发无敌和失败检测。

### 碰撞

- `circleIntersectsCircle(a, b)`：圆形与圆形碰撞。
- `circleIntersectsRect(circle, rect)`：圆形与矩形碰撞。
- `moveCircleWithWalls(entity, dx, dy)`：带墙体碰撞的移动。
- `getBlockingWalls()`：返回当前阻挡物，门关闭时包含门。

### 绘制

- `draw()`：总绘制入口。
- `drawRoom()`：绘制房间、墙、门。
- `drawPlayer()`：绘制玩家和瞄准线。
- `drawEnemies()`：绘制敌人和敌人血条。
- `drawBullets()`：绘制子弹。
- `drawHud()`：绘制 HP、房间名、敌人数量、Boss 血条。
- `drawOverlay(title, subtitle)`：绘制开始、暂停、失败、胜利遮罩。

## 10. 当前房间配置

当前共有 3 个房间，定义在 `rooms` 数组中。

### 房间 1

内容：

- 2 个 `chaser`
- 少量障碍物

目的：

- 让玩家熟悉移动和射击。

### 房间 2

内容：

- 2 个 `chaser`
- 1 个 `shooter`
- 更多障碍物

目的：

- 引入远程敌人和走位压力。

### Boss 房

内容：

- 1 个 `boss`
- 四个障碍块
- Boss 会追踪玩家并发射环形弹幕。

目的：

- 形成完整通关目标。

## 11. 当前美术方案

当前没有外部图片资源，全部使用 Canvas 绘制几何图形。

当前占位视觉：

- 玩家：蓝色圆形
- 近战怪：红色圆形
- 远程怪：黄色圆形
- Boss：紫色大圆
- 玩家子弹：黄色小圆
- 敌人子弹：橙色/紫色小圆
- 墙体：深灰矩形
- 门：红色关闭，绿色开启

后续替换素材时，建议先保留碰撞圆和矩形逻辑，只替换绘制部分。

## 12. 后续开发建议

建议按以下顺序继续开发。

### 12.1 拆分文件

当继续扩展时，优先把 `src/main.ts` 拆成：

```text
src/
  main.ts
  style.css
  core/
    collision.ts
    input.ts
    types.ts
  data/
    rooms.ts
  entities/
    player.ts
    enemies.ts
    bullets.ts
  render/
    draw.ts
```

拆分原则：

- 先移动类型定义到 `types.ts`。
- 再移动碰撞函数到 `collision.ts`。
- 再移动房间数据到 `rooms.ts`。
- 最后拆更新和绘制逻辑。

### 12.2 加冲刺/翻滚

建议字段：

```ts
dashCooldown: number;
dashTime: number;
dashDirection: Vec2;
```

操作建议：

```text
Shift 或 空格：冲刺
```

效果：

- 短时间高速位移。
- 冲刺期间可短暂无敌。

### 12.3 加掉落物

建议新增类型：

```ts
type PickupKind = "heart" | "coin" | "energy";
```

用途：

- `heart`：回血
- `coin`：金币
- `energy`：后续用于武器消耗

### 12.4 加武器系统

当前只有一种基础射击逻辑。建议新增：

```ts
type Weapon = {
  name: string;
  cooldown: number;
  bulletSpeed: number;
  damage: number;
  bulletCount: number;
  spread: number;
};
```

可先做 3 把：

- 手枪：均衡
- 霰弹枪：多弹丸、近距离强
- 魔法杖：低速高伤

### 12.5 加图片素材

建议新增：

```text
src/assets/images/
  player.png
  chaser.png
  shooter.png
  boss.png
  bullet.png
```

加载策略：

- 先用 `new Image()` 简单加载。
- 图片加载失败时回退到当前几何图形绘制。

### 12.6 加音效

建议新增：

```text
src/assets/audio/
  shoot.wav
  hit.wav
  hurt.wav
  door.wav
  victory.wav
```

注意：

- 浏览器通常要求用户交互后才能播放音频。
- 音效来源必须记录授权。

## 13. 已知限制

当前版本是原型，有以下限制：

- 所有逻辑集中在一个 `main.ts` 文件中。
- 没有图片素材和动画。
- 没有音效。
- 没有武器切换。
- 没有掉落物。
- 没有随机地图。
- 没有手机触控适配。
- 敌人寻路只是直线追踪，不会智能绕墙。
- 碰撞处理是简单回退式，复杂障碍下可能不够丝滑。
- 没有存档。

## 14. 开发注意事项

### 版权

不能直接使用《元气骑士》的任何素材、音效、Logo、名称、角色、武器或 UI。

如需素材，优先选择：

- 自制
- GPT-image 生成原创素材
- Kenney CC0
- OpenGameArt，但必须逐个确认授权
- itch.io，但必须逐个确认授权

### 代码风格

当前项目适合初学者理解，代码优先清楚，不追求复杂抽象。

新增功能时建议：

- 先让功能跑起来。
- 再拆分文件。
- 不要一开始引入框架。
- 不要过早设计复杂 ECS 或大型架构。

### 验证

每次改动后至少运行：

```bash
npm run build
```

如果涉及交互体验，再运行：

```bash
npm run dev
```

并在浏览器中手动验证。

## 15. 推荐下一步任务

最推荐的下一步是：

1. 拆分 `main.ts`，把类型、碰撞、房间数据独立出去。
2. 添加冲刺/翻滚。
3. 添加掉落物。
4. 添加第二把武器。
5. 替换玩家和敌人的原创像素素材。

如果只做一个最小增强，建议先做冲刺/翻滚，因为它会显著改善手感。

