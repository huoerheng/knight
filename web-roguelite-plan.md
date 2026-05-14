# 网页版俯视角地牢射击游戏可实现规划书

> 目标：做一款受《元气骑士》启发、但美术与内容完全原创的网页版俯视角房间制 Roguelite 射击游戏原型。  
> 技术基础：你已有 Git、VS Code、Node.js v24.14.1、npm v11.11.0。  
> 第一阶段目标：完成一个可在浏览器运行的 3 房间关卡 Demo。

## 1. 项目定位

本项目不直接复刻《元气骑士》的角色、武器、怪物、UI、音效、地图或商标，而是实现类似玩法结构：

- 俯视角移动
- 房间制地牢
- 鼠标瞄准射击
- 敌人追踪与攻击
- 清怪开门
- Boss 房
- 胜利/失败流程
- 后续可扩展武器、技能、掉落、随机地图

推荐项目名：

```text
Dungeon Spark
```

也可以暂定为：

```text
knight-web
```

## 2. 技术选型

### 推荐方案：Vite + TypeScript + Canvas

使用：

- Vite：启动本地网页开发服务器，速度快，配置少。
- TypeScript：比纯 JavaScript 更适合后续扩展，能提前发现很多拼写和类型错误。
- HTML5 Canvas：实现 2D 游戏画面。
- 原生浏览器 API：处理键盘、鼠标、音频、图片加载。

不使用：

- Godot
- Unity
- Phaser
- PixiJS
- React
- 大型 UI 框架

原因：

1. 你已经有 Node.js 和 npm，Vite 安装和启动都很轻。
2. Canvas 足够完成第一版地牢射击游戏。
3. TypeScript 能帮助新手减少低级错误。
4. 不引入游戏框架，便于你理解游戏循环、碰撞、子弹、敌人 AI 的底层逻辑。

### 可选备选方案：Phaser

Phaser 是成熟的网页 2D 游戏框架，适合后续做更复杂的游戏。如果第一版原生 Canvas 做完后，你想继续扩大项目，可以考虑迁移到 Phaser。

第一版不建议直接使用 Phaser，因为它会多出一套框架概念，新手容易同时学游戏逻辑和框架 API，压力较大。

## 3. 你需要做的前置工作

### 必须准备

1. 用 VS Code 打开项目目录：

```text
D:\knight
```

2. 确认 Node.js 和 npm 可用：

```bash
node -v
npm -v
```

你当前版本：

```text
Node.js v24.14.1
npm 11.11.0
```

3. 准备浏览器：

- Chrome
- Edge

任选一个即可。

4. 使用 Git 保存进度：

```bash
git status
git add .
git commit -m "Add web roguelite plan"
```

### 可选准备

1. VS Code 插件：

- ESLint
- Prettier

这些不是必须，但后续能让代码更整洁。

2. 素材收集表：

建议新建一个表格或 Markdown 文件记录素材来源、作者、授权、下载地址。

## 4. 项目初始化方案

推荐使用 Vite 创建项目：

```bash
npm create vite@latest knight-web -- --template vanilla-ts
cd knight-web
npm install
npm run dev
```

启动后浏览器访问类似地址：

```text
http://localhost:5173
```

第一版项目目录建议：

```text
knight-web/
  index.html
  package.json
  tsconfig.json
  src/
    main.ts
    style.css
    core/
      Game.ts
      Input.ts
      Renderer.ts
      Collision.ts
    entities/
      Player.ts
      Enemy.ts
      Boss.ts
      Bullet.ts
      Door.ts
      Pickup.ts
    systems/
      WeaponSystem.ts
      EnemySystem.ts
      RoomSystem.ts
      HudSystem.ts
      AudioSystem.ts
    data/
      rooms.ts
      weapons.ts
      enemies.ts
    assets/
      images/
      audio/
```

如果你想更简单，第一天可以只保留：

```text
knight-web/
  index.html
  package.json
  src/
    main.ts
    style.css
```

等代码变多后再拆文件。

