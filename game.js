const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Game settings
canvas.width = 800;
canvas.height = 500;

// Colors
const COLORS = {
    bg: '#0f0f23',
    player: '#e94560',
    platform: '#16213e',
    platformTop: '#1a1a3e',
    coin: '#ffd700',
    goal: '#00ff88',
    spike: '#ff4757',
    particle: '#e94560'
};

// Game state
let currentLevel = 0;
let coins = 0;
let particles = [];
let gameRunning = true;
let levelComplete = false;

// Player
const player = {
    x: 50,
    y: 400,
    width: 30,
    height: 35,
    vx: 0,
    vy: 0,
    speed: 5,
    jumpForce: -14,
    gravity: 0.6,
    grounded: false,
    facing: 1
};

// Input handling
const keys = {};
document.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) {
        e.preventDefault();
    }
});
document.addEventListener('keyup', e => keys[e.code] = false);

// Level data
const levels = [
    {
        platforms: [
            { x: 0, y: 470, w: 800, h: 30 },
            { x: 200, y: 390, w: 120, h: 20 },
            { x: 400, y: 320, w: 120, h: 20 },
            { x: 250, y: 250, w: 100, h: 20 },
            { x: 500, y: 200, w: 150, h: 20 },
            { x: 680, y: 280, w: 120, h: 20 }
        ],
        coins: [
            { x: 250, y: 360 },
            { x: 450, y: 290 },
            { x: 290, y: 220 },
            { x: 560, y: 170 }
        ],
        goal: { x: 720, y: 230, w: 40, h: 50 },
        spawn: { x: 50, y: 400 }
    },
    {
        platforms: [
            { x: 0, y: 470, w: 150, h: 30 },
            { x: 200, y: 420, w: 80, h: 20 },
            { x: 320, y: 360, w: 80, h: 20 },
            { x: 200, y: 300, w: 80, h: 20 },
            { x: 350, y: 250, w: 100, h: 20 },
            { x: 500, y: 320, w: 80, h: 20 },
            { x: 620, y: 250, w: 80, h: 20 },
            { x: 700, y: 470, w: 100, h: 30 },
            { x: 500, y: 180, w: 100, h: 20 }
        ],
        coins: [
            { x: 230, y: 390 },
            { x: 350, y: 330 },
            { x: 230, y: 270 },
            { x: 530, y: 150 },
            { x: 640, y: 220 }
        ],
        goal: { x: 530, y: 130, w: 40, h: 50 },
        spawn: { x: 50, y: 400 }
    },
    {
        platforms: [
            { x: 0, y: 470, w: 100, h: 30 },
            { x: 150, y: 400, w: 60, h: 20 },
            { x: 260, y: 340, w: 60, h: 20 },
            { x: 150, y: 280, w: 60, h: 20 },
            { x: 280, y: 220, w: 80, h: 20 },
            { x: 420, y: 280, w: 60, h: 20 },
            { x: 540, y: 220, w: 60, h: 20 },
            { x: 660, y: 160, w: 60, h: 20 },
            { x: 540, y: 100, w: 100, h: 20 },
            { x: 400, y: 470, w: 400, h: 30 }
        ],
        spikes: [
            { x: 180, y: 455, w: 80, h: 15 }
        ],
        coins: [
            { x: 170, y: 370 },
            { x: 280, y: 310 },
            { x: 170, y: 250 },
            { x: 310, y: 190 },
            { x: 440, y: 250 },
            { x: 680, y: 130 },
            { x: 580, y: 70 }
        ],
        goal: { x: 580, y: 50, w: 40, h: 50 },
        spawn: { x: 50, y: 400 }
    }
];

// Particle system
function createParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8 - 3,
            life: 1,
            color,
            size: Math.random() * 4 + 2
        });
    }
}

function updateParticles() {
    particles = particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.life -= 0.03;
        return p.life > 0;
    });
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;
}

// Level management
function loadLevel(index) {
    if (index >= levels.length) {
        showMessage('You Win!', `All ${levels.length} levels complete! Coins: ${coins}`, 'Play Again');
        currentLevel = 0;
        gameRunning = false;
        return;
    }

    const level = levels[index];
    player.x = level.spawn.x;
    player.y = level.spawn.y;
    player.vx = 0;
    player.vy = 0;
    document.getElementById('level').textContent = index + 1;
    levelComplete = false;
    gameRunning = true;
}

function showMessage(title, subtitle, buttonText) {
    const msg = document.getElementById('message');
    msg.innerHTML = `<div>${title}</div><p>${subtitle}</p><button onclick="hideMessage()">${buttonText}</button>`;
    msg.classList.remove('hidden');
}

function hideMessage() {
    document.getElementById('message').classList.add('hidden');
    coins = 0;
    document.getElementById('coins').textContent = coins;
    loadLevel(currentLevel);
}

// Collision detection
function rectCollision(a, b) {
    return a.x < b.x + b.w &&
           a.x + a.width > b.x &&
           a.y < b.y + b.h &&
           a.y + a.height > b.y;
}

