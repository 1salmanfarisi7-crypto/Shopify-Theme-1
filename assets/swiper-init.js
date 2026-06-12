/**
 * swiper-init.js
 * Centralized Swiper manager for Luxe Theme
 * Handles: logo carousel, lazy init, section editor events
 */

(function () {
  'use strict';

  window.LuxeTheme = window.LuxeTheme || {};
  window.LuxeTheme.swipers = window.LuxeTheme.swipers || {};

  // ─── Logo Carousel ──────────────────────────────────────────────────────────
  function initLogoSwipers() {
    document.querySelectorAll('[data-swiper-id^="logos-"]').forEach(function (el) {
      const id = el.dataset.swiperId;
      if (window.LuxeTheme.swipers[id]) return; // already init'd
      window.LuxeTheme.swipers[id] = new Swiper(el, {
        slidesPerView: 'auto',
        spaceBetween: 40,
        loop: true,
        grabCursor: true,
        speed: 3000,
        autoplay: {
          delay: 0,
          disableOnInteraction: false,
          pauseOnMouseEnter: true
        },
        freeMode: {
          enabled: true,
          momentumBounce: false
        }
      });
    });
  }

  // ─── Generic [data-swiper] auto-init ────────────────────────────────────────
  function initGenericSwipers() {
    document.querySelectorAll('[data-swiper]').forEach(function (el) {
      const id = el.dataset.swiperId;
      // Skip if already initialized by section JS or logo swiper
      if (id && window.LuxeTheme.swipers[id]) return;
      if (el.swiper) return; // already has swiper instance

      // Only init if the el has not been handled by specific section JS
      if (el.closest('[id^="product-main"]') ||
          el.closest('[id^="product-thumb"]') ||
          el.closest('.testimonials-swiper') ||
          el.closest('.related-swiper') ||
          el.closest('.blog-swiper')) return;
    });
  }

  // ─── Product Card Quick-View Swiper ─────────────────────────────────────────
  // Initialized inline in product-card snippet; nothing to do here.

  // ─── Section editor helpers ──────────────────────────────────────────────────
  document.addEventListener('shopify:section:load', function (e) {
    if (typeof Swiper === 'undefined') return;
    // Re-init any swiper inside the loaded section
    const swipers = e.target.querySelectorAll('[data-swiper]');
    swipers.forEach(function (el) {
      const id = el.dataset.swiperId;
      if (id && window.LuxeTheme.swipers[id]) {
        window.LuxeTheme.swipers[id].destroy(true, true);
        delete window.LuxeTheme.swipers[id];
      }
    });
    initLogoSwipers();
  });

  document.addEventListener('shopify:section:unload', function (e) {
    const swipers = e.target.querySelectorAll('[data-swiper]');
    swipers.forEach(function (el) {
      const id = el.dataset.swiperId;
      if (id && window.LuxeTheme.swipers[id]) {
        window.LuxeTheme.swipers[id].destroy(true, true);
        delete window.LuxeTheme.swipers[id];
      }
    });
  });

  // ─── Boot ────────────────────────────────────────────────────────────────────
  function boot() {
    if (typeof Swiper === 'undefined') {
      // Swiper may load async; retry
      let retries = 0;
      const interval = setInterval(function () {
        retries++;
        if (typeof Swiper !== 'undefined') {
          clearInterval(interval);
          initLogoSwipers();
          initGenericSwipers();
        }
        if (retries > 20) clearInterval(interval);
      }, 150);
      return;
    }
    initLogoSwipers();
    initGenericSwipers();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
