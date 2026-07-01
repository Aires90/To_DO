/**
 * Interactive Particle System & Special Animations
 * Creates a dynamic connection web in the background and processes 
 * canvas-based explosions (confetti on finish, disintegration on delete).
 */
export class ParticleSystem {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.confetti = [];
        this.smoke = [];
        this.maxParticles = 75;
        
        this.mouse = {
            x: null,
            y: null,
            radius: 130
        };

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });
        window.addEventListener('mouseleave', () => {
            this.mouse.x = null;
            this.mouse.y = null;
        });

        // Seed initial nodes
        for (let i = 0; i < this.maxParticles; i++) {
            this.particles.push(this.createParticle());
        }

        // Start render ticker
        this.tick();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createParticle() {
        return {
            x: Math.random() * this.canvas.width,
            y: Math.random() * this.canvas.height,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            radius: Math.random() * 2 + 1,
            color: 'rgba(99, 102, 241, 0.2)'
        };
    }

    triggerConfetti(x, y) {
        const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#10b981', '#f59e0b'];
        for (let i = 0; i < 50; i++) {
            this.confetti.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10 - 5, // Burst upwards
                radius: Math.random() * 3.5 + 1.5,
                color: colors[Math.floor(Math.random() * colors.length)],
                alpha: 1.0,
                decay: Math.random() * 0.02 + 0.01,
                gravity: 0.18
            });
        }
    }

    triggerDisintegration(x, y) {
        for (let i = 0; i < 30; i++) {
            this.smoke.push({
                x: x + (Math.random() - 0.5) * 80,
                y: y + (Math.random() - 0.5) * 35,
                vx: (Math.random() - 0.5) * 2,
                vy: -Math.random() * 1.5 - 0.5, // Drift upward
                radius: Math.random() * 5 + 3,
                color: 'rgba(239, 68, 68, 0.4)',
                alpha: 0.8,
                decay: Math.random() * 0.025 + 0.015
            });
        }
    }

    tick() {
        requestAnimationFrame(() => this.tick());
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 1. Draw web connection nodes
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            
            p.x += p.vx;
            p.y += p.vy;

            // Bounce boundary checks
            if (p.x < 0 || p.x > this.canvas.width) p.vx *= -1;
            if (p.y < 0 || p.y > this.canvas.height) p.vy *= -1;

            // Repulsive force from cursor
            if (this.mouse.x !== null && this.mouse.y !== null) {
                const dx = this.mouse.x - p.x;
                const dy = this.mouse.y - p.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < this.mouse.radius) {
                    const force = (this.mouse.radius - dist) / this.mouse.radius;
                    p.x -= (dx / dist) * force * 0.5;
                    p.y -= (dy / dist) * force * 0.5;
                }
            }

            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = p.color;
            this.ctx.fill();

            // Connections
            for (let j = i + 1; j < this.particles.length; j++) {
                const p2 = this.particles[j];
                const dx = p.x - p2.x;
                const dy = p.y - p2.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 110) {
                    const alpha = (110 - dist) / 110 * 0.08;
                    this.ctx.strokeStyle = `rgba(139, 92, 246, ${alpha})`;
                    this.ctx.lineWidth = 0.7;
                    this.ctx.beginPath();
                    this.ctx.moveTo(p.x, p.y);
                    this.ctx.lineTo(p2.x, p2.y);
                    this.ctx.stroke();
                }
            }
        }

        // 2. Render celebration confetti
        for (let i = this.confetti.length - 1; i >= 0; i--) {
            const c = this.confetti[i];
            c.vy += c.gravity;
            c.x += c.vx;
            c.y += c.vy;
            c.alpha -= c.decay;

            if (c.alpha <= 0) {
                this.confetti.splice(i, 1);
                continue;
            }

            this.ctx.save();
            this.ctx.globalAlpha = c.alpha;
            this.ctx.fillStyle = c.color;
            this.ctx.beginPath();
            this.ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }

        // 3. Render disintegration dust
        for (let i = this.smoke.length - 1; i >= 0; i--) {
            const s = this.smoke[i];
            s.x += s.vx;
            s.y += s.vy;
            s.alpha -= s.decay;

            if (s.alpha <= 0) {
                this.smoke.splice(i, 1);
                continue;
            }

            this.ctx.save();
            this.ctx.globalAlpha = s.alpha;
            this.ctx.fillStyle = s.color;
            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }
    }
}
