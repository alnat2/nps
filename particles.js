document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return; // Guard: exit if canvas element is missing
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const PARTICLE_COUNT = 250;
  const desktopMQ = window.matchMedia('(min-width: 1025px)');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const particles = [];
  let logicalWidth = 0;
  let logicalHeight = 0;
  let CENTER_X = 0;
  let CENTER_Y = 0;
  let MAX_RADIUS = 0;
  let animationId = null;
  let isCanvasVisible = false;
  let resizeTimer = null;

  class Particle {
    constructor() {
      this.reset();
    }

    reset() {
      const angle = Math.random() * Math.PI * 2;
      // Распределяем новые частицы ближе к центру
      const radius = Math.sqrt(Math.random()) * MAX_RADIUS * 0.7;

      this.x = CENTER_X + Math.cos(angle) * radius;
      this.y = CENTER_Y + Math.sin(angle) * radius;

      // Мягкое случайное движение
      const speed = 0.1 + Math.random() * 0.3;
      const direction = Math.random() * Math.PI * 2;
      this.vx = Math.cos(direction) * speed;
      this.vy = Math.sin(direction) * speed;

      // Размер частиц
      this.size = 1 + Math.random() * 2.5;

      // Пульсация прозрачности
      this.baseAlpha = 0.1 + Math.random() * 0.5;
      this.pulseSpeed = 0.01 + Math.random() * 0.02;
      this.angle = Math.random() * Math.PI * 2;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.angle += this.pulseSpeed;

      const dx = this.x - CENTER_X;
      const dy = this.y - CENTER_Y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Если частица улетает за границу "мягкого" круга, перерождаем её
      if (distance > MAX_RADIUS) {
        this.reset();
      }
    }

    draw() {
      const dx = this.x - CENTER_X;
      const dy = this.y - CENTER_Y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Плавное затухание от середины к краю
      const fadeStart = MAX_RADIUS * 0.4;
      let distanceFade = 1;
      if (distance > fadeStart) {
        distanceFade = 1 - (distance - fadeStart) / (MAX_RADIUS - fadeStart);
      }

      const currentAlpha = this.baseAlpha + Math.sin(this.angle) * 0.2;
      // Итоговая прозрачность с учетом отдаления от центра
      const alpha = Math.max(0, Math.min(1, currentAlpha * distanceFade));

      if (alpha > 0) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 249, 246, ${alpha})`;
        ctx.fill();
      }
    }
  }

  function resizeCanvas() {
    if (!canvas.parentElement) return false;
    const parent = canvas.parentElement;
    const width = parent.clientWidth;
    const height = parent.clientHeight;
    if (width === 0 || height === 0) return false;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const prevCenterX = CENTER_X;
    const prevCenterY = CENTER_Y;
    const prevRadius = MAX_RADIUS;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    logicalWidth = width;
    logicalHeight = height;
    CENTER_X = width / 2;
    CENTER_Y = height / 2;
    // Радиус, на котором частицы полностью исчезают
    MAX_RADIUS = Math.min(CENTER_X, CENTER_Y) * 1.1;

    if (particles.length > 0) {
      if (prevRadius === 0) {
        for (const particle of particles) particle.reset();
      } else {
        const dx = CENTER_X - prevCenterX;
        const dy = CENTER_Y - prevCenterY;
        if (dx !== 0 || dy !== 0) {
          for (const particle of particles) {
            particle.x += dx;
            particle.y += dy;
          }
        }
      }
    }

    return true;
  }

  function ensureParticles() {
    if (particles.length === 0 && MAX_RADIUS > 0) {
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push(new Particle());
      }
    }
  }

  function drawStaticFrame() {
    if (MAX_RADIUS <= 0) return;
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);
    for (const particle of particles) {
      particle.draw();
    }
  }

  function animate() {
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);

    for (const particle of particles) {
      particle.update();
      particle.draw();
    }

    animationId = requestAnimationFrame(animate);
  }

  function stopAnimation() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  function syncPlayback() {
    if (!desktopMQ.matches) {
      stopAnimation();
      return;
    }

    if (!resizeCanvas()) {
      stopAnimation();
      return;
    }

    ensureParticles();

    if (prefersReducedMotion) {
      stopAnimation();
      drawStaticFrame();
      return;
    }

    if (isCanvasVisible && !animationId) {
      animationId = requestAnimationFrame(animate);
    } else if (!isCanvasVisible) {
      stopAnimation();
    }
  }

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      syncPlayback();
    }, 150);
  });

  desktopMQ.addEventListener('change', () => {
    syncPlayback();
  });

  const visibilityObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      isCanvasVisible = entry.isIntersecting;
      syncPlayback();
    });
  }, { threshold: 0 });

  visibilityObserver.observe(canvas);
  syncPlayback();
});
