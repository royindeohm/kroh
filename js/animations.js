'use strict';

/**
 * KROH Animations — Master animation controller
 *
 * Features:
 *  1. Scroll Reveals   — [data-reveal] elements fade/slide in on viewport entry
 *  2. Stagger Children — [data-stagger] parents reveal children one-by-one
 *  3. Text Reveal      — .text-reveal splits text into chars with stagger
 *  4. Parallax         — [data-parallax] elements translate on scroll
 *  5. Counter          — .counter[data-target] animates numbers on reveal
 */
;(function () {
  /* ===================================================================
   * 1. SCROLL REVEALS
   * =================================================================== */

  function initScrollReveals() {
    const reveals = document.querySelectorAll('[data-reveal]');
    if (!reveals.length) return;

    const observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          const el = entry.target;

          // Apply custom delay if specified
          const delay = el.getAttribute('data-reveal-delay');
          if (delay) {
            el.style.transitionDelay = delay + 'ms';
          }

          el.classList.add('revealed');
          obs.unobserve(el);
        }
      });
    }, {
      threshold: 0.15,
      rootMargin: '0px 0px -50px 0px',
    });

    reveals.forEach(function (el) { observer.observe(el); });
  }

  /* ===================================================================
   * 2. STAGGER CHILDREN
   * =================================================================== */

  function initStaggerChildren() {
    const parents = document.querySelectorAll('[data-stagger]');
    if (!parents.length) return;

    const observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          const parent = entry.target;
          const staggerDelay = parseInt(parent.getAttribute('data-stagger-delay'), 10) || 100;
          const children = parent.children;

          Array.from(children).forEach(function (child, i) {
            setTimeout(function () {
              child.classList.add('revealed');
            }, i * staggerDelay);
          });

          obs.unobserve(parent);
        }
      });
    }, {
      threshold: 0.15,
    });

    parents.forEach(function (el) { observer.observe(el); });
  }

  /* ===================================================================
   * 3. CHARACTER-BY-CHARACTER TEXT REVEAL
   * =================================================================== */

  function initTextReveal() {
    const elements = document.querySelectorAll('.text-reveal');
    if (!elements.length) return;

    // Split each element's text into char spans
    elements.forEach(function (el) {
      const text = el.textContent.trim();
      el.textContent = '';
      el.setAttribute('aria-label', text);  // Accessibility

      for (let i = 0; i < text.length; i++) {
        const span = document.createElement('span');
        span.classList.add('char');
        span.textContent = text[i] === ' ' ? '\u00A0' : text[i]; // preserve spaces
        span.style.transitionDelay = (i * 40) + 'ms';
        el.appendChild(span);
      }
    });

    // Observe each text-reveal element
    const observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          const el = entry.target;
          el.classList.add('revealed');
          obs.unobserve(el);
        }
      });
    }, {
      threshold: 0.15,
    });

    elements.forEach(function (el) { observer.observe(el); });
  }

  /* ===================================================================
   * 4. PARALLAX
   * =================================================================== */

  function initParallax() {
    const parallaxEls = document.querySelectorAll('[data-parallax]');
    if (!parallaxEls.length) return;

    let ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(function () {
        const scrollY = window.pageYOffset;
        const viewH   = window.innerHeight;

        parallaxEls.forEach(function (el) {
          const rect  = el.getBoundingClientRect();
          const speed = parseFloat(el.getAttribute('data-parallax')) || 0.3;

          // Only apply when element is near the viewport (within 1 screen above/below)
          if (rect.top < viewH + 200 && rect.bottom > -200) {
            const offset = (scrollY - (el.offsetTop - viewH)) * speed;
            el.style.transform = 'translate3d(0,' + offset + 'px,0)';
          }
        });

        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); // initial position
  }

  /* ===================================================================
   * 5. COUNTER ANIMATION
   * =================================================================== */

  function initCounters() {
    const counters = document.querySelectorAll('.counter[data-target]');
    if (!counters.length) return;

    /**
     * Easing function — ease-out cubic
     */
    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function animateCounter(el) {
      const target   = parseInt(el.getAttribute('data-target'), 10);
      const suffix   = el.getAttribute('data-suffix') || '';
      const duration = 2000;  // 2 seconds
      const start    = performance.now();

      function step(now) {
        const elapsed  = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const value    = Math.round(easeOutCubic(progress) * target);

        el.textContent = value + suffix;

        if (progress < 1) {
          requestAnimationFrame(step);
        }
      }

      requestAnimationFrame(step);
    }

    const observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.5,
    });

    counters.forEach(function (el) { observer.observe(el); });
  }

  /* ===================================================================
   * PUBLIC API
   * =================================================================== */

  function init() {
    initScrollReveals();
    initStaggerChildren();
    initTextReveal();
    initParallax();
    initCounters();
  }

  window.KrohAnimations = { init: init };
})();
