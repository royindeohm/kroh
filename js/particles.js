'use strict';

/**
 * KROH Particles — Luxurious floating gold particle system
 * Renders on <canvas id="particles-canvas"> inside the hero section.
 * 
 * Features:
 *  - 60-80 golden particles with slow upward drift + sine wave
 *  - Pulsing opacity / scale oscillation on select particles
 *  - Connecting lines between nearby particles (< 120px)
 *  - Responsive canvas resize
 *  - Tab-visibility pause (requestAnimationFrame)
 */
;(function () {
  /* ───────── Configuration ───────── */
  const CONFIG = {
    particleCount : { min: 60, max: 80 },
    radiusRange   : { min: 1, max: 3 },
    opacityRange  : { min: 0.2, max: 0.7 },
    driftSpeed    : { min: 0.15, max: 0.45 },   // upward px / frame
    sineAmplitude : { min: 0.3, max: 0.8 },
    sineFrequency : { min: 0.005, max: 0.015 },
    connectionDist: 120,
    baseColor     : { r: 201, g: 169, b: 110 },  // champagne gold
    pulseChance   : 0.35,                         // % of particles that pulse
    pulseSpeed    : { min: 0.01, max: 0.03 },
  };

  /* ───────── State ───────── */
  let canvas, ctx;
  let particles = [];
  let animId    = null;
  let width     = 0;
  let height    = 0;

  /* ───────── Helpers ───────── */
  const rand = (min, max) => Math.random() * (max - min) + min;

  /** Create a single particle object */
  function createParticle(randomY) {
    const doesPulse = Math.random() < CONFIG.pulseChance;
    return {
      x       : Math.random() * width,
      y       : randomY ? Math.random() * height : height + rand(10, 60),
      baseR   : rand(CONFIG.radiusRange.min, CONFIG.radiusRange.max),
      r       : 0,                         // computed each frame
      opacity : rand(CONFIG.opacityRange.min, CONFIG.opacityRange.max),
      baseOp  : 0,                         // set in init
      speed   : rand(CONFIG.driftSpeed.min, CONFIG.driftSpeed.max),
      sineAmp : rand(CONFIG.sineAmplitude.min, CONFIG.sineAmplitude.max),
      sineFreq: rand(CONFIG.sineFrequency.min, CONFIG.sineFrequency.max),
      phase   : Math.random() * Math.PI * 2,
      pulse   : doesPulse,
      pulseSpd: doesPulse ? rand(CONFIG.pulseSpeed.min, CONFIG.pulseSpeed.max) : 0,
      tick    : Math.random() * 1000,      // internal clock
    };
  }

  /* ───────── Core ───────── */

  function resize() {
    if (!canvas) return;
    width  = canvas.parentElement ? canvas.parentElement.offsetWidth : window.innerWidth;
    height = canvas.parentElement ? canvas.parentElement.offsetHeight : window.innerHeight;
    canvas.width  = width;
    canvas.height = height;
  }

  function initParticles() {
    const count = Math.floor(rand(CONFIG.particleCount.min, CONFIG.particleCount.max));
    particles = [];
    for (let i = 0; i < count; i++) {
      const p = createParticle(true);
      p.baseOp = p.opacity;
      particles.push(p);
    }
  }

  function updateParticle(p) {
    p.tick += 1;

    // Drift upward
    p.y -= p.speed;

    // Horizontal sine wave
    p.x += Math.sin(p.tick * p.sineFreq + p.phase) * p.sineAmp;

    // Pulse effect (opacity & radius oscillation)
    if (p.pulse) {
      const wave = Math.sin(p.tick * p.pulseSpd);
      p.opacity = p.baseOp + wave * 0.15;
      p.r       = p.baseR  + wave * 0.6;
    } else {
      p.opacity = p.baseOp;
      p.r       = p.baseR;
    }

    // Clamp
    p.opacity = Math.max(0.05, Math.min(p.opacity, 0.85));
    p.r       = Math.max(0.5, p.r);

    // Reset if above canvas
    if (p.y < -10) {
      p.y = height + rand(10, 60);
      p.x = Math.random() * width;
    }
    // Wrap horizontal
    if (p.x < -20)       p.x = width + 10;
    if (p.x > width + 20) p.x = -10;
  }

  function drawParticle(p) {
    const { r, g, b } = CONFIG.baseColor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${r},${g},${b},${p.opacity})`;
    ctx.fill();
  }

  function drawConnections() {
    const maxDist = CONFIG.connectionDist;
    const { r, g, b } = CONFIG.baseColor;
    const len = particles.length;

    for (let i = 0; i < len; i++) {
      for (let j = i + 1; j < len; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < maxDist) {
          const alpha = (1 - dist / maxDist) * 0.2; // subtle lines
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
  }

  function frame() {
    if (document.hidden) {
      animId = requestAnimationFrame(frame);
      return;
    }

    ctx.clearRect(0, 0, width, height);

    // Update & draw particles
    for (const p of particles) {
      updateParticle(p);
      drawParticle(p);
    }

    // Draw connecting lines
    drawConnections();

    animId = requestAnimationFrame(frame);
  }

  /* ───────── Public API ───────── */

  function init() {
    canvas = document.getElementById('particles-canvas');
    if (!canvas) return;

    ctx = canvas.getContext('2d');
    resize();
    initParticles();

    // Start loop
    animId = requestAnimationFrame(frame);

    // Resize handler (debounced)
    let resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        resize();
        // Re-distribute particles that fell off-screen
        for (const p of particles) {
          if (p.x > width)  p.x = Math.random() * width;
          if (p.y > height) p.y = Math.random() * height;
        }
      }, 200);
    }, { passive: true });

    // Visibility API — pause rendering when tab hidden
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !animId) {
        animId = requestAnimationFrame(frame);
      }
    });
  }

  function destroy() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
    particles = [];
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  /* ───────── Export ───────── */
  window.KrohParticles = { init: init, destroy: destroy };
})();
