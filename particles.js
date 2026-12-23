document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return; // Guard: exit if canvas element is missing
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const PARTICLE_COUNT = 250;
  const ALPHA_BUCKETS = 20;
  const FILL_STYLES = Array.from(
    { length: ALPHA_BUCKETS + 1 },
    (_, i) => `rgba(255, 249, 246, ${(i / ALPHA_BUCKETS).toFixed(2)})`
  );
  const TWO_PI = Math.PI * 2;
  const buckets = Array.from({ length: ALPHA_BUCKETS + 1 }, () => []);

  const desktopMQ = window.matchMedia('(min-width: 1025px)');
  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionMQ.matches;

  const particles = [];
  let logicalWidth = 0;
  let logicalHeight = 0;
  let CENTER_X = 0;
  let CENTER_Y = 0;
  let MAX_RADIUS = 0;
  let MAX_RADIUS_SQ = 0;
  let FADE_START = 0;
  let FADE_START_SQ = 0;
  let FADE_RANGE_INV = 0;
  let animationId = null;
  let isCanvasVisible = false;
  let resizeTimer = null;

  class Particle {
    constructor() {
      this.reset();
    }

    reset() {
      const angle = Math.random() * TWO_PI;
      // Распределяем новые частицы ближе к центру
      const radius = Math.sqrt(Math.random()) * MAX_RADIUS * 0.7;

      this.x = CENTER_X + Math.cos(angle) * radius;
      this.y = CENTER_Y + Math.sin(angle) * radius;

      // Мягкое случайное движение
      const speed = 0.1 + Math.random() * 0.3;
      const direction = Math.random() * TWO_PI;
      this.vx = Math.cos(direction) * speed;
      this.vy = Math.sin(direction) * speed;

      // Размер частиц
      this.size = 1 + Math.random() * 2.5;

      // Пульсация прозрачности
      this.baseAlpha = 0.1 + Math.random() * 0.5;
      this.pulseSpeed = 0.01 + Math.random() * 0.02;
      this.angle = Math.random() * TWO_PI;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.angle += this.pulseSpeed;

      const dx = this.x - CENTER_X;
      const dy = this.y - CENTER_Y;
      const distSq = dx * dx + dy * dy;

      // Если частица улетает за границу "мягкого" круга, перерождаем её
      if (distSq > MAX_RADIUS_SQ) {
        this.reset();
      }
    }

    computeBucket() {
      const dx = this.x - CENTER_X;
      const dy = this.y - CENTER_Y;
      const distSq = dx * dx + dy * dy;

      // Плавное затухание от середины к краю
      let distanceFade = 1;
      if (distSq > FADE_START_SQ) {
        distanceFade = 1 - (Math.sqrt(distSq) - FADE_START) * FADE_RANGE_INV;
      }

      const currentAlpha = this.baseAlpha + Math.sin(this.angle) * 0.2;
      // Итоговая прозрачность с учетом отдаления от центра
      const alpha = currentAlpha * distanceFade;
      if (alpha <= 0) return 0;
      const clamped = alpha >= 1 ? 1 : alpha;
      return Math.round(clamped * ALPHA_BUCKETS);
    }
  }

  function renderParticles() {
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);

    for (let i = 1; i <= ALPHA_BUCKETS; i++) {
      buckets[i].length = 0;
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const bucket = p.computeBucket();
      if (bucket > 0) buckets[bucket].push(p);
    }

    for (let b = 1; b <= ALPHA_BUCKETS; b++) {
      const list = buckets[b];
      if (list.length === 0) continue;
      ctx.beginPath();
      ctx.fillStyle = FILL_STYLES[b];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        ctx.moveTo(p.x + p.size, p.y);
        ctx.arc(p.x, p.y, p.size, 0, TWO_PI);
      }
      ctx.fill();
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
    MAX_RADIUS_SQ = MAX_RADIUS * MAX_RADIUS;
    FADE_START = MAX_RADIUS * 0.4;
    FADE_START_SQ = FADE_START * FADE_START;
    FADE_RANGE_INV = MAX_RADIUS > FADE_START ? 1 / (MAX_RADIUS - FADE_START) : 0;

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
    renderParticles();
  }

  function animate() {
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
    }
    renderParticles();
    animationId = requestAnimationFrame(animate);
  }

  function stopAnimation() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  function syncPlayback() {
    if (!desktopMQ.matches || document.hidden) {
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

  reducedMotionMQ.addEventListener('change', (e) => {
    prefersReducedMotion = e.matches;
    syncPlayback();
  });

  document.addEventListener('visibilitychange', () => {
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