## 5. 最小可运行 Demo 范围

第一版不要做太大。建议范围如下：

### 玩家

- WASD 移动
- 鼠标瞄准
- 鼠标左键射击
- 生命值
- 受伤无敌时间
- 死亡后显示失败界面

### 武器

- 1 把基础手枪
- 固定射速
- 固定子弹速度
- 子弹命中敌人后消失

### 敌人

- 普通近战怪：追踪玩家，碰撞造成伤害
- 远程怪：保持距离，间隔发射子弹
- Boss：血量高，周期性发射散弹

### 关卡

- 房间 1：教学房，2 个近战怪
- 房间 2：混合房，2 个近战怪 + 1 个远程怪
- 房间 3：Boss 房

### 流程

```text
开始游戏 -> 房间 1 -> 清怪开门 -> 房间 2 -> 清怪开门 -> Boss 房 -> 胜利
```

## 6. 核心功能拆解

### 6.1 游戏循环

游戏循环负责三件事：

1. 读取输入
2. 更新世界
3. 绘制画面

伪代码：

```ts
function loop(time: number) {
  update(time);
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
```

验收标准：

- 页面打开后画面持续刷新。
- 玩家、敌人、子弹都能随时间更新。

### 6.2 输入系统

需要记录：

- 哪些键正在按下
- 鼠标当前位置
- 鼠标左键是否按下

输入映射：

```text
W：上
A：左
S：下
D：右
鼠标移动：瞄准方向
鼠标左键：射击
R：重新开始
Esc：暂停
```

验收标准：

- WASD 能控制移动。
- 鼠标方向能影响射击方向。
- 暂停后游戏更新停止。

### 6.3 玩家移动

玩家数据：

```ts
type Player = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  hp: number;
  maxHp: number;
  invincibleTime: number;
};
```

移动规则：

- WASD 组合成方向向量。
- 斜向移动需要归一化，避免斜着跑更快。
- 玩家不能穿墙。
- 玩家不能走出房间边界。

验收标准：

- 八方向移动顺畅。
- 斜向速度正常。
- 撞墙后不会穿透。

### 6.4 房间和墙体

第一版用矩形墙体即可：

```ts
type Wall = {
  x: number;
  y: number;
  w: number;
  h: number;
};
```

每个房间包含：

```ts
type Room = {
  id: number;
  walls: Wall[];
  enemySpawns: EnemySpawn[];
  door: Door;
  isBossRoom?: boolean;
};
```

验收标准：

- 每个房间有墙。
- 玩家和敌人不能穿墙。
- 清怪前门关闭，清怪后门打开。

### 6.5 子弹系统

