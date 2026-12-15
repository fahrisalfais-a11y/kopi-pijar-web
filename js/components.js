/**
 * Kopi Pijar: Reusable UI Component Renderers
 *
 * Pure DOM/HTML builders with strict HTML escaping so user-created admin
 * content stored in localStorage can never inject arbitrary markup.
 */
(function initComponents(global) {
  'use strict';

  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeImageUrl(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return 'assets/menu/kopi-susu-gula-aren.jpg';
    // Allow safe relative paths or http/https URLs only
    if (/^(assets\/|https?:\/\/)/i.test(trimmed)) {
      return trimmed;
    }
    return 'assets/menu/kopi-susu-gula-aren.jpg';
  }

  function createSkeletonCards(count) {
    const items = [];
    for (let i = 0; i < count; i += 1) {
      items.push(`
        <div class="skeleton-card" aria-hidden="true">
          <div class="skeleton-block" style="height: 170px;"></div>
          <div class="skeleton-block" style="height: 22px; width: 72%;"></div>
          <div class="skeleton-block" style="height: 16px; width: 92%;"></div>
          <div class="skeleton-block" style="height: 40px; width: 100%;"></div>
        </div>
      `);
    }
    return items.join('');
  }

  function createStateBox(options) {
    const { title, description, isError, actionLabel, actionAttr } = options;
    const cls = isError ? 'state-box state-box--error' : 'state-box';
    const buttonHtml = actionLabel
      ? `<button type="button" class="btn btn--secondary btn--sm" ${actionAttr || ''}>${escapeHTML(actionLabel)}</button>`
      : '';
    return `
      <div class="${cls}" role="${isError ? 'alert' : 'status'}">
        <h3>${escapeHTML(title)}</h3>
        <p>${escapeHTML(description)}</p>
        ${buttonHtml}
      </div>
    `;
  }

  function createAvailabilityBadge(available) {
    return available
      ? '<span class="badge badge--ok">Tersedia</span>'
      : '<span class="badge badge--danger">Habis</span>';
  }

  function getStationLabel(category) {
    return category === 'Mie' ? 'DAPUR' : 'BAR';
  }

  function createRailCard(product) {
    const priceText = global.PijarStore.formatRupiah(product.price);
    const imgSrc = sanitizeImageUrl(product.image);
    const station = getStationLabel(product.category);
    return `
      <button
        type="button"
        class="rail-card"
        data-action="detail-product"
        data-id="${escapeHTML(product.id)}"
      >
        <img
          src="${escapeHTML(imgSrc)}"
          alt="${escapeHTML(product.name)}"
          width="68"
          height="68"
          loading="lazy"
          decoding="async"
        />
        <span class="rail-card-body">
          <span class="rail-station">${escapeHTML(station)} · ${escapeHTML(product.category)}</span>
          <span class="rail-card-title" style="display:block;">${escapeHTML(product.name)}</span>
          <span class="rail-card-price tabular" style="display:block;">${escapeHTML(priceText)}</span>
        </span>
      </button>
    `;
  }

  function createProductCard(product) {
    const priceText = global.PijarStore.formatRupiah(product.price);
    const imgSrc = sanitizeImageUrl(product.image);
    const statusBadge = createAvailabilityBadge(product.available);
    const station = getStationLabel(product.category);
    const bestBadge = product.bestSeller
      ? '<span class="badge badge--gold">Favorit</span>'
      : `<span class="badge">${escapeHTML(product.category)}</span>`;

    return `
      <article class="product-card" data-product-id="${escapeHTML(product.id)}">
        <div class="product-media">
          <img
            src="${escapeHTML(imgSrc)}"
            alt="${escapeHTML(product.name)}"
            loading="lazy"
            decoding="async"
            width="480"
            height="360"
          />
          <div class="product-badges">
            ${bestBadge}
            ${statusBadge}
          </div>
          <div class="product-media-overlay">
            <span class="product-station-tag">${escapeHTML(station)} · ${escapeHTML(product.category)}</span>
            <span class="product-price tabular">${escapeHTML(priceText)}</span>
          </div>
        </div>
        <div class="product-morph-body">
          <h3>${escapeHTML(product.name)}</h3>
          <p class="product-desc">${escapeHTML(product.description)}</p>
          <p class="product-meta">${escapeHTML(product.variantNote)}</p>
          <div class="product-actions">
            <button
              type="button"
              class="btn btn--secondary btn--sm"
              data-action="detail-product"
              data-id="${escapeHTML(product.id)}"
            >
              Detail
            </button>
            <button
              type="button"
              class="btn btn--primary btn--sm"
              data-action="add-cart"
              data-id="${escapeHTML(product.id)}"
              ${product.available ? '' : 'disabled'}
            >
              ${product.available ? '+ Tambah' : 'Habis'}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function createBlogCard(post) {
    const dateLabel = global.PijarStore.formatDateID(post.date);
    return `
      <article class="blog-card" data-post-id="${escapeHTML(post.id)}">
        <div class="blog-meta">
          <span class="blog-tag">${escapeHTML(post.tag)}</span>
          <time datetime="${escapeHTML(post.date)}">${escapeHTML(dateLabel)}</time>
        </div>
        <h3>${escapeHTML(post.title)}</h3>
        <p class="blog-excerpt">${escapeHTML(post.excerpt)}</p>
        <button
          type="button"
          class="blog-read-btn"
          data-action="read-post"
          data-id="${escapeHTML(post.id)}"
        >
          Baca catatan
        </button>
      </article>
    `;
  }

  function showToast(message, isError) {
    let region = document.getElementById('toast-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'toast-region';
      region.className = 'toast-region';
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }

    const toast = document.createElement('div');
    toast.className = isError ? 'toast toast--error' : 'toast';
    toast.textContent = message;
    region.appendChild(toast);

    // Sonner principle: pause auto-dismiss while hovered or when tab is hidden
    let remaining = 3200;
    let startedAt = Date.now();
    let timerId = null;

    function dismiss() {
      document.removeEventListener('visibilitychange', onVisibility);
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 220);
    }

    function startTimer() {
      if (timerId !== null || document.visibilityState === 'hidden') return;
      startedAt = Date.now();
      timerId = window.setTimeout(dismiss, remaining);
    }

    function pauseTimer() {
      if (timerId === null) return;
      window.clearTimeout(timerId);
      timerId = null;
      remaining = Math.max(400, remaining - (Date.now() - startedAt));
    }

    function onVisibility() {
      if (document.visibilityState === 'hidden') {
        pauseTimer();
      } else {
        startTimer();
      }
    }

    toast.addEventListener('pointerenter', pauseTimer);
    toast.addEventListener('pointerleave', startTimer);
    document.addEventListener('visibilitychange', onVisibility);
    startTimer();
  }

  global.PijarUI = {
    escapeHTML,
    sanitizeImageUrl,
    createAvailabilityBadge,
    createSkeletonCards,
    createStateBox,
    createRailCard,
    createProductCard,
    createBlogCard,
    showToast,
  };
})(window);
