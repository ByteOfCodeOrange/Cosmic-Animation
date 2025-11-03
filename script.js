 const canvas = document.getElementById('canvas');
        const ctx = canvas.getContext('2d');
        
        // Set canvas to full viewport
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        // Configuration from provided data
        const config = {
            particleCount: 150,
            particleColors: ['#00f0ff', '#bf00ff', '#ff006e', '#ffbe0b', '#ffffff'],
            particleSizeMin: 2,
            particleSizeMax: 6,
            speedMin: 0.3,
            speedMax: 1.5,
            connectionDistance: 120,
            mouseRadius: 150,
            centerOrbSize: 40,
            centerOrbPulseMin: 0.8,
            centerOrbPulseMax: 1.2,
            centerOrbColors: ['#ffbe0b', '#ff6d00', '#ff006e'],
            ringCount: 3
        };

        // Mouse position
        const mouse = {
            x: null,
            y: null
        };

        // Track mouse movement
        window.addEventListener('mousemove', (e) => {
            mouse.x = e.x;
            mouse.y = e.y;
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            init();
        });

        // Particle class
        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * (config.particleSizeMax - config.particleSizeMin) + config.particleSizeMin;
                this.color = config.particleColors[Math.floor(Math.random() * config.particleColors.length)];
                this.speedX = (Math.random() - 0.5) * (config.speedMax - config.speedMin) + config.speedMin;
                this.speedY = (Math.random() - 0.5) * (config.speedMax - config.speedMin) + config.speedMin;
                this.originalSpeedX = this.speedX;
                this.originalSpeedY = this.speedY;
                this.pulsePhase = Math.random() * Math.PI * 2;
                this.pulseSpeed = 0.02 + Math.random() * 0.03;
            }

            update() {
                // Mouse interaction
                if (mouse.x != null && mouse.y != null) {
                    const dx = mouse.x - this.x;
                    const dy = mouse.y - this.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    if (distance < config.mouseRadius) {
                        const force = (config.mouseRadius - distance) / config.mouseRadius;
                        const angle = Math.atan2(dy, dx);
                        this.speedX -= Math.cos(angle) * force * 0.5;
                        this.speedY -= Math.sin(angle) * force * 0.5;
                    }
                }

                // Gradually return to original speed
                this.speedX += (this.originalSpeedX - this.speedX) * 0.05;
                this.speedY += (this.originalSpeedY - this.speedY) * 0.05;

                // Move particle
                this.x += this.speedX;
                this.y += this.speedY;

                // Wrap around screen
                if (this.x > canvas.width) this.x = 0;
                if (this.x < 0) this.x = canvas.width;
                if (this.y > canvas.height) this.y = 0;
                if (this.y < 0) this.y = canvas.height;

                // Update pulse phase
                this.pulsePhase += this.pulseSpeed;
            }

            draw() {
                // Calculate pulsing size
                const pulse = Math.sin(this.pulsePhase) * 0.3 + 1;
                const currentSize = this.size * pulse;

                ctx.save();
                ctx.shadowBlur = 15;
                ctx.shadowColor = this.color;
                ctx.fillStyle = this.color;
                ctx.globalAlpha = 0.8;
                ctx.beginPath();
                ctx.arc(this.x, this.y, currentSize, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        // Center orb class
        class CenterOrb {
            constructor() {
                this.x = canvas.width / 2;
                this.y = canvas.height / 2;
                this.size = config.centerOrbSize;
                this.pulsePhase = 0;
                this.rings = [];
                this.ringSpawnTimer = 0;
            }

            update() {
                this.x = canvas.width / 2;
                this.y = canvas.height / 2;
                this.pulsePhase += 0.03;
                this.ringSpawnTimer++;

                // Spawn new rings periodically
                if (this.ringSpawnTimer > 30) {
                    this.rings.push({ radius: 0, opacity: 1 });
                    this.ringSpawnTimer = 0;
                }

                // Update rings
                this.rings = this.rings.filter(ring => {
                    ring.radius += 2;
                    ring.opacity -= 0.01;
                    return ring.opacity > 0;
                });
            }

            draw() {
                const pulse = Math.sin(this.pulsePhase) * (config.centerOrbPulseMax - config.centerOrbPulseMin) / 2 + 
                             (config.centerOrbPulseMax + config.centerOrbPulseMin) / 2;

                // Draw expanding rings
                this.rings.forEach(ring => {
                    ctx.save();
                    ctx.strokeStyle = config.centerOrbColors[1];
                    ctx.globalAlpha = ring.opacity * 0.3;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, ring.radius, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                });

                // Draw main orb with gradient
                const gradient = ctx.createRadialGradient(
                    this.x, this.y, 0,
                    this.x, this.y, this.size * pulse
                );
                gradient.addColorStop(0, config.centerOrbColors[0]);
                gradient.addColorStop(0.5, config.centerOrbColors[1]);
                gradient.addColorStop(1, config.centerOrbColors[2]);

                ctx.save();
                ctx.shadowBlur = 40;
                ctx.shadowColor = config.centerOrbColors[1];
                ctx.fillStyle = gradient;
                ctx.globalAlpha = 0.9;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size * pulse, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                // Draw inner glow layers
                for (let i = 0; i < 3; i++) {
                    const layerSize = this.size * pulse * (0.7 - i * 0.2);
                    ctx.save();
                    ctx.fillStyle = config.centerOrbColors[0];
                    ctx.globalAlpha = 0.3 - i * 0.1;
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, layerSize, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }
        }

        // Particles array
        let particles = [];
        let centerOrb;

        // Initialize particles
        function init() {
            particles = [];
            for (let i = 0; i < config.particleCount; i++) {
                particles.push(new Particle());
            }
            centerOrb = new CenterOrb();
        }

        // Draw connection lines between nearby particles
        function drawConnections() {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < config.connectionDistance) {
                        const opacity = 1 - distance / config.connectionDistance;
                        ctx.save();
                        ctx.strokeStyle = '#00f0ff';
                        ctx.globalAlpha = opacity * 0.3;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.stroke();
                        ctx.restore();
                    }
                }
            }
        }

        // Animation loop
        function animate() {
            // Clear canvas with slight trail effect for smoother motion
            ctx.fillStyle = 'rgba(10, 14, 39, 0.15)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Update and draw center orb
            centerOrb.update();
            centerOrb.draw();

            // Draw connections
            drawConnections();

            // Update and draw particles
            particles.forEach(particle => {
                particle.update();
                particle.draw();
            });

            requestAnimationFrame(animate);
        }

        // Start animation
        init();
        animate();