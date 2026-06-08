'use strict';

/**
 * KROH Testimonials — Auto-sliding carousel with dots, touch, responsive
 *
 * HTML contract:
 *   #testimonials-track           — sliding track container
 *   .testimonial-card             — individual cards
 *   #testimonials-prev / -next    — navigation arrows
 *   #testimonials-dots            — dot indicators (generated dynamically)
 *
 * Responsive:
 *   mobile  (< 768px)  → 1 card
 *   tablet  (768-1023)  → 2 cards
 *   desktop (≥ 1024)    → 3 cards
 */
;(function () {
  /* ───────── State ───────── */
  let track, cards, prevBtn, nextBtn, dotsContainer;
  let currentSlide  = 0;
  let slidesPerView = 3;
  let cardWidth     = 0;
  let gap           = 24;     // CSS gap in px
  let autoTimer     = null;
  let isHovered     = false;

  // Touch
  let touchStartX = 0;
  let touchEndX   = 0;
  let touchStartY = 0;
  let isSwiping   = false;

  const AUTO_INTERVAL = 5000; // 5 seconds

  /* ───────── Helpers ───────── */

  function getSlidesPerView() {
    const w = window.innerWidth;
    if (w < 768)  return 1;
    if (w < 1024) return 2;
    return 3;
  }

  function getTotalDots() {
    return Math.max(1, cards.length - slidesPerView + 1);
  }

  function clampSlide(n) {
    return Math.max(0, Math.min(n, cards.length - slidesPerView));
  }

  /* ───────── Layout ───────── */

  function calculateDimensions() {
    slidesPerView = getSlidesPerView();

    if (!track || !cards.length) return;

    // Card width = (track width - gaps) / slidesPerView
    const trackWidth = track.parentElement ? track.parentElement.offsetWidth : track.offsetWidth;
    const totalGaps  = (slidesPerView - 1) * gap;
    cardWidth = (trackWidth - totalGaps) / slidesPerView;

    // Apply width to each card
    cards.forEach(function (card) {
      card.style.minWidth = cardWidth + 'px';
      card.style.maxWidth = cardWidth + 'px';
    });

    // Re-set gap on track
    track.style.gap = gap + 'px';
  }

  function goToSlide(n, instant) {
    currentSlide = clampSlide(n);
    const offset = currentSlide * (cardWidth + gap);
    track.style.transition = instant ? 'none' : 'transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
    track.style.transform  = 'translateX(-' + offset + 'px)';
    updateDots();
  }

  /* ───────── Dots ───────── */

  function createDots() {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = '';

    const totalDots = getTotalDots();
    for (let i = 0; i < totalDots; i++) {
      const dot = document.createElement('button');
      dot.className = 'testimonials__dot';
      dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
      dot.addEventListener('click', function () {
        goToSlide(i);
        resetAutoSlide();
      });
      dotsContainer.appendChild(dot);
    }

    updateDots();
  }

  function updateDots() {
    if (!dotsContainer) return;
    const dots = dotsContainer.querySelectorAll('.testimonials__dot');
    dots.forEach(function (dot, i) {
      dot.classList.toggle('active', i === currentSlide);
    });
  }

  /* ───────── Navigation ───────── */

  function nextSlide() {
    if (currentSlide >= cards.length - slidesPerView) {
      // Infinite loop → go back to start
      goToSlide(0);
    } else {
      goToSlide(currentSlide + 1);
    }
  }

  function prevSlide() {
    if (currentSlide <= 0) {
      // Infinite loop → go to last valid slide
      goToSlide(cards.length - slidesPerView);
    } else {
      goToSlide(currentSlide - 1);
    }
  }

  /* ───────── Auto-slide ───────── */

  function startAutoSlide() {
    stopAutoSlide();
    autoTimer = setInterval(function () {
      if (!isHovered) nextSlide();
    }, AUTO_INTERVAL);
  }

  function stopAutoSlide() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function resetAutoSlide() {
    stopAutoSlide();
    startAutoSlide();
  }

  /* ───────── Touch Swipe ───────── */

  function onTouchStart(e) {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
    isSwiping   = false;
  }

  function onTouchMove(e) {
    const dx = Math.abs(e.changedTouches[0].screenX - touchStartX);
    const dy = Math.abs(e.changedTouches[0].screenY - touchStartY);
    // Only prevent default if horizontal swipe dominates
    if (dx > dy && dx > 10) {
      isSwiping = true;
      e.preventDefault();
    }
  }

  function onTouchEnd(e) {
    if (!isSwiping) return;

    touchEndX = e.changedTouches[0].screenX;
    const diff = touchStartX - touchEndX;

    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        nextSlide();
      } else {
        prevSlide();
      }
      resetAutoSlide();
    }
  }

  /* ───────── Resize ───────── */

  let resizeTimer;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      calculateDimensions();
      createDots();
      goToSlide(clampSlide(currentSlide), true);
    }, 200);
  }

  /* ───────── Init ───────── */

  function init() {
    track         = document.getElementById('testimonials-track');
    prevBtn       = document.getElementById('testimonials-prev');
    nextBtn       = document.getElementById('testimonials-next');
    dotsContainer = document.getElementById('testimonials-dots');

    if (!track) return;

    cards = track.querySelectorAll('.testimonial-card');
    if (!cards.length) return;

    // Initial layout
    calculateDimensions();
    createDots();
    goToSlide(0, true);

    // Arrow buttons
    if (prevBtn) prevBtn.addEventListener('click', function () { prevSlide(); resetAutoSlide(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { nextSlide(); resetAutoSlide(); });

    // Hover pause
    var carousel = track.parentElement || track;
    carousel.addEventListener('mouseenter', function () { isHovered = true; });
    carousel.addEventListener('mouseleave', function () { isHovered = false; });

    // Touch
    track.addEventListener('touchstart',  onTouchStart, { passive: true });
    track.addEventListener('touchmove',   onTouchMove,  { passive: false });
    track.addEventListener('touchend',    onTouchEnd,   { passive: true });

    // Resize
    window.addEventListener('resize', onResize, { passive: true });

    // Start auto-slide
    startAutoSlide();
  }

  /* ───────── Export ───────── */
  window.KrohTestimonials = { init: init };
})();
