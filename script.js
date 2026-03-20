const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const scoreDisplay = document.getElementById('score');
const finalScoreDisplay = document.getElementById('final-score');

let gameState = 'start'; 
let lastTime = 0;
let score = 0;
let gameSpeed = 6;
let timeSurvived = 0;

// Keys
const keys = { ArrowLeft: false, ArrowRight: false, a: false, d: false };

const carWidth = 46;
const carHeight = 84;

const player = {
    x: 177,
    y: 480,
    width: carWidth,
    height: carHeight,
    color: '#0ff', 
    speed: 6.5
};

let enemies = [];
let roadLines = [];

function resetGame() {
    score = 0;
    gameSpeed = 6;
    timeSurvived = 0;
    scoreDisplay.innerText = score;
    
    player.x = 177; // roughly center
    enemies = [];
    roadLines = [];
    
    // Initial road lines
    for(let i=0; i<6; i++) {
        roadLines.push({ y: i * 120 });
    }
    
    gameState = 'playing';
}

function spawnEnemy() {
    // 3 lane center points approx
    const lanes = [65, 177, 289];
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    
    enemies.push({
        x: lane + (Math.random() * 10 - 5), 
        y: -100,
        width: carWidth,
        height: carHeight,
        color: '#f0f', 
        speed: gameSpeed * (0.6 + Math.random() * 0.3) // Drives slower than the player
    });
}

function update(deltaTime) {
    if (gameState !== 'playing') return;
    
    timeSurvived += deltaTime;

    // Movement
    if (keys.ArrowLeft || keys.a) {
        player.x -= player.speed * (deltaTime / 16);
    }
    if (keys.ArrowRight || keys.d) {
        player.x += player.speed * (deltaTime / 16);
    }

    // Bounds checking (road bounds)
    if (player.x < 25) player.x = 25;
    if (player.x > canvas.width - player.width - 25) player.x = canvas.width - player.width - 25;

    // Update road lines & calculate score
    for (let i = 0; i < roadLines.length; i++) {
        roadLines[i].y += gameSpeed * (deltaTime / 16);
        if (roadLines[i].y > canvas.height) {
            roadLines[i].y -= 720; // seamless reset
            score++; 
            scoreDisplay.innerText = score;
            
            // Adjust speed dynamically based on time survived
            if (score % 20 === 0 && gameSpeed < 22) {
                gameSpeed += 0.8;
            }
        }
    }

    // Spawn enemies
    let spawnChance = Math.min(0.04, 0.015 + (gameSpeed * 0.001));
    if (Math.random() < spawnChance) {
        if (enemies.length < 5) {
            let lastEnemy = enemies[enemies.length - 1];
            if (!lastEnemy || lastEnemy.y > 180) { // minimum space between spawns
                spawnEnemy();
            }
        }
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
        let e = enemies[i];
        // Enemy moves downwards relative to player speed.
        e.y += (gameSpeed - e.speed) * (deltaTime / 16); 

        // Collision logic (AABB with slightly forgiving hitbox)
        let padding = 6;
        if (player.x + padding < e.x + e.width - padding &&
            player.x + player.width - padding > e.x + padding &&
            player.y + padding < e.y + e.height - padding &&
            player.y + player.height - padding > e.y + padding) {
            
            // Crash!
            gameState = 'gameover';
            finalScoreDisplay.innerText = score;
            gameOverScreen.classList.remove('hidden');
        }

        // Remove if past screen
        if (e.y > canvas.height + 100) {
            enemies.splice(i, 1);
        }
    }
}

function drawCar(x, y, w, h, color) {
    ctx.save();
    ctx.translate(x, y);
    
    // Body glow
    ctx.shadowBlur = 15;
    ctx.shadowColor = color;
    
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 8);
    ctx.fill();

    ctx.shadowBlur = 0; // turn off glow for internal parts

    // Windows
    ctx.fillStyle = '#050510';
    ctx.beginPath();
    ctx.roundRect(6, 18, w - 12, h * 0.22, 4); // Windshield
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(6, h - 28, w - 12, 16, 4); // Rear window
    ctx.fill();

    // Headlights effect
    if(color === '#0ff') {
        // glowing headlights
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#fff';
        ctx.beginPath();
        ctx.arc(10, 6, 4, 0, Math.PI * 2);
        ctx.arc(w - 10, 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // light beams
        const gradient = ctx.createLinearGradient(0, 5, 0, -80);
        gradient.addColorStop(0, 'rgba(0, 255, 255, 0.4)');
        gradient.addColorStop(1, 'rgba(0, 255, 255, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(10, 5);
        ctx.lineTo(-20, -100);
        ctx.lineTo(30, -100);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(w - 10, 5);
        ctx.lineTo(w - 30, -100);
        ctx.lineTo(w + 20, -100);
        ctx.fill();
    } else {
        // Red taillights for enemies
        ctx.fillStyle = '#f00';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#f00';
        ctx.fillRect(8, h - 8, 10, 6);
        ctx.fillRect(w - 18, h - 8, 10, 6);
        ctx.shadowBlur = 0;
    }
    
    ctx.restore();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); 

    // Draw dark road
    ctx.fillStyle = '#111320';
    ctx.fillRect(20, 0, canvas.width - 40, canvas.height);
    
    // Neon road borders
    ctx.fillStyle = '#f0f';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#f0f';
    ctx.fillRect(15, 0, 8, canvas.height);
    ctx.fillRect(canvas.width - 23, 0, 8, canvas.height);
    ctx.shadowBlur = 0;

    // Draw road divider lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    for (let i = 0; i < roadLines.length; i++) {
        // Left divider
        ctx.fillRect(canvas.width / 3 - 3, roadLines[i].y, 6, 50);
        // Right divider
        ctx.fillRect((canvas.width / 3) * 2 - 3, roadLines[i].y, 6, 50);
    }

    // Draw enemies
    for (let i = 0; i < enemies.length; i++) {
        drawCar(enemies[i].x, enemies[i].y, enemies[i].width, enemies[i].height, enemies[i].color);
    }

    // Draw player
    drawCar(player.x, player.y, player.width, player.height, player.color);
}

function gameLoop(timestamp) {
    if(!lastTime) lastTime = timestamp;
    let deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    update(deltaTime);
    draw();

    requestAnimationFrame(gameLoop);
}

// Input handling
window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = true;
});

window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = false;
});

startBtn.addEventListener('click', () => {
    startScreen.classList.add('hidden');
    resetGame();
});

restartBtn.addEventListener('click', () => {
    gameOverScreen.classList.add('hidden');
    resetGame();
});

// Init
draw(); // Draw first frame before starting
requestAnimationFrame(gameLoop);