子弹数据：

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
};
```

规则：

- 玩家子弹伤害敌人。
- 敌人子弹伤害玩家。
- 子弹碰墙消失。
- 子弹生命时间结束后消失。

验收标准：

- 玩家能朝鼠标方向射击。
- 子弹能打中敌人。
- 敌人子弹能打中玩家。

### 6.6 敌人 AI

普通近战怪：

```text
寻找玩家 -> 朝玩家移动 -> 碰到玩家造成伤害
```

远程怪：

```text
寻找玩家 -> 保持距离 -> 间隔射击
```

Boss：

```text
缓慢追踪玩家 -> 每隔数秒发射一圈子弹 -> 血量归零后胜利
```

验收标准：

- 普通怪会追玩家。
- 远程怪会发射子弹。
- Boss 有独立血条。

### 6.7 碰撞检测

第一版只需要三类碰撞：

1. 圆形和圆形：玩家、敌人、子弹。
2. 圆形和矩形：玩家/敌人/子弹与墙。
3. 圆形和门区域：玩家进入下一房间。

验收标准：

- 子弹命中准确。
- 玩家撞墙稳定。
- 进入门时切房间。

### 6.8 UI

Canvas 直接绘制 UI：

- 玩家血条
- 当前房间编号
- 剩余敌人数量
- Boss 血条
- 暂停文字
- 胜利/失败文字

验收标准：

- 玩家血量变化可见。
- Boss 血量变化可见。
- 胜利和失败状态明确。

## 7. 阶段开发计划

### 第 1 阶段：项目启动

目标：网页能运行，Canvas 能显示。

任务：

1. 创建 Vite 项目。
2. 删除默认示例代码。
3. 创建全屏或固定比例 Canvas。
4. 实现 `requestAnimationFrame` 游戏循环。
5. 绘制背景和一个玩家圆形。

验收：

- `npm run dev` 可以启动。
- 浏览器能看到游戏画面。

### 第 2 阶段：玩家移动

目标：玩家能在房间里移动。

任务：

1. 监听键盘输入。
2. 实现 WASD 移动。
3. 实现斜向移动速度修正。
4. 限制玩家不出边界。

验收：

- 玩家移动顺滑。
- 不会离开画布。

### 第 3 阶段：鼠标瞄准和射击

目标：玩家可以射击。

任务：

1. 记录鼠标位置。
2. 鼠标左键生成子弹。
3. 子弹朝鼠标方向移动。
4. 子弹超出边界后删除。
5. 添加射击冷却。

验收：

- 点哪里打哪里。
- 不能无限瞬间连发。

### 第 4 阶段：敌人和伤害

目标：敌人能被击败，玩家会受伤。

任务：

1. 创建敌人数组。
2. 敌人追踪玩家。
3. 子弹命中敌人扣血。
4. 敌人死亡后移除。
5. 敌人碰到玩家扣血。
6. 加玩家受伤无敌时间。

验收：

- 能击杀敌人。
- 玩家会掉血。
- 玩家死亡后游戏结束。

### 第 5 阶段：房间系统

目标：清怪后进入下一房间。

任务：

1. 定义房间数据。
2. 当前房间加载敌人。
3. 清空敌人后开门。
4. 玩家进入门后切换房间。
5. 重置玩家位置。

验收：

- 至少 2 个房间可以连续游玩。

### 第 6 阶段：Boss 房

目标：完成一个可通关关卡。

任务：

1. 添加 Boss。
2. Boss 有高血量。
3. Boss 周期性发射散弹。
4. Boss 死亡后显示胜利。

验收：

- 玩家能从第一房间一路打到 Boss。
- 击败 Boss 后显示 Victory。

### 第 7 阶段：界面和手感

目标：让游戏更像完整作品。

任务：

1. 加开始界面。
2. 加暂停界面。
3. 加失败重开。
4. 加击中反馈。
5. 加屏幕轻微震动。
6. 加基础音效。

验收：

- 游戏有完整开始、游玩、失败、胜利流程。

### 第 8 阶段：素材替换

目标：从几何图形过渡到原创美术。

任务：

1. 替换玩家图片。
2. 替换敌人图片。
3. 替换 Boss 图片。
4. 替换地面、墙体、门。
5. 添加射击、受伤、死亡、开门音效。

验收：

- 游戏不再只是圆形和矩形。
- 素材风格统一。

## 8. 素材获取方案

### 原型阶段

直接使用几何图形：

- 玩家：蓝色圆
- 敌人：红色圆
- Boss：紫色大圆
- 子弹：黄色小圆
- 墙体：深灰色矩形
- 地面：浅灰色背景

优点：

- 无版权问题。
- 不影响功能开发。
- 改动成本低。

### 素材阶段

可以使用：

- Kenney：很多 CC0 资源，适合原型和商业项目。
- OpenGameArt：资源多，但要逐个检查授权。
- itch.io：美术质量高，但要看每个素材包的 License。
- GPT-image：生成原创素材，适合统一风格。

### 版权注意

不要使用：

- 《元气骑士》截图
- 《元气骑士》角色图
- 《元气骑士》武器图标
- 《元气骑士》音效
- 《元气骑士》UI
- 凉屋游戏相关商标或 Logo

## 9. GPT-image 生图提示词

### 玩家角色

```text
top-down pixel art hero sprite sheet, original character design, 32x32, idle walk attack frames, sci-fi fantasy dungeon adventurer, readable silhouette, transparent background, game asset, not based on any existing game
```

### 普通敌人

```text
top-down pixel art dungeon enemy sprite sheet, original monster design, 32x32, idle walk hurt frames, transparent background, readable silhouette, game asset, not based on any existing game
```

### Boss

```text
top-down pixel art boss monster sprite sheet, original design, 64x64, idle attack hurt frames, fantasy sci-fi dungeon theme, transparent background, readable silhouette, game asset
```

### 地牢 Tileset

```text
top-down pixel art dungeon tileset, original design, 16x16 tiles, floor wall door chest props, fantasy sci-fi ruins, seamless tiles, transparent background, game asset
```

## 10. 初学者学习路线

建议学习顺序：

1. HTML 基础：了解页面结构。
2. CSS 基础：了解页面样式。
3. JavaScript 基础：变量、函数、数组、对象、条件、循环。
4. TypeScript 基础：类型、接口、简单类型别名。
5. Canvas 基础：画圆、画矩形、画文字、清屏。
6. 游戏循环：更新和绘制分离。
7. 碰撞检测：圆形碰撞、矩形碰撞。
8. 简单 AI：朝玩家移动。
9. 数据驱动：用对象描述武器、敌人、房间。

不要一开始学习太多框架。先把 Demo 做出来。

## 11. 预计时间安排

如果每天学习和开发 2 到 4 小时：

| 天数 | 目标 |
|---|---|
| 第 1 天 | 项目初始化、Canvas、游戏循环 |
| 第 2 天 | 玩家移动、鼠标输入 |
| 第 3 天 | 子弹、射击冷却 |
| 第 4 天 | 敌人追踪、伤害、死亡 |
| 第 5 天 | 玩家血量、失败重开、UI |
| 第 6 天 | 房间切换、清怪开门 |
| 第 7 天 | Boss、胜利流程 |
| 第 8 天 | 音效、开始菜单、暂停 |
| 第 9-10 天 | 素材替换、打磨手感 |

第一版 7 到 10 天可以完成。

## 12. 可运行版本验收清单

完成后应满足：

- 运行 `npm run dev` 能启动游戏。
- 浏览器打开后有开始界面。
- 点击开始后进入房间 1。
- WASD 可以移动。
- 鼠标可以瞄准。
- 鼠标左键可以射击。
- 子弹可以击杀敌人。
- 敌人可以伤害玩家。
- 玩家死亡后显示失败界面。
- 清空房间后门打开。
- 玩家进入门后切换房间。
- 最后房间有 Boss。
- 击败 Boss 后显示胜利界面。

## 13. 后续扩展路线

第一版完成后，可以按这个顺序扩展：

1. 冲刺/翻滚
2. 第二把武器
3. 武器切换
4. 近战攻击
5. 金币掉落
6. 血瓶掉落
7. 宝箱
8. 商店
9. 多种敌人
10. 随机房间
11. 随机奖励
12. 角色技能
13. 存档
14. 手机触屏适配

## 14. 风险和控制

### 风险 1：功能做太多

控制方式：

第一版只做 3 个房间、1 把枪、2 种小怪、1 个 Boss。

### 风险 2：素材拖慢进度

控制方式：

先用几何图形完成玩法，再替换素材。

### 风险 3：代码越来越乱

控制方式：

当 `main.ts` 超过 300 行时，再拆分成多个文件。

### 风险 4：新手被 TypeScript 卡住

控制方式：

第一版类型写简单，不追求复杂架构。需要时可以临时使用普通对象。

## 15. 推荐第一步

建议下一步直接创建 Vite 项目：

```bash
npm create vite@latest knight-web -- --template vanilla-ts
cd knight-web
npm install
npm run dev
```

然后先实现：

1. Canvas 显示。
2. 玩家圆形。
3. WASD 移动。
4. 鼠标射击。

这四件事完成后，游戏就从“计划”变成“能玩一点的东西”了。

