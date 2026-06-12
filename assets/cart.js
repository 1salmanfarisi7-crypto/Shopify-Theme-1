/**
 * LUXE THEME — cart.js
 * Ajax Cart, Cart Drawer, Quantity Controls
 */

(function () {
  'use strict';

  const LuxeCart = {
    state: {
      cart: null,
      isLoading: false
    },

    /* ---- API Helpers ---- */
    async fetch(url, options = {}) {
      const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        ...options
      });
      if (!res.ok) throw new Error(`Cart error: ${res.status}`);
      return res.json();
    },

    async getCart() {
      this.state.cart = await this.fetch('/cart.json');
      return this.state.cart;
    },

    async addItem(variantId, quantity = 1, properties = {}) {
      this.state.isLoading = true;
      this.setLoading(true);
      try {
        const data = await this.fetch('/cart/add.json', {
          method: 'POST',
          body: JSON.stringify({ id: variantId, quantity, properties })
        });
        await this.getCart();
        this.renderCart();
        this.openDrawer();
        window.LuxeTheme?.showToast?.('Added to cart');
        return data;
      } catch (err) {
        window.LuxeTheme?.showToast?.('Could not add to cart. Please try again.');
        console.error(err);
      } finally {
        this.state.isLoading = false;
        this.setLoading(false);
      }
    },

    async updateItem(key, quantity) {
      this.state.isLoading = true;
      try {
        await this.fetch('/cart/change.json', {
          method: 'POST',
          body: JSON.stringify({ id: key, quantity })
        });
        await this.getCart();
        this.renderCart();
      } catch (err) { console.error(err); }
      finally { this.state.isLoading = false; }
    },

    async removeItem(key) {
      await this.updateItem(key, 0);
    },

    async applyDiscount(code) {
      // Shopify discount codes are handled server-side; redirect
      window.location.href = `/discount/${code}?redirect=/cart`;
    },

    /* ---- Drawer ---- */
    openDrawer() {
      const drawer = document.getElementById('cart-drawer');
      if (!drawer) return;
      // Alpine.js state
      const root = document.documentElement.__x?.$data || document.querySelector('[x-data]')?._x_dataStack?.[0];
      if (window.Alpine) {
        const el = document.querySelector('[x-data]');
        if (el && el._x_dataStack) el._x_dataStack[0].cartOpen = true;
      }
    },

    closeDrawer() {
      if (window.Alpine) {
        const el = document.querySelector('[x-data]');
        if (el && el._x_dataStack) el._x_dataStack[0].cartOpen = false;
      }
    },

    setLoading(state) {
      document.querySelectorAll('[data-add-to-cart]').forEach(btn => {
        btn.disabled = state;
        const spinner = btn.querySelector('.btn-spinner');
        const label   = btn.querySelector('.btn-label');
        if (spinner) spinner.style.display = state ? 'flex' : 'none';
        if (label)   label.style.display   = state ? 'none' : '';
      });
    },

    /* ---- Render Cart ---- */
    renderCart() {
      const cart = this.state.cart;
      if (!cart) return;
      // Update count badges
      document.querySelectorAll('[data-cart-count]').forEach(el => {
        el.textContent = cart.item_count;
        el.hidden = cart.item_count === 0;
      });
      // Render cart drawer body
      const body = document.getElementById('cart-drawer-body');
      if (!body) return;
      if (cart.item_count === 0) {
        body.innerHTML = this.renderEmpty();
      } else {
        body.innerHTML = this.renderItems(cart);
      }
      // Update totals
      const totalEl = document.getElementById('cart-total');
      if (totalEl) totalEl.textContent = this.formatMoney(cart.total_price);
      // Update shipping bar
      this.updateShippingBar(cart.total_price);
      // Bind events on new elements
      this.bindCartEvents();
    },

    renderEmpty() {
      return `
        <div class="cart-empty">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="color:var(--color-text-muted);margin-bottom:1rem;">
            <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
          </svg>
          <p class="cart-empty-title">Your cart is empty</p>
          <p class="cart-empty-text">Discover our collection and add something beautiful.</p>
          <a href="/collections/all" class="btn btn-primary" style="margin-top:1.5rem;">Shop Now</a>
        </div>`;
    },

    renderItems(cart) {
      const itemsHtml = cart.items.map(item => `
        <div class="cart-item" data-key="${item.key}">
          <a href="${item.url}" class="cart-item__image">
            <img src="${item.image}" alt="${item.product_title}" width="80" height="80" loading="lazy">
          </a>
          <div class="cart-item__details">
            <div class="cart-item__header">
              <div>
                <p class="cart-item__vendor">${item.vendor}</p>
                <a href="${item.url}" class="cart-item__title">${item.product_title}</a>
                ${item.variant_title !== 'Default Title' ? `<p class="cart-item__variant">${item.variant_title}</p>` : ''}
              </div>
              <button class="cart-item__remove" data-remove="${item.key}" aria-label="Remove ${item.product_title}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div class="cart-item__footer">
              <div class="qty-selector qty-selector--sm">
                <button class="qty-btn" data-qty-minus data-key="${item.key}" aria-label="Decrease">−</button>
                <input class="qty-input" type="number" value="${item.quantity}" min="1" data-qty-input data-key="${item.key}" aria-label="Quantity">
                <button class="qty-btn" data-qty-plus data-key="${item.key}" aria-label="Increase">+</button>
              </div>
              <div class="cart-item__price">
                ${item.original_line_price !== item.final_line_price
                  ? `<span class="price-compare">${this.formatMoney(item.original_line_price)}</span>`
                  : ''}
                <span class="price ${item.original_line_price !== item.final_line_price ? 'price-sale' : ''}">${this.formatMoney(item.final_line_price)}</span>
              </div>
            </div>
          </div>
        </div>`
      ).join('');
      return `<div class="cart-items">${itemsHtml}</div>`;
    },

    updateShippingBar(totalPrice) {
      const bar = document.getElementById('shipping-progress-bar');
      const msg = document.getElementById('shipping-progress-msg');
      if (!bar) return;
      const threshold = (window.LuxeThemeSettings?.freeShippingThreshold || 10000); // cents
      const pct = Math.min(100, (totalPrice / threshold) * 100);
      bar.querySelector('.progress-bar__fill').style.width = pct + '%';
      if (msg) {
        if (pct >= 100) {
          msg.innerHTML = `<span style="color:var(--color-accent)">🎉 You've unlocked free shipping!</span>`;
        } else {
          const remaining = this.formatMoney(threshold - totalPrice);
          msg.textContent = `Add ${remaining} more for free shipping`;
        }
      }
    },

    /* ---- Bind Events ---- */
    bindCartEvents() {
      // Remove buttons
      document.querySelectorAll('[data-remove]').forEach(btn => {
        btn.addEventListener('click', () => this.removeItem(btn.dataset.remove));
      });
      // Quantity minus
      document.querySelectorAll('[data-qty-minus]').forEach(btn => {
        btn.addEventListener('click', () => {
          const input = document.querySelector(`[data-qty-input][data-key="${btn.dataset.key}"]`);
          if (input) {
            const newVal = Math.max(0, parseInt(input.value) - 1);
            this.updateItem(btn.dataset.key, newVal);
          }
        });
      });
      // Quantity plus
      document.querySelectorAll('[data-qty-plus]').forEach(btn => {
        btn.addEventListener('click', () => {
          const input = document.querySelector(`[data-qty-input][data-key="${btn.dataset.key}"]`);
          if (input) {
            const newVal = parseInt(input.value) + 1;
            this.updateItem(btn.dataset.key, newVal);
          }
        });
      });
      // Qty input change
      document.querySelectorAll('[data-qty-input]').forEach(input => {
        let timer;
        input.addEventListener('change', () => {
          clearTimeout(timer);
          timer = setTimeout(() => this.updateItem(input.dataset.key, Math.max(0, parseInt(input.value) || 0)), 400);
        });
      });
    },

    /* ---- Bind Add To Cart Forms ---- */
    bindAddToCart() {
      document.querySelectorAll('[data-product-form]').forEach(form => {
        if (form._cartBound) return;
        form._cartBound = true;
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const variantId = form.querySelector('[name="id"]')?.value;
          const qty = parseInt(form.querySelector('[name="quantity"]')?.value || 1);
          if (!variantId) return;
          const props = {};
          form.querySelectorAll('[name^="properties"]').forEach(el => {
            const key = el.name.replace('properties[', '').replace(']', '');
            props[key] = el.value;
          });
          await this.addItem(variantId, qty, props);
        });
      });
    },

    /* ---- Format Money ---- */
    formatMoney(cents) {
      const amount = (cents / 100).toFixed(2);
      const symbol = window.Shopify?.currency?.symbol || '$';
      return `${symbol}${amount}`;
    },

    /* ---- Init ---- */
    async init() {
      await this.getCart();
      this.renderCart();
      this.bindCartEvents();
      this.bindAddToCart();

      // Watch for new forms added dynamically
      const mo = new MutationObserver(() => this.bindAddToCart());
      mo.observe(document.body, { childList: true, subtree: true });
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    LuxeCart.init();
    window.LuxeCart = LuxeCart;
  });

  document.addEventListener('shopify:section:load', () => {
    LuxeCart.bindAddToCart();
  });

})();
