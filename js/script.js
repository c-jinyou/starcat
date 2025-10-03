const canvas = document.getElementById('catCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 800;
canvas.height = 600;

const catImage = new Image();
catImage.src = 'img/starcat.png';

const particles = [];
const anchorCount = 3000;
const driftCount = 2000;
const wanderCount = 1500;

let imageData = null;
const rand = (min, max) => Math.random() * (max - min) + min;

/* 颜色池 */
const colorPool = [
    '#b7ffe9', '#aaffaa', '#ccff48', '#9aff2c', '#ff9f98',
    '#fccf77', '#0cffe2', '#22ebff', '#329fff', '#9573ff',
    '#d44aff', '#ff41bc', '#ff6d29', '#ffc442', '#bdffd9',
    '#85d4ff', '#99b9ff', '#b99fff', '#db7bff', '#ff8fc4',
    '#fffc82', '#ccaeff'
];

function randomColor() {
    return colorPool[Math.floor(Math.random() * colorPool.length)];
}

/* ---------- 粒子类 ---------- */
class Particle {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'anchor' | 'drift' | 'wander'
        this.originX = x;
        this.originY = y;
        this.size = rand(0.7, 1.3);
        this.color = randomColor();
        this.opacity = 1;
        this.angle = Math.random() * Math.PI * 2;
        this.speed = 0.3; // 基础速度
        this.vx = 0;
        this.vy = 0;
        this.regressTimer = 0;
    }

    update() {
        if (this.type === 'anchor') {
            this.x = this.originX + Math.sin(Date.now() * 0.001 + this.angle) * 0.5;
            this.y = this.originY + Math.cos(Date.now() * 0.001 + this.angle) * 0.5;
        } else if (this.type === 'drift') {
            this.x += (Math.random() - 0.5) * 0.3;
            this.y += (Math.random() - 0.5) * 0.3;
            this.x += (this.originX - this.x) * 0.02;
            this.y += (this.originY - this.y) * 0.02;
        } else if (this.type === 'wander') {
            /* 纯随机缓慢方向 */
            this.angle += (Math.random() - 0.5) * 0.2;
            this.vx = Math.cos(this.angle) * this.speed;
            this.vy = Math.sin(this.angle) * this.speed;
            this.x += this.vx;
            this.y += this.vy;

            /* 软反弹：碰边界速度反向×0.8，慢慢回场 */
            if (this.x <= 0 || this.x >= canvas.width)  this.vx *= -0.8;
            if (this.y <= 0 || this.y >= canvas.height) this.vy *= -0.8;
            this.x = Math.max(0, Math.min(canvas.width, this.x));
            this.y = Math.max(0, Math.min(canvas.height, this.y));

            /* 随机交换为锚点（继承位置+颜色） */
            this.regressTimer--;
            if (this.regressTimer <= 0 && Math.random() < 0.003) {
                this.becomeAnchor();
                this.regressTimer = rand(120, 240);
            }
        }
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.opacity;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    /* 游散→锚点（交换身份） */
    becomeAnchor() {
        // 1. 自己变锚点，继承新颜色
        const np = randomCatPoint();
        this.type = 'anchor';
        this.x = np.x;
        this.y = np.y;
        this.originX = np.x;
        this.originY = np.y;
        this.color = randomColor();

        // 2. 随机挑一个锚点变游散
        const anchors = particles.filter(p => p.type === 'anchor');
        if (anchors.length > 0) {
            const victim = anchors[Math.floor(Math.random() * anchors.length)];
            victim.type = 'wander';
            victim.angle = Math.random() * Math.PI * 2;
            victim.color = randomColor();
        }
    }
}

/* ---------- 工具函数 ---------- */
function randomCatPoint() {
    let x, y, idx;
    do {
        x = Math.floor(Math.random() * canvas.width);
        y = Math.floor(Math.random() * canvas.height);
        idx = (y * canvas.width + x) * 4;
    } while (imageData[idx] > 50);
    return { x, y };
}

function createParticle(type) {
    const p = randomCatPoint();
    return new Particle(p.x, p.y, type);
}

function initParticles() {
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    tempCtx.drawImage(catImage, 0, 0, canvas.width, canvas.height);
    imageData = tempCtx.getImageData(0, 0, canvas.width, canvas.height).data;

    for (let i = 0; i < anchorCount; i++) particles.push(createParticle('anchor'));
    for (let i = 0; i < driftCount; i++) particles.push(createParticle('drift'));
    for (let i = 0; i < wanderCount; i++) particles.push(createParticle('wander'));
}

/* ---------- 动画 ---------- */
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white'; // 白底
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {
        p.update();
        p.draw();
    });

    requestAnimationFrame(animate);
}

catImage.onload = () => {
    initParticles();
    animate();
};