// Update game
function update() {
    if (!gameRunning) return;

    const level = levels[currentLevel];

    // Input
    if (keys['ArrowLeft'] || keys['KeyA']) {
        player.vx = -player.speed;
        player.facing = -1;
    } else if (keys['ArrowRight'] || keys['KeyD']) {
        player.vx = player.speed;
        player.facing = 1;
    } else {
        player.vx *= 0.8;
    }

    if ((keys['Space'] || keys['ArrowUp'] || keys['KeyW']) && player.grounded) {
        player.vy = player.jumpForce;
        player.grounded = false;
        createParticles(player.x + player.width/2, player.y + player.height, COLORS.particle, 5);
    }

    // Physics
    player.vy += player.gravity;
    player.x += player.vx;
    player.y += player.vy;

    // Platform collision
    player.grounded = false;
    for (const plat of level.platforms) {
        if (rectCollision(player, { x: plat.x, y: plat.y, w: plat.w, h: plat.h })) {
            // Landing on top
            if (player.vy > 0 && player.y + player.height - player.vy <= plat.y + 5) {
                player.y = plat.y - player.height;
                player.vy = 0;
                player.grounded = true;
            }
            // Hitting from below
            else if (player.vy < 0 && player.y - player.vy >= plat.y + plat.h - 5) {
                player.y = plat.y + plat.h;
                player.vy = 0;
            }
            // Hitting from sides
            else {
                if (player.vx > 0) player.x = plat.x - player.width;
                else if (player.vx < 0) player.x = plat.x + plat.w;
                player.vx = 0;
            }
        }
    }

    // Spike collision
    if (level.spikes) {
        for (const spike of level.spikes) {
            if (rectCollision(player, spike)) {
                createParticles(player.x + player.width/2, player.y + player.height/2, COLORS.spike, 20);
                loadLevel(currentLevel);
                return;
            }
        }
    }

    // Coin collection
    level.coins = level.coins.filter(coin => {
        const coinRect = { x: coin.x - 10, y: coin.y - 10, w: 20, h: 20 };
        if (rectCollision(player, coinRect)) {
            coins++;
            document.getElementById('coins').textContent = coins;
            createParticles(coin.x, coin.y, COLORS.coin, 8);
            return false;
        }
        return true;
    });

    // Goal check
    if (rectCollision(player, level.goal)) {
        levelComplete = true;
        createParticles(player.x + player.width/2, player.y + player.height/2, COLORS.goal, 30);
        currentLevel++;
        setTimeout(() => loadLevel(currentLevel), 500);
        gameRunning = false;
    }

    // Fall off screen
    if (player.y > canvas.height + 50) {
        createParticles(player.x + player.width/2, canvas.height - 20, COLORS.spike, 15);
        loadLevel(currentLevel);
    }

    // Boundary
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

    updateParticles();
}

// Draw game
function draw() {
    // Clear
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const level = levels[currentLevel];
    if (!level) return;

    // Platforms
    for (const plat of level.platforms) {
        ctx.fillStyle = COLORS.platform;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = COLORS.platformTop;
        ctx.fillRect(plat.x, plat.y, plat.w, 4);
    }

    // Spikes
    if (level.spikes) {
        ctx.fillStyle = COLORS.spike;
        for (const spike of level.spikes) {
            const count = Math.floor(spike.w / 15);
            for (let i = 0; i < count; i++) {
                ctx.beginPath();
                ctx.moveTo(spike.x + i * 15, spike.y + spike.h);
                ctx.lineTo(spike.x + i * 15 + 7.5, spike.y);
                ctx.lineTo(spike.x + i * 15 + 15, spike.y + spike.h);
                ctx.fill();
            }
        }
    }

    // Coins
    ctx.fillStyle = COLORS.coin;
    for (const coin of level.coins) {
        ctx.beginPath();
        ctx.arc(coin.x, coin.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffed4a';
        ctx.beginPath();
        ctx.arc(coin.x - 2, coin.y - 2, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLORS.coin;
    }

    // Goal
    ctx.fillStyle = COLORS.goal;
    ctx.fillRect(level.goal.x, level.goal.y, level.goal.w, level.goal.h);
    ctx.fillStyle = '#00cc6a';
    ctx.fillRect(level.goal.x + 5, level.goal.y + 5, level.goal.w - 10, 10);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px Courier New';
    ctx.fillText('EXIT', level.goal.x + 5, level.goal.y + 32);

    // Player
    ctx.fillStyle = COLORS.player;
    ctx.fillRect(player.x, player.y, player.width, player.height);

    // Player face
    ctx.fillStyle = '#fff';
    const eyeX = player.facing > 0 ? player.x + 18 : player.x + 8;
    ctx.fillRect(eyeX, player.y + 8, 6, 6);
    ctx.fillRect(player.x + 8, player.y + 20, 14, 3);

    // Particles
    drawParticles();
}

// Game loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start game
loadLevel(0);
gameLoop();
