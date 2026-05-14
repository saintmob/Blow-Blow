export type GameState = 'start' | 'playing' | 'gameover';

interface LevelConfig {
  speed: number;
  gapSize: number;
  obstacleFrequency: number;
  gravity: number;
  blowForce: number;
  colorTheme: [string, string]; // e.g. ["#0f172a", "#1e1b4b"]
}

const LEVELS: Record<number, LevelConfig> = {
  1: { speed: 3, gapSize: 350, obstacleFrequency: 150, gravity: 0.4, blowForce: -0.6, colorTheme: ["#0f172a", "#312e81"] },
  2: { speed: 4, gapSize: 300, obstacleFrequency: 130, gravity: 0.45, blowForce: -0.65, colorTheme: ["#1e1b4b", "#4c1d95"] },
  3: { speed: 5, gapSize: 260, obstacleFrequency: 110, gravity: 0.5, blowForce: -0.7, colorTheme: ["#2e1065", "#831843"] },
  4: { speed: 6, gapSize: 220, obstacleFrequency: 90, gravity: 0.55, blowForce: -0.8, colorTheme: ["#4a044e", "#9f1239"] },
  5: { speed: 7, gapSize: 180, obstacleFrequency: 80, gravity: 0.6, blowForce: -0.9, colorTheme: ["#3f3f46", "#000000"] }
};

class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;

  constructor(x: number, y: number, color: string, speedMult: number = 1) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 2 * speedMult;
    this.vy = (Math.random() - 0.5) * 2 * speedMult;
    this.life = 0;
    this.maxLife = 30 + Math.random() * 50;
    this.size = 1 + Math.random() * 3;
    this.color = color;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life++;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const opacity = 1 - (this.life / this.maxLife);
    if (opacity <= 0) return;
    
    ctx.globalAlpha = opacity;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

class Obstacle {
  x: number;
  yTop: number;
  yBottom: number;
  width: number;
  passed: boolean = false;

  constructor(x: number, gapY: number, gapSize: number, canvasHeight: number) {
    this.x = x;
    this.yTop = gapY - gapSize / 2;
    this.yBottom = gapY + gapSize / 2;
    this.width = 60;
  }

  update(speed: number) {
    this.x -= speed;
  }

  draw(ctx: CanvasRenderingContext2D, canvasHeight: number) {
    // Glowing gradient for thorns
    const gradTop = ctx.createLinearGradient(this.x, 0, this.x + this.width, this.yTop);
    gradTop.addColorStop(0, '#0f766e');
    gradTop.addColorStop(1, '#2dd4bf');

    const gradBottom = ctx.createLinearGradient(this.x, this.yBottom, this.x + this.width, canvasHeight);
    gradBottom.addColorStop(0, '#2dd4bf');
    gradBottom.addColorStop(1, '#0f766e');

    ctx.shadowBlur = 15;
    ctx.shadowColor = '#2dd4bf';
    
    // Top obstacle
    ctx.fillStyle = gradTop;
    ctx.beginPath();
    ctx.moveTo(this.x, 0);
    ctx.lineTo(this.x + this.width, 0);
    ctx.lineTo(this.x + this.width / 2, this.yTop);
    ctx.fill();

    // Bottom obstacle
    ctx.fillStyle = gradBottom;
    ctx.beginPath();
    ctx.moveTo(this.x, canvasHeight);
    ctx.lineTo(this.x + this.width, canvasHeight);
    ctx.lineTo(this.x + this.width / 2, this.yBottom);
    ctx.fill();

    ctx.shadowBlur = 0;
  }
}

