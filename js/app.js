'use strict';

/**
 * KROH App — Main orchestrator
 *
 * Initialises all modules on DOMContentLoaded:
 *   1. Loading screen dismissal
 *   2. KrohParticles
 *   3. KrohNavigation
 *   4. KrohAnimations
 *   5. KrohGallery
 *   6. KrohTestimonials
 *   7. KrohBooking
 *   8. Scroll-to-top button
 *   9. Lazy image loading
 *  10. Copyright year
 */
;(function () {

  /* ───────── Helpers ───────── */

  /**
   * Debounce utility
   */
  function debounce(fn, delay) {
    let timer;
    return function () {
      var context = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(context, args); }, delay);
    };
  }

  /* ===================================================================
   * 1. LOADING SCREEN
   * =================================================================== */

  function dismissLoader() {
    var loader = document.getElementById('loader');
    if (!loader) {
      document.body.classList.remove('loading');
      return;
    }

    loader.classList.add('loader--hidden');

    // Remove from DOM after transition
    setTimeout(function () {
      if (loader.parentNode) loader.parentNode.removeChild(loader);
      document.body.classList.remove('loading');
    }, 800);
  }

  function initLoader() {
    // Wait for fonts + minimum display time
    var minTime = new Promise(function (resolve) {
      setTimeout(resolve, 2500);
    });

    var fontsReady;
    if (document.fonts && document.fonts.ready) {
      fontsReady = document.fonts.ready;
    } else {
      fontsReady = Promise.resolve();
    }

    Promise.all([minTime, fontsReady])
      .then(dismissLoader)
      .catch(dismissLoader); // dismiss even on error
  }

  /* ===================================================================
   * 2. SCROLL-TO-TOP BUTTON
   * =================================================================== */

  function initScrollTop() {
    // Create button
    var btn = document.createElement('button');
    btn.className = 'scroll-top';
    btn.setAttribute('aria-label', 'Scroll to top');
    btn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<polyline points="18 15 12 9 6 15"></polyline>' +
      '</svg>';

    document.body.appendChild(btn);

    // Show / hide on scroll
    var visible = false;
    window.addEventListener('scroll', debounce(function () {
      var scrollY = window.pageYOffset || document.documentElement.scrollTop;
      if (scrollY > 500 && !visible) {
        btn.classList.add('visible');
        visible = true;
      } else if (scrollY <= 500 && visible) {
        btn.classList.remove('visible');
        visible = false;
      }
    }, 100), { passive: true });

    // Click handler
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ===================================================================
   * 3. LAZY IMAGE LOADING
   * =================================================================== */

  function initLazyImages() {
    var images = document.querySelectorAll('img[data-src]');
    if (!images.length) return;

    if (!('IntersectionObserver' in window)) {
      // Fallback: load all images immediately
      images.forEach(function (img) {
        img.src = img.getAttribute('data-src');
        img.classList.add('loaded');
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var img = entry.target;
          var dataSrc = img.getAttribute('data-src');
          if (dataSrc) {
            img.src = dataSrc;
            img.removeAttribute('data-src');
            img.addEventListener('load', function () {
              img.classList.add('loaded');
            });
            // Fallback if image is already cached
            if (img.complete) img.classList.add('loaded');
          }
          obs.unobserve(img);
        }
      });
    }, {
      rootMargin: '200px 0px', // load 200px before entering viewport
      threshold : 0,
    });

    images.forEach(function (img) { observer.observe(img); });
  }

  /* ===================================================================
   * 4. COPYRIGHT YEAR
   * =================================================================== */

  function setCopyrightYear() {
    var el = document.getElementById('current-year');
    if (el) {
      el.textContent = new Date().getFullYear();
    }
  }

  /* ===================================================================
   * 5. RESPONSIVE RESIZE HANDLER
   * =================================================================== */

  function initResizeHandler() {
    window.addEventListener('resize', debounce(function () {
      // Dispatch a custom event other modules can listen to if needed
      document.dispatchEvent(new CustomEvent('kroh:resize'));
    }, 250), { passive: true });
  }

  /* ===================================================================
   * 6. SERVICES TAB SWITCHER
   * =================================================================== */

  function initServiceTabs() {
    var tabBtns = document.querySelectorAll('.services__tab-btn');
    var panels = document.querySelectorAll('.services__tab-panel');
    if (!tabBtns.length) return;

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetTab = btn.getAttribute('data-tab');

        // Toggle active button class
        tabBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');

        // Toggle active panel class
        panels.forEach(function (panel) {
          if (panel.id === 'services-' + targetTab) {
            panel.classList.add('active');
          } else {
            panel.classList.remove('active');
          }
        });
      });
    });
  }

  /* ===================================================================
   * MAIN INIT
   * =================================================================== */

  document.addEventListener('DOMContentLoaded', function () {
    // 1. Loading screen
    initLoader();

    // 2. Particles
    if (window.KrohParticles && typeof window.KrohParticles.init === 'function') {
      window.KrohParticles.init();
    }

    // 3. Navigation
    if (window.KrohNavigation && typeof window.KrohNavigation.init === 'function') {
      window.KrohNavigation.init();
    }

    // 4. Animations
    if (window.KrohAnimations && typeof window.KrohAnimations.init === 'function') {
      window.KrohAnimations.init();
    }

    // 5. Gallery
    if (window.KrohGallery && typeof window.KrohGallery.init === 'function') {
      window.KrohGallery.init();
    }

    // 6. Testimonials
    if (window.KrohTestimonials && typeof window.KrohTestimonials.init === 'function') {
      window.KrohTestimonials.init();
    }

    // 7. Booking
    if (window.KrohBooking && typeof window.KrohBooking.init === 'function') {
      window.KrohBooking.init();
    }

    // 8. Scroll-to-top
    initScrollTop();

    // 9. Lazy images
    initLazyImages();

    // 10. Copyright year
    setCopyrightYear();

    // 11. Resize handler
    initResizeHandler();

    // 12. Service Tabs
    initServiceTabs();
  });

})();
