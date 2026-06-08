'use strict';

/**
 * KROH Navigation — Sticky nav, mobile menu, scroll behaviour
 *
 * HTML contract:
 *   <nav class="navbar" id="navbar">
 *     .navbar__link[href="#section"]  — navigation links
 *     .navbar__link--cta             — CTA button
 *     #nav-menu                      — mobile slide-out menu
 *     #nav-toggle                    — hamburger button
 *   </nav>
 *
 * Classes toggled:
 *   navbar--scrolled    (scroll > 80px)
 *   navbar--hidden      (scroll down → hide, scroll up → show)
 *   navbar__link--active (link matching visible section)
 *   active              (on #nav-menu and #nav-toggle for mobile open state)
 *   no-scroll           (on body when mobile menu open)
 */
;(function () {
  /* ───────── State ───────── */
  let navbar, navMenu, navToggle, navLinks;
  let lastScrollY   = 0;
  let scrollDelta    = 0;
  const SCROLL_THRESHOLD = 80;
  const HIDE_DELTA       = 8;   // px before we toggle hide
  let ticking = false;

  /* ───────── Sticky & Hide / Show ───────── */

  function handleScroll() {
    const currentY = window.pageYOffset || document.documentElement.scrollTop;

    // Scrolled class (glassmorphism trigger)
    if (currentY > SCROLL_THRESHOLD) {
      navbar.classList.add('navbar--scrolled');
    } else {
      navbar.classList.remove('navbar--scrolled');
    }

    // Direction-based hide / show
    const diff = currentY - lastScrollY;
    if (Math.abs(diff) < HIDE_DELTA) {
      lastScrollY = currentY;
      ticking = false;
      return;
    }

    if (diff > 0 && currentY > 200) {
      // Scrolling DOWN — hide
      navbar.classList.add('navbar--hidden');
    } else {
      // Scrolling UP — show
      navbar.classList.remove('navbar--hidden');
    }

    lastScrollY = currentY;
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(handleScroll);
      ticking = true;
    }
  }

  /* ───────── Active Section Detection ───────── */

  function setupActiveSection() {
    const sections = [];
    navLinks.forEach(function (link) {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        const el = document.querySelector(href);
        if (el) sections.push({ el: el, link: link });
      }
    });

    if (!sections.length) return;

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          // Remove active from all
          navLinks.forEach(function (l) { l.classList.remove('navbar__link--active'); });
          // Add active to matching link
          const match = sections.find(function (s) { return s.el === entry.target; });
          if (match) match.link.classList.add('navbar__link--active');
        }
      });
    }, {
      rootMargin: '-20% 0px -60% 0px',
      threshold : 0,
    });

    sections.forEach(function (s) { observer.observe(s.el); });
  }

  /* ───────── Smooth Scroll ───────── */

  function smoothScrollTo(target) {
    const el = document.querySelector(target);
    if (!el) return;

    const navHeight = navbar ? navbar.offsetHeight : 0;
    const top = el.getBoundingClientRect().top + window.pageYOffset - navHeight;

    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  function handleLinkClick(e) {
    const href = e.currentTarget.getAttribute('href');
    if (href && href.startsWith('#')) {
      e.preventDefault();
      smoothScrollTo(href);
      closeMobileMenu();
    }
  }

  /* ───────── Mobile Menu ───────── */

  function openMobileMenu() {
    navMenu.classList.add('active');
    navToggle.classList.add('active');
    document.body.classList.add('no-scroll');
  }

  function closeMobileMenu() {
    navMenu.classList.remove('active');
    navToggle.classList.remove('active');
    document.body.classList.remove('no-scroll');
  }

  function toggleMobileMenu() {
    if (navMenu.classList.contains('active')) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  }

  /* ───────── Init ───────── */

  function init() {
    navbar    = document.getElementById('navbar');
    navMenu   = document.getElementById('nav-menu');
    navToggle = document.getElementById('nav-toggle');

    if (!navbar) return;

    navLinks = document.querySelectorAll('.navbar__link');

    // Scroll events
    window.addEventListener('scroll', onScroll, { passive: true });

    // Active section
    setupActiveSection();

    // Link clicks — smooth scroll
    navLinks.forEach(function (link) {
      link.addEventListener('click', handleLinkClick);
    });

    // Mobile toggle
    if (navToggle) {
      navToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleMobileMenu();
      });
    }

    // Close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMobileMenu();
    });

    // Close on click outside
    document.addEventListener('click', function (e) {
      if (navMenu && navMenu.classList.contains('active')) {
        const isMenu   = navMenu.contains(e.target);
        const isToggle = navToggle && navToggle.contains(e.target);
        if (!isMenu && !isToggle) closeMobileMenu();
      }
    });
  }

  /* ───────── Export ───────── */
  window.KrohNavigation = { init: init };
})();
