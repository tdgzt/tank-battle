/**
 * 坦克大战 - HTML5 Canvas 游戏
 * 方向键 / WASD 移动，空格 / J 射击
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');

const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const enemiesEl = document.getElementById('enemies');
const levelEl = document.getElementById('level');

// 游戏配置
const TILE_SIZE = 26;
const GRID_SIZE = 20;
const CANVAS_SIZE = TILE_SIZE * GRID_SIZE; // 520

const DIRECTIONS = {
    UP: 0,
    RIGHT: 1,
    DOWN: 2,
    LEFT: 3
};

const DIRECTION_VECTORS = [
    { x: 0, y: -1 },  // UP
    { x: 1, y: 0 },   // RIGHT
    { x: 0, y: 1 },   // DOWN
    { x: -1, y: 0 }   // LEFT
];

// 图块类型
const TILE = {
    EMPTY: 0,
    BRICK: 1,
    STEEL: 2,
    WATER: 3,
    GRASS: 4,
    BASE: 5
};

// 关卡地图 (20x20)
const LEVEL_MAP = [
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,0],
    [0,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,0],
    [0,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,1,1,0,0,2,2,0,0,0,0,2,2,0,0,1,1,0,0],
    [0,0,1,1,0,0,2,2,0,0,0,0,2,2,0,0,1,1,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,0],
    [0,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
];

// 游戏状态
let gameState = {
    running: false,
    paused: false,
    score: 0,
    lives: 3,
    level: 1,
    enemiesRemaining: 0,
    gameOver: false,
    baseDestroyed: false
};

let player = null;
let enemies = [];
let bullets = [];
let explosions = [];
let particles = [];
let map = [];
let spawnTimer = 0;
let lastTime = 0;

// 按键状态
const keys = {};

// 实体类
class Entity {
    constructor(x, y, width, height, speed, direction) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.speed = speed;
        this.direction = direction;
        this.alive = true;
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    intersects(other) {
        const a = this.getBounds();
        const b = other.getBounds();
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }

    center() {
        return {
            x: this.x + this.width / 2,
            y: this.y + this.height / 2
        };
    }
}

class Tank extends Entity {
    constructor(x, y, width, height, speed, direction, color, type) {
        super(x, y, width, height, speed, direction);
        this.color = color;
        this.type = type; // 'player' 或 'enemy'
        this.cooldown = 0;
        this.maxCooldown = 30;
        this.moving = false;
        this.invulnerable = 0;
    }

    move(dt, direction) {
        if (this.direction !== direction) {
            // 转向时对齐到网格，避免卡住
            this.alignToGrid();
            this.direction = direction;
            return;
        }

        this.moving = true;
        const vec = DIRECTION_VECTORS[direction];
        const nextX = this.x + vec.x * this.speed * dt;
        const nextY = this.y + vec.y * this.speed * dt;

        // 保存当前位置
        const oldX = this.x;
        const oldY = this.y;

        this.x = nextX;
        this.y = nextY;

        // 边界检测
        if (this.x < 0 || this.x + this.width > CANVAS_SIZE ||
            this.y < 0 || this.y + this.height > CANVAS_SIZE) {
            this.x = oldX;
            this.y = oldY;
            return;
        }

        // 碰撞检测
        if (this.checkCollision()) {
            this.x = oldX;
            this.y = oldY;
        }
    }

    alignToGrid() {
        // 对齐到 2 像素的倍数，使移动更平滑
        this.x = Math.round(this.x / 2) * 2;
        this.y = Math.round(this.y / 2) * 2;
    }

    checkCollision() {
        const bounds = this.getBounds();
        const gridX1 = Math.floor(bounds.x / TILE_SIZE);
        const gridY1 = Math.floor(bounds.y / TILE_SIZE);
        const gridX2 = Math.floor((bounds.x + bounds.width - 1) / TILE_SIZE);
        const gridY2 = Math.floor((bounds.y + bounds.height - 1) / TILE_SIZE);

        for (let gy = gridY1; gy <= gridY2; gy++) {
            for (let gx = gridX1; gx <= gridX2; gx++) {
                if (gy >= 0 && gy < GRID_SIZE && gx >= 0 && gx < GRID_SIZE) {
                    const tile = map[gy][gx];
                    if (tile === TILE.BRICK || tile === TILE.STEEL || tile === TILE.WATER || tile === TILE.BASE) {
                        return true;
                    }
                }
            }
        }

        // 与坦克碰撞
        if (player && player !== this && player.alive && this.intersects(player)) {
            return true;
        }

        for (const enemy of enemies) {
            if (enemy !== this && enemy.alive && this.intersects(enemy)) {
                return true;
            }
        }

        return false;
    }

    shoot() {
        if (this.cooldown > 0) return;

        this.cooldown = this.maxCooldown;
        const center = this.center();
        const vec = DIRECTION_VECTORS[this.direction];

        // 根据方向调整子弹发射位置
        let bx = center.x - 3;
        let by = center.y - 3;

        if (this.direction === DIRECTIONS.UP) {
            by = this.y - 6;
        } else if (this.direction === DIRECTIONS.RIGHT) {
            bx = this.x + this.width;
        } else if (this.direction === DIRECTIONS.DOWN) {
            by = this.y + this.height;
        } else {
            bx = this.x - 6;
        }

        bullets.push(new Bullet(bx, by, this.direction, this.type));
    }

    update(dt) {
        if (this.cooldown > 0) this.cooldown--;
        if (this.invulnerable > 0) this.invulnerable--;
        this.moving = false;
    }

    draw(ctx) {
        if (this.invulnerable > 0 && Math.floor(Date.now() / 50) % 2 === 0) return;

        const bounds = this.getBounds();

        // 绘制坦克主体
        ctx.fillStyle = this.color;
        ctx.fillRect(bounds.x + 2, bounds.y + 2, bounds.width - 4, bounds.height - 4);

        // 绘制履带
        ctx.fillStyle = this.type === 'player' ? '#2c3e50' : '#5a3a3a';
        const treadSize = 5;
        if (this.direction === DIRECTIONS.UP || this.direction === DIRECTIONS.DOWN) {
            ctx.fillRect(bounds.x, bounds.y, treadSize, bounds.height);
            ctx.fillRect(bounds.x + bounds.width - treadSize, bounds.y, treadSize, bounds.height);
        } else {
            ctx.fillRect(bounds.x, bounds.y, bounds.width, treadSize);
            ctx.fillRect(bounds.x, bounds.y + bounds.height - treadSize, bounds.width, treadSize);
        }

        // 绘制炮塔
        ctx.fillStyle = this.type === 'player' ? '#3498db' : '#e74c3c';
        const centerX = bounds.x + bounds.width / 2;
        const centerY = bounds.y + bounds.height / 2;
        ctx.fillRect(centerX - 6, centerY - 6, 12, 12);

        // 绘制炮管
        ctx.fillStyle = '#7f8c8d';
        const barrelWidth = 6;
        const barrelLength = 14;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(this.direction * Math.PI / 2);
        ctx.fillRect(-barrelWidth / 2, -barrelLength - 6, barrelWidth, barrelLength);
        ctx.restore();
    }
}

class Bullet extends Entity {
    constructor(x, y, direction, owner) {
        const speed = 7;
        super(x, y, 6, 6, speed, direction);
        this.owner = owner;
        this.life = 120;
    }

    update() {
        const vec = DIRECTION_VECTORS[this.direction];
        this.x += vec.x * this.speed;
        this.y += vec.y * this.speed;
        this.life--;

        if (this.life <= 0) {
            this.alive = false;
            return;
        }

        // 边界检测
        if (this.x < 0 || this.x + this.width > CANVAS_SIZE ||
            this.y < 0 || this.y + this.height > CANVAS_SIZE) {
            this.alive = false;
            createExplosion(this.x + 3, this.y + 3, 'small');
            return;
        }

        // 地图碰撞
        const gridX1 = Math.floor(this.x / TILE_SIZE);
        const gridY1 = Math.floor(this.y / TILE_SIZE);
        const gridX2 = Math.floor((this.x + this.width - 1) / TILE_SIZE);
        const gridY2 = Math.floor((this.y + this.height - 1) / TILE_SIZE);

        for (let gy = gridY1; gy <= gridY2; gy++) {
            for (let gx = gridX1; gx <= gridX2; gx++) {
                if (gy >= 0 && gy < GRID_SIZE && gx >= 0 && gx < GRID_SIZE) {
                    const tile = map[gy][gx];
                    if (tile === TILE.BRICK) {
                        map[gy][gx] = TILE.EMPTY;
                        this.alive = false;
                        createExplosion(gx * TILE_SIZE + TILE_SIZE / 2, gy * TILE_SIZE + TILE_SIZE / 2, 'small');
                        return;
                    } else if (tile === TILE.STEEL) {
                        this.alive = false;
                        createExplosion(this.x + 3, this.y + 3, 'small');
                        return;
                    } else if (tile === TILE.BASE) {
                        map[gy][gx] = TILE.EMPTY;
                        this.alive = false;
                        gameState.baseDestroyed = true;
                        createExplosion(gx * TILE_SIZE + TILE_SIZE / 2, gy * TILE_SIZE + TILE_SIZE / 2, 'large');
                        endGame(false);
                        return;
                    }
                }
            }
        }

        // 坦克碰撞
        if (this.owner === 'enemy') {
            if (player && player.alive && this.intersects(player)) {
                if (player.invulnerable === 0) {
                    this.alive = false;
                    playerHit();
                    createExplosion(player.x + player.width / 2, player.y + player.height / 2, 'medium');
                }
            }
        } else {
            for (const enemy of enemies) {
                if (enemy.alive && this.intersects(enemy)) {
                    this.alive = false;
                    enemy.alive = false;
                    gameState.score += 100;
                    gameState.enemiesRemaining = Math.max(0, gameState.enemiesRemaining - 1);
                    createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 'medium');
                    break;
                }
            }
        }

        // 子弹相撞
        for (const other of bullets) {
            if (other !== this && other.alive && this.intersects(other)) {
                this.alive = false;
                other.alive = false;
                createExplosion(this.x + 3, this.y + 3, 'small');
                break;
            }
        }
    }

    draw(ctx) {
        ctx.fillStyle = this.owner === 'player' ? '#f1c40f' : '#ff6b6b';
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // 发光效果
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 8;
        ctx.fillRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);
        ctx.shadowBlur = 0;
    }
}

class Explosion {
    constructor(x, y, size) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.life = size === 'large' ? 40 : size === 'medium' ? 30 : 15;
        this.maxLife = this.life;
        this.radius = size === 'large' ? 40 : size === 'medium' ? 25 : 12;
    }

    update() {
        this.life--;
        if (this.life <= 0) this.alive = false;
    }

    draw(ctx) {
        const progress = 1 - this.life / this.maxLife;
        const currentRadius = this.radius * (0.3 + 0.7 * progress);
        const alpha = 1 - progress;

        ctx.save();
        ctx.globalAlpha = alpha;

        // 外圈
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#ff6b35';
        ctx.fill();

        // 内圈
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd93d';
        ctx.fill();

        // 核心
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();

        ctx.restore();
    }
}

// 工具函数
function createExplosion(x, y, size) {
    explosions.push(new Explosion(x, y, size));
}

function deepCopyMap(source) {
    return source.map(row => [...row]);
}

function initLevel() {
    map = deepCopyMap(LEVEL_MAP);
    bullets = [];
    explosions = [];
    particles = [];

    // 创建玩家坦克
    player = new Tank(
        CANVAS_SIZE / 2 - 13,
        CANVAS_SIZE - 60,
        24, 24, 2.5, DIRECTIONS.UP, '#4ecdc4', 'player'
    );

    // 创建敌人
    enemies = [];
    gameState.enemiesRemaining = 5 + gameState.level * 2;
    spawnTimer = 0;
}

function spawnEnemy() {
    if (gameState.enemiesRemaining <= 0 || enemies.length >= 4) return;

    const spawnPoints = [0, CANVAS_SIZE / 2 - 13, CANVAS_SIZE - 26];
    const x = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
    const y = 0;

    const enemy = new Tank(x, y, 24, 24, 1.2 + gameState.level * 0.1, DIRECTIONS.DOWN, '#e74c3c', 'enemy');

    // 检查是否与现有坦克重叠
    let overlap = false;
    for (const e of enemies) {
        if (enemy.intersects(e)) {
            overlap = true;
            break;
        }
    }
    if (player && enemy.intersects(player)) overlap = true;

    if (!overlap) {
        enemies.push(enemy);
    }
}

function updateEnemyAI(enemy) {
    if (Math.random() < 0.02) {
        enemy.direction = Math.floor(Math.random() * 4);
    }

    const oldDirection = enemy.direction;
    enemy.move(1, enemy.direction);

    // 如果卡住，随机换方向
    if (!enemy.moving || Math.random() < 0.015) {
        const directions = [DIRECTIONS.UP, DIRECTIONS.RIGHT, DIRECTIONS.DOWN, DIRECTIONS.LEFT];
        enemy.direction = directions[Math.floor(Math.random() * directions.length)];
    }

    // 射击
    if (Math.random() < 0.015 + gameState.level * 0.005) {
        enemy.shoot();
    }
}

function playerHit() {
    gameState.lives--;
    if (gameState.lives <= 0) {
        player.alive = false;
        createExplosion(player.x + player.width / 2, player.y + player.height / 2, 'large');
        endGame(false);
    } else {
        // 玩家重生
        player.x = CANVAS_SIZE / 2 - 13;
        player.y = CANVAS_SIZE - 60;
        player.direction = DIRECTIONS.UP;
        player.invulnerable = 120;
    }
}

function endGame(victory) {
    gameState.running = false;
    gameState.gameOver = true;

    setTimeout(() => {
        overlayTitle.textContent = victory ? '🎉 胜利！' : '💥 游戏结束';
        overlayText.textContent = `最终得分: ${gameState.score} | 按 Enter 重新开始`;
        overlay.classList.remove('hidden');
    }, 1000);
}

function checkVictory() {
    if (gameState.enemiesRemaining === 0 && enemies.length === 0) {
        gameState.level++;
        setTimeout(() => {
            initLevel();
        }, 1000);
    }
}

function updateUI() {
    scoreEl.textContent = gameState.score;
    livesEl.textContent = gameState.lives;
    enemiesEl.textContent = gameState.enemiesRemaining;
    levelEl.textContent = gameState.level;
}

function update() {
    if (!gameState.running || gameState.paused || gameState.gameOver) return;

    // 玩家控制
    if (player && player.alive) {
        let moved = false;
        if (keys['ArrowUp'] || keys['w'] || keys['W']) {
            player.move(1, DIRECTIONS.UP);
            moved = true;
        } else if (keys['ArrowDown'] || keys['s'] || keys['S']) {
            player.move(1, DIRECTIONS.DOWN);
            moved = true;
        } else if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
            player.move(1, DIRECTIONS.LEFT);
            moved = true;
        } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
            player.move(1, DIRECTIONS.RIGHT);
            moved = true;
        }

        if (!moved) player.moving = false;

        if (keys[' '] || keys['j'] || keys['J']) {
            player.shoot();
        }
    }

    if (player) player.update();

    // 生成敌人
    spawnTimer++;
    if (spawnTimer > 120) {
        spawnEnemy();
        spawnTimer = 0;
    }

    // 更新敌人
    for (const enemy of enemies) {
        if (enemy.alive) {
            updateEnemyAI(enemy);
            enemy.update();
        }
    }

    // 移除死亡敌人
    enemies = enemies.filter(e => e.alive);

    // 更新子弹
    for (const bullet of bullets) {
        if (bullet.alive) bullet.update();
    }
    bullets = bullets.filter(b => b.alive);

    // 更新爆炸
    for (const exp of explosions) {
        if (exp.alive) exp.update();
    }
    explosions = explosions.filter(e => e.alive);

    checkVictory();
    updateUI();
}

function drawMap() {
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const tile = map[y][x];
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;

            switch (tile) {
                case TILE.BRICK:
                    drawBrick(ctx, px, py);
                    break;
                case TILE.STEEL:
                    drawSteel(ctx, px, py);
                    break;
                case TILE.WATER:
                    drawWater(ctx, px, py);
                    break;
                case TILE.GRASS:
                    drawGrass(ctx, px, py);
                    break;
                case TILE.BASE:
                    drawBase(ctx, px, py);
                    break;
            }
        }
    }
}

function drawBrick(ctx, x, y) {
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);

    ctx.fillStyle = '#a0522d';
    const bricks = [
        { x: 2, y: 2, w: 10, h: 10 },
        { x: 14, y: 2, w: 10, h: 10 },
        { x: 2, y: 14, w: 10, h: 10 },
        { x: 14, y: 14, w: 10, h: 10 }
    ];
    for (const b of bricks) {
        ctx.fillRect(x + b.x, y + b.y, b.w, b.h);
        ctx.strokeStyle = '#5d3a1a';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + b.x, y + b.y, b.w, b.h);
    }
}

function drawSteel(ctx, x, y) {
    ctx.fillStyle = '#7f8c8d';
    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);

    ctx.fillStyle = '#95a5a6';
    ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);

    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
}

function drawWater(ctx, x, y) {
    ctx.fillStyle = '#3498db';
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    ctx.fillStyle = '#5dade2';
    ctx.beginPath();
    ctx.arc(x + 8, y + 8, 4, 0, Math.PI * 2);
    ctx.arc(x + 18, y + 18, 5, 0, Math.PI * 2);
    ctx.fill();
}

function drawGrass(ctx, x, y) {
    ctx.fillStyle = '#27ae60';
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    ctx.fillStyle = '#2ecc71';
    for (let i = 0; i < 4; i++) {
        const gx = x + 4 + (i % 2) * 12;
        const gy = y + 4 + Math.floor(i / 2) * 12;
        ctx.beginPath();
        ctx.arc(gx + 3, gy + 3, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawBase(ctx, x, y) {
    // 基地背景
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

    // 鹰徽
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    ctx.moveTo(x + TILE_SIZE / 2, y + 6);
    ctx.lineTo(x + TILE_SIZE - 6, y + TILE_SIZE - 6);
    ctx.lineTo(x + 6, y + TILE_SIZE - 6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function draw() {
    // 清空画布
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 绘制网格背景
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * TILE_SIZE, 0);
        ctx.lineTo(i * TILE_SIZE, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * TILE_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * TILE_SIZE);
        ctx.stroke();
    }

    drawMap();

    if (player && player.alive) player.draw(ctx);

    for (const enemy of enemies) {
        if (enemy.alive) enemy.draw(ctx);
    }

    for (const bullet of bullets) {
        if (bullet.alive) bullet.draw(ctx);
    }

    for (const exp of explosions) {
        if (exp.alive) exp.draw(ctx);
    }
}

function gameLoop(timestamp) {
    const dt = timestamp - lastTime;
    lastTime = timestamp;

    update();
    draw();

    requestAnimationFrame(gameLoop);
}

function startGame() {
    gameState = {
        running: true,
        paused: false,
        score: 0,
        lives: 3,
        level: 1,
        enemiesRemaining: 0,
        gameOver: false,
        baseDestroyed: false
    };

    initLevel();
    overlay.classList.add('hidden');
    updateUI();
}

// 事件监听
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;

    if (e.key === 'Enter') {
        if (!gameState.running || gameState.gameOver) {
            startGame();
        }
    }

    if (e.key === 'p' || e.key === 'P') {
        if (gameState.running && !gameState.gameOver) {
            gameState.paused = !gameState.paused;
            if (gameState.paused) {
                overlayTitle.textContent = '⏸️ 暂停';
                overlayText.textContent = '按 P 继续游戏';
                overlay.classList.remove('hidden');
            } else {
                overlay.classList.add('hidden');
            }
        }
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// 触摸控制支持
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;

    // 双击射击
    if (e.touches.length > 1) {
        if (player && player.alive) player.shoot();
    }
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length > 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    // 重置方向
    keys['ArrowUp'] = false;
    keys['ArrowDown'] = false;
    keys['ArrowLeft'] = false;
    keys['ArrowRight'] = false;

    if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 20) keys['ArrowRight'] = true;
        else if (dx < -20) keys['ArrowLeft'] = true;
    } else {
        if (dy > 20) keys['ArrowDown'] = true;
        else if (dy < -20) keys['ArrowUp'] = true;
    }
});

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    keys['ArrowUp'] = false;
    keys['ArrowDown'] = false;
    keys['ArrowLeft'] = false;
    keys['ArrowRight'] = false;

    // 轻触射击
    if (e.changedTouches.length > 0) {
        const touch = e.changedTouches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
            if (player && player.alive) player.shoot();
        }
    }
});

// 初始化
initLevel();
draw();
requestAnimationFrame(gameLoop);
