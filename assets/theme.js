/**
 * LUXE THEME — theme.js
 * Core theme functionality
 */

(function () {
  'use strict';

  /* ---- Scroll Reveal ---- */
  function initReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('revealed'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    els.forEach(el => io.observe(el));
  }

  /* ---- Sticky Header ---- */
  function initStickyHeader() {
    const header = document.querySelector('.site-header');
    if (!header) return;
    let lastY = 0;
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      header.classList.toggle('header-scrolled', y > 10);
      lastY = y;
    }, { passive: true });
  }

  /* ---- Image Lazy Loading ---- */
  function initLazyImages() {
    if ('loading' in HTMLImageElement.prototype) return; // Native lazy load
    const imgs = document.querySelectorAll('img[loading="lazy"]');
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const img = e.target;
          if (img.dataset.src) img.src = img.dataset.src;
          io.unobserve(img);
        }
      });
    });
    imgs.forEach(img => io.observe(img));
  }

  /* ---- Image Zoom ---- */
  function initImageZoom() {
    document.querySelectorAll('.zoom-container').forEach(container => {
      container.addEventListener('click', function (e) {
        this.classList.toggle('zoomed');
        if (!this.classList.contains('zoomed')) return;
        const rect = this.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        this.style.setProperty('--zoom-x', x + '%');
        this.style.setProperty('--zoom-y', y + '%');
      });
      container.addEventListener('mousemove', function (e) {
        if (!this.classList.contains('zoomed')) return;
        const rect = this.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        this.style.setProperty('--zoom-x', x + '%');
        this.style.setProperty('--zoom-y', y + '%');
      });
    });
  }

  /* ---- Countdown Timer ---- */
  function initCountdowns() {
    document.querySelectorAll('[data-countdown]').forEach(el => {
      const target = new Date(el.dataset.countdown).getTime();
      if (isNaN(target)) return;
      function tick() {
        const now = Date.now();
        const diff = target - now;
        if (diff <= 0) { el.innerHTML = '<span>Offer ended</span>'; return; }
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        const fmt = n => String(n).padStart(2, '0');
        ['days','hours','minutes','seconds'].forEach((unit, i) => {
          const v = [d, h, m, s][i];
          const span = el.querySelector(`[data-unit="${unit}"]`);
          if (span) span.textContent = fmt(v);
        });
      }
      tick();
      setInterval(tick, 1000);
    });
  }

  /* ---- Before/After Slider ---- */
  function initBeforeAfter() {
    document.querySelectorAll('.before-after').forEach(el => {
      const slider = el.querySelector('.ba-slider');
      const divider = el.querySelector('.ba-divider');
      if (!slider || !divider) return;
      let dragging = false;
      function setPosition(x) {
        const rect = el.getBoundingClientRect();
        let pct = ((x - rect.left) / rect.width) * 100;
        pct = Math.min(95, Math.max(5, pct));
        slider.style.width = pct + '%';
        divider.style.left = pct + '%';
      }
      divider.addEventListener('mousedown', () => dragging = true);
      divider.addEventListener('touchstart', () => dragging = true, { passive: true });
      window.addEventListener('mousemove', e => { if (dragging) setPosition(e.clientX); });
      window.addEventListener('touchmove', e => { if (dragging) setPosition(e.touches[0].clientX); }, { passive: true });
      window.addEventListener('mouseup',  () => dragging = false);
      window.addEventListener('touchend', () => dragging = false);
    });
  }

  /* ---- Toast Notification ---- */
  window.LuxeTheme = window.LuxeTheme || {};
  window.LuxeTheme.showToast = function (message, duration = 3000) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, duration);
  };

  /* ---- Predictive Search ---- */
  window.LuxeTheme.initPredictiveSearch = function () {
    const inputs = document.querySelectorAll('[data-predictive-search]');
    inputs.forEach(input => {
      let timer;
      const results = input.closest('[data-search-wrapper]')?.querySelector('[data-search-results]');
      if (!results) return;
      input.addEventListener('input', () => {
        clearTimeout(timer);
        const q = input.value.trim();
        if (q.length < 2) { results.innerHTML = ''; results.hidden = true; return; }
        timer = setTimeout(async () => {
          try {
            const res = await fetch(`/search/suggest.json?q=${encodeURIComponent(q)}&resources[type]=product,collection,article&resources[limit]=5`);
            const data = await res.json();
            renderSearchResults(results, data.resources.results);
          } catch {}
        }, 300);
      });
    });
  };

  function renderSearchResults(container, results) {
    const { products = [], collections = [], articles = [] } = results;
    if (!products.length && !collections.length && !articles.length) {
      container.innerHTML = '<p class="search-empty">No results found</p>';
      container.hidden = false;
      return;
    }
    let html = '';
    if (products.length) {
      html += '<div class="search-group"><p class="search-group-title">Products</p>';
      products.slice(0, 4).forEach(p => {
        html += `<a href="${p.url}" class="search-item">
          <img src="${p.featured_image?.url || ''}" alt="${p.title}" width="48" height="48" loading="lazy">
          <div><p class="search-item-title">${p.title}</p><p class="search-item-price">${p.price_min}</p></div>
        </a>`;
      });
      html += '</div>';
    }
    container.innerHTML = html;
    container.hidden = false;
  }

  /* ---- Variant Picker Helper ---- */
  window.LuxeTheme.updateVariant = function (form, variantId) {
    const variantInput = form.querySelector('[name="id"]');
    if (variantInput) variantInput.value = variantId;
    const addBtn = form.querySelector('[data-add-to-cart]');
    const priceEl = form.closest('[data-product-section]')?.querySelector('[data-price]');
    // Dispatch custom event for other components to listen
    form.dispatchEvent(new CustomEvent('variant:changed', { detail: { variantId }, bubbles: true }));
  };

  /* ---- Init all on DOMContentLoaded ---- */
  document.addEventListener('DOMContentLoaded', () => {
    initReveal();
    initStickyHeader();
    initLazyImages();
    initImageZoom();
    initCountdowns();
    initBeforeAfter();
    window.LuxeTheme.initPredictiveSearch();
  });

  /* ---- Shopify Theme Editor events ---- */
  document.addEventListener('shopify:section:load', (e) => {
    initReveal();
    initCountdowns();
    initBeforeAfter();
    // Re-init Swipers for loaded section
    if (window.LuxeTheme.swipers) {
      const section = e.target;
      section.querySelectorAll('[data-swiper]').forEach(el => {
        const id = el.dataset.swiperId;
        if (id && window.LuxeTheme.swipers[id]) {
          window.LuxeTheme.swipers[id].destroy(true, true);
        }
        window.LuxeTheme.initSwiper(el);
      });
    }
  });

  document.addEventListener('shopify:section:unload', () => {
    // Cleanup handled per-swiper
  });

})();