export class GameEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  volumeRef: React.MutableRefObject<number>;
  onScoreChange: (score: number) => void;
  onLevelChange: (level: number) => void;
  onGameOver: () => void;

  width: number = 0;
  height: number = 0;
  reqRef: number = 0;

  state: GameState = 'playing';
  score: number = 0;
  level: number = 1;
  frames: number = 0;

  // Player state
  player = { x: 100, y: 300, vy: 0, radius: 15, baseColor: '#fef08a' };
  
  obstacles: Obstacle[] = [];
  particles: Particle[] = [];
  backgroundOffset = 0;

  constructor(
    canvas: HTMLCanvasElement, 
    volumeRef: React.MutableRefObject<number>,
    onScoreChange: (score: number) => void,
    onLevelChange: (level: number) => void,
    onGameOver: () => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.volumeRef = volumeRef;
    this.onScoreChange = onScoreChange;
    this.onLevelChange = onLevelChange;
    this.onGameOver = onGameOver;
    
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.reset();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  reset() {
    this.state = 'playing';
    this.score = 0;
    this.level = 1;
    this.frames = 0;
    this.player.y = this.height / 2;
    this.player.vy = 0;
    this.obstacles = [];
    this.particles = [];
    this.onScoreChange(0);
    this.onLevelChange(1);
    this.start();
  }

  start() {
    cancelAnimationFrame(this.reqRef);
    this.loop();
  }

  stop() {
    cancelAnimationFrame(this.reqRef);
    window.removeEventListener('resize', this.resize);
  }

  spawnObstacle() {
    const config = LEVELS[this.level] || LEVELS[5];
    const minHeight = this.height * 0.1; // 10% of screen
    
    // Scale gap size relative to screen height if screen is too small
    let effectiveGapSize = config.gapSize;
    if (this.height < 600) {
       effectiveGapSize = this.height * (effectiveGapSize / 800); // Scale down proportionally
    }
    // ensure minimum gap
    effectiveGapSize = Math.max(effectiveGapSize, 120);

    const maxHeight = Math.max(minHeight + 50, this.height - minHeight - effectiveGapSize);
    
    const gapY = minHeight + effectiveGapSize / 2 + Math.random() * (maxHeight - minHeight);
    
    this.obstacles.push(new Obstacle(this.width, gapY, effectiveGapSize, this.height));
  }

  levelUpCheck() {
    const newLevel = Math.min(Math.floor(this.score / 5) + 1, 5);
    if (newLevel !== this.level) {
      this.level = newLevel;
      this.onLevelChange(this.level);
      // Spawn level-up particles
      for(let i=0; i<50; i++) {
        this.particles.push(new Particle(this.player.x, this.player.y, '#fbbf24', 5));
      }
    }
  }

  update() {
    if (this.state !== 'playing') return;
    this.frames++;
    const config = LEVELS[this.level] || LEVELS[5];

    // Read mic input
    const volume = this.volumeRef.current;
    
    // Apply gravity and blow force
    this.player.vy += config.gravity;
    if (volume > 0.05) {
      this.player.vy += config.blowForce * (volume * 1.5);
      
      // Emit wind particles from behind player
      if (Math.random() < volume) {
        this.particles.push(new Particle(
          this.player.x - this.player.radius, 
          this.player.y + (Math.random() - 0.5) * 20, 
          'rgba(255,255,255,0.8)'
        ));
      }
    }

    // Velocity limits
    if (this.player.vy > 8) this.player.vy = 8;
    if (this.player.vy < -8) this.player.vy = -8;

    this.player.y += this.player.vy;

    // Boundary collisions
    if (this.player.y - this.player.radius < 0) {
      this.player.y = this.player.radius;
      this.player.vy = 0;
    }
    if (this.player.y + this.player.radius > this.height) {
      // Hit ground -> Game Over
      this.triggerGameOver();
    }

    // Ambient floating particles
    if (this.frames % 5 === 0) {
      this.particles.push(new Particle(this.width, Math.random() * this.height, 'rgba(255,255,255,0.2)'));
    }

    // Update obstacles
    if (this.frames % config.obstacleFrequency === 0) {
      this.spawnObstacle();
    }

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.update(config.speed);

      // Score logic
      if (!obs.passed && obs.x + obs.width < this.player.x) {
        obs.passed = true;
        this.score++;
        this.onScoreChange(this.score);
        this.levelUpCheck();
      }

      // Collision detection (Circle vs Rectangles rough approx)
      const px = this.player.x;
      const py = this.player.y;
      const r = this.player.radius - 2; // slightly forgiving hitbox

      if (px + r > obs.x && px - r < obs.x + obs.width) {
        // Checking bounds inside the horizontal footprint of obstacle
        if (py - r < obs.yTop || py + r > obs.yBottom) {
           this.triggerGameOver();
        }
      }

      if (obs.x + obs.width < 0) {
        this.obstacles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update();
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  triggerGameOver() {
    this.state = 'gameover';
    this.onGameOver();
    // Death explosion
    for(let i=0; i<100; i++) {
        this.particles.push(new Particle(this.player.x, this.player.y, '#ef4444', 8));
    }
  }

  draw() {
    const config = LEVELS[this.level] || LEVELS[5];
    
    // Draw background
    const bgGrad = this.ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, config.colorTheme[0]);
    bgGrad.addColorStop(1, config.colorTheme[1]);
    this.ctx.fillStyle = bgGrad;
    this.ctx.fillRect(0, 0, this.width, this.height);

    // Draw Particles
    this.particles.forEach(p => p.draw(this.ctx));

    // Draw Obstacles
    this.obstacles.forEach(obs => obs.draw(this.ctx, this.height));

    // Draw Player Body
    if (this.state !== 'gameover' || this.particles.length > 0) {
      if (this.state === 'playing') {
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = this.player.baseColor;
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
        
        // Volume aura indicator
        if (this.volumeRef.current > 0.1) {
            this.ctx.strokeStyle = `rgba(254, 240, 138, ${this.volumeRef.current})`;
            this.ctx.lineWidth = 2 + (this.volumeRef.current * 4);
            this.ctx.beginPath();
            this.ctx.arc(this.player.x, this.player.y, this.player.radius + 5 + (this.volumeRef.current * 10), 0, Math.PI * 2);
            this.ctx.stroke();
        }
      }
    }
  }

  loop = () => {
    this.update();
    this.draw();
    this.reqRef = requestAnimationFrame(this.loop);
  }
}
