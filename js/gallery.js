'use strict';

/**
 * KROH Gallery — Filter grid + Lightbox
 *
 * HTML contract:
 *   .gallery__filter-btn[data-filter]  — filter buttons
 *   #gallery-grid                      — grid container
 *   .gallery__item[data-category]      — individual items
 *   .gallery__item img                 — the image inside each item
 *
 * Dynamically creates lightbox overlay if not present in DOM.
 */
;(function () {
  /* ───────── State ───────── */
  let filterBtns, galleryGrid, items;
  let lightbox, lightboxImg, lightboxClose, lightboxPrev, lightboxNext;
  let lightboxCurrent, lightboxTotal;
  let filteredImages = [];
  let currentIndex   = 0;

  /* ───────── Filter ───────── */

  function filterGallery(category) {
    items.forEach(function (item) {
      const cat = item.getAttribute('data-category');
      if (category === 'all' || cat === category) {
        item.classList.remove('hidden');
      } else {
        item.classList.add('hidden');
      }
    });

    // Rebuild filtered image list for lightbox
    buildFilteredImages();
  }

  function buildFilteredImages() {
    filteredImages = [];
    items.forEach(function (item) {
      if (!item.classList.contains('hidden')) {
        const img = item.querySelector('img');
        if (img) {
          filteredImages.push({
            src: img.getAttribute('src') || img.getAttribute('data-src'),
            alt: img.getAttribute('alt') || '',
          });
        }
      }
    });
  }

  function handleFilterClick(e) {
    const btn = e.currentTarget;
    const filter = btn.getAttribute('data-filter');

    // Update active state
    filterBtns.forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');

    filterGallery(filter);
  }

  /* ───────── Lightbox ───────── */

  function ensureLightbox() {
    lightbox = document.getElementById('lightbox');
    if (lightbox) {
      lightboxImg     = document.getElementById('lightbox-img');
      lightboxClose   = lightbox.querySelector('.lightbox__close');
      lightboxPrev    = lightbox.querySelector('.lightbox__prev');
      lightboxNext    = lightbox.querySelector('.lightbox__next');
      lightboxCurrent = document.getElementById('lightbox-current');
      lightboxTotal   = document.getElementById('lightbox-total');
      return;
    }

    // Create lightbox DOM
    lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.id = 'lightbox';
    lightbox.innerHTML =
      '<button class="lightbox__close" aria-label="Close">&times;</button>' +
      '<button class="lightbox__prev" aria-label="Previous">&#8249;</button>' +
      '<button class="lightbox__next" aria-label="Next">&#8250;</button>' +
      '<img class="lightbox__img" id="lightbox-img" alt="">' +
      '<div class="lightbox__counter">' +
        '<span id="lightbox-current">1</span> / <span id="lightbox-total">1</span>' +
      '</div>';

    document.body.appendChild(lightbox);

    lightboxImg     = document.getElementById('lightbox-img');
    lightboxClose   = lightbox.querySelector('.lightbox__close');
    lightboxPrev    = lightbox.querySelector('.lightbox__prev');
    lightboxNext    = lightbox.querySelector('.lightbox__next');
    lightboxCurrent = document.getElementById('lightbox-current');
    lightboxTotal   = document.getElementById('lightbox-total');
  }

  function openLightbox(index) {
    if (!filteredImages.length) return;

    currentIndex = index;
    updateLightboxImage();
    lightbox.classList.add('active');
    document.body.classList.add('no-scroll');
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.classList.remove('no-scroll');
  }

  function updateLightboxImage() {
    if (!filteredImages[currentIndex]) return;

    // Add transition class
    lightboxImg.classList.add('lightbox__img--transitioning');

    setTimeout(function () {
      lightboxImg.src = filteredImages[currentIndex].src;
      lightboxImg.alt = filteredImages[currentIndex].alt;
      lightboxCurrent.textContent = currentIndex + 1;
      lightboxTotal.textContent   = filteredImages.length;

      lightboxImg.classList.remove('lightbox__img--transitioning');
    }, 150);
  }

  function nextImage() {
    currentIndex = (currentIndex + 1) % filteredImages.length;
    updateLightboxImage();
  }

  function prevImage() {
    currentIndex = (currentIndex - 1 + filteredImages.length) % filteredImages.length;
    updateLightboxImage();
  }

  /* ───────── Event Binding ───────── */

  function bindLightboxEvents() {
    // Close
    lightboxClose.addEventListener('click', closeLightbox);

    // Prev / Next
    lightboxPrev.addEventListener('click', function (e) {
      e.stopPropagation();
      prevImage();
    });
    lightboxNext.addEventListener('click', function (e) {
      e.stopPropagation();
      nextImage();
    });

    // Backdrop click
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    // Keyboard
    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('active')) return;

      switch (e.key) {
        case 'Escape':
          closeLightbox();
          break;
        case 'ArrowLeft':
          prevImage();
          break;
        case 'ArrowRight':
          nextImage();
          break;
      }
    });
  }

  function bindGalleryItemClicks() {
    items.forEach(function (item) {
      item.addEventListener('click', function () {
        if (item.classList.contains('hidden')) return;

        // Determine index within filtered set
        const img = item.querySelector('img');
        const src = img ? (img.getAttribute('src') || img.getAttribute('data-src')) : '';

        const idx = filteredImages.findIndex(function (fi) { return fi.src === src; });
        openLightbox(idx >= 0 ? idx : 0);
      });
    });
  }

  /* ───────── Init ───────── */

  function init() {
    filterBtns  = document.querySelectorAll('.gallery__filter-btn');
    galleryGrid = document.getElementById('gallery-grid');

    if (!galleryGrid) return;

    items = galleryGrid.querySelectorAll('.gallery__item');

    // Filter buttons
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', handleFilterClick);
    });

    // Build initial filtered list
    buildFilteredImages();

    // Lightbox
    ensureLightbox();
    bindLightboxEvents();
    bindGalleryItemClicks();
  }

  /* ───────── Export ───────── */
  window.KrohGallery = { init: init };
})();
