/**
 * Kopi Pijar: Public Storefront Controller
 *
 * Handles catalog filtering, search, loading/empty/error states,
 * product detail & microblog modals, demo cart drawer, and scroll reveals.
 */
(function initPublicApp(global) {
  'use strict';

  const state = {
    category: 'Semua',
    search: '',
    products: [],
    posts: [],
    lastFocused: null,
  };

  const els = {};

  function cacheElements() {
    els.productGrid = document.getElementById('product-grid');
    els.blogGrid = document.getElementById('blog-grid');
    els.categoryFilters = document.getElementById('category-filters');
    els.menuSearch = document.getElementById('menu-search');
    els.headerCartBtn = document.getElementById('header-cart-btn');
    els.headerCartCount = document.getElementById('header-cart-count');
    els.inlineCartCount = document.getElementById('inline-cart-count');
    els.openCartInline = document.getElementById('open-cart-inline');
    els.mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    els.primaryNav = document.getElementById('primary-nav');

    els.modal = document.getElementById('detail-modal');
    els.modalEyebrow = document.getElementById('modal-eyebrow');
    els.modalTitle = document.getElementById('modal-title');
    els.modalBody = document.getElementById('modal-body');
    els.modalClose = document.getElementById('modal-close');

    els.cartDrawer = document.getElementById('cart-drawer');
    els.cartClose = document.getElementById('cart-close');
    els.cartItems = document.getElementById('cart-items');
    els.cartFooter = document.getElementById('cart-footer');
    els.cartTotal = document.getElementById('cart-total');
    els.cartClearBtn = document.getElementById('cart-clear-btn');
    els.cartSubmitBtn = document.getElementById('cart-submit-btn');
    els.orderMode = document.getElementById('order-mode');
    els.tableField = document.getElementById('table-field');
    els.tableNumber = document.getElementById('table-number');

    els.mockupPrice = document.getElementById('mockup-price');
    els.mockupQuickAdd = document.getElementById('mockup-quick-add');
    els.copyrightYear = document.getElementById('copyright-year');
  }

  function showLoadingStates() {
    if (els.productGrid) {
      els.productGrid.innerHTML = global.PijarUI.createSkeletonCards(6);
    }
    if (els.blogGrid) {
      els.blogGrid.innerHTML = global.PijarUI.createSkeletonCards(3);
    }
  }

  function loadStoreData() {
    try {
      state.products = global.PijarStore.getProducts();
      state.posts = global.PijarStore.getPosts({ onlyPublished: true });
      renderProducts();
      renderPosts();
      renderCartBadge();
    } catch (err) {
      if (els.productGrid) {
        els.productGrid.innerHTML = global.PijarUI.createStateBox({
          title: 'Gagal memuat katalog menu',
          description: `Penyimpanan browser bermasalah (${err.message}). Coba muat ulang atau reset data demo.`,
          isError: true,
          actionLabel: 'Muat Ulang Data Demo',
          actionAttr: 'data-action="recover-demo"',
        });
      }
      if (els.blogGrid) {
        els.blogGrid.innerHTML = global.PijarUI.createStateBox({
          title: 'Catatan tidak dapat dimuat',
          description: 'Terjadi kendala saat membaca catatan dari localStorage browser.',
          isError: true,
          actionLabel: 'Coba Lagi',
          actionAttr: 'data-action="recover-demo"',
        });
      }
    }
  }

  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();
    return state.products.filter((product) => {
      const matchCategory =
        state.category === 'Semua' || product.category === state.category;
      if (!matchCategory) return false;
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query)
      );
    });
  }

  function renderProducts() {
    if (!els.productGrid) return;

    if (state.products.length === 0) {
      els.productGrid.innerHTML = global.PijarUI.createStateBox({
        title: 'Belum ada menu tersedia',
        description: 'Semua produk sedang kosong. Tambahkan produk dari Admin Dashboard atau pulihkan katalog awal.',
        actionLabel: 'Pulihkan Katalog Awal',
        actionAttr: 'data-action="recover-demo"',
      });
      return;
    }

    const filtered = getFilteredProducts();
    if (filtered.length === 0) {
      els.productGrid.innerHTML = global.PijarUI.createStateBox({
        title: 'Menu tidak ditemukan',
        description: 'Tidak ada item yang cocok dengan pencarian atau kategori yang dipilih.',
        actionLabel: 'Reset Filter',
        actionAttr: 'data-action="reset-filter"',
      });
      return;
    }

    els.productGrid.innerHTML = filtered
      .map((product) => global.PijarUI.createProductCard(product))
      .join('');
  }

  function renderPosts() {
    if (!els.blogGrid) return;

    if (state.posts.length === 0) {
      els.blogGrid.innerHTML = global.PijarUI.createStateBox({
        title: 'Belum ada catatan terbaru',
        description: 'Tambahkan kabar terbaru dari bar atau dapur melalui halaman Admin Dashboard.',
      });
      return;
    }

    els.blogGrid.innerHTML = state.posts
      .slice(0, 6)
      .map((post) => global.PijarUI.createBlogCard(post))
      .join('');
  }

  function isOverlayOpen(el) {
    return Boolean(el && el.classList.contains('is-open'));
  }

  function openModal(eyebrow, title, bodyHTML) {
    state.lastFocused = document.activeElement;
    els.modalEyebrow.textContent = eyebrow;
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = bodyHTML;
    els.modal.removeAttribute('inert');
    els.modal.setAttribute('aria-hidden', 'false');
    els.modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    els.modalClose.focus();
  }

  function closeModal() {
    if (!isOverlayOpen(els.modal)) return;
    els.modal.classList.remove('is-open');
    els.modal.setAttribute('aria-hidden', 'true');
    els.modal.setAttribute('inert', '');
    document.body.style.overflow = '';
    if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
      state.lastFocused.focus();
      state.lastFocused = null;
    }
  }

  function openProductDetail(productId) {
    const product = state.products.find((item) => item.id === productId);
    if (!product) return;

    const { escapeHTML, sanitizeImageUrl } = global.PijarUI;
    const price = global.PijarStore.formatRupiah(product.price);
    const body = `
      <img
        class="modal-photo"
        src="${escapeHTML(sanitizeImageUrl(product.image))}"
        alt="${escapeHTML(product.name)}"
        width="560"
        height="350"
      />
      <div style="display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-bottom:0.85rem;">
        <span class="badge">${escapeHTML(product.category)}</span>
        <strong class="product-price tabular" style="font-size:1.35rem;">${escapeHTML(price)}</strong>
      </div>
      <p style="margin-bottom:0.65rem;">${escapeHTML(product.description)}</p>
      <p class="product-meta" style="margin-bottom:1.25rem;">Info penyajian: ${escapeHTML(product.variantNote)}</p>
      <button
        type="button"
        class="btn btn--primary"
        style="width:100%;"
        data-action="add-cart-close"
        data-id="${escapeHTML(product.id)}"
        ${product.available ? '' : 'disabled'}
      >
        ${product.available ? '+ Tambah ke Keranjang Demo' : 'Stok Sedang Habis'}
      </button>
    `;
    openModal(product.category, product.name, body);
  }

  function openPostDetail(postId) {
    const post = state.posts.find((item) => item.id === postId);
    if (!post) return;

    const { escapeHTML } = global.PijarUI;
    const dateLabel = global.PijarStore.formatDateID(post.date);
    const paragraphs = String(post.content || post.excerpt)
      .split(/\n+/)
      .filter(Boolean)
      .map((line) => `<p style="margin-bottom:0.9rem;">${escapeHTML(line)}</p>`)
      .join('');

    const body = `
      <div class="blog-meta" style="margin-bottom:1rem;">
        <span class="blog-tag">${escapeHTML(post.tag)}</span>
        <time datetime="${escapeHTML(post.date)}">${escapeHTML(dateLabel)}</time>
      </div>
      ${paragraphs}
    `;
    openModal('Catatan Kopi Pijar', post.title, body);
  }

  function renderCartBadge() {
    const cart = global.PijarStore.getCart();
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);

    if (els.headerCartCount) {
      els.headerCartCount.textContent = String(totalCount);
      els.headerCartCount.hidden = totalCount === 0;
    }
    if (els.inlineCartCount) {
      els.inlineCartCount.textContent = String(totalCount);
    }
  }

  function renderCartDrawer() {
    const cart = global.PijarStore.getCart();
    const productMap = new Map(state.products.map((p) => [p.id, p]));
    const { escapeHTML, sanitizeImageUrl } = global.PijarUI;

    const validItems = cart
      .map((entry) => ({ entry, product: productMap.get(entry.productId) }))
      .filter((row) => Boolean(row.product));

    if (validItems.length === 0) {
      els.cartItems.innerHTML = global.PijarUI.createStateBox({
        title: 'Keranjang masih kosong',
        description: 'Pilih kopi, non-coffee, atau mie favoritmu dari katalog untuk mencoba simulasi pesanan.',
      });
      els.cartTotal.textContent = global.PijarStore.formatRupiah(0);
      els.cartSubmitBtn.disabled = true;
      els.cartClearBtn.disabled = true;
      return;
    }

    let total = 0;
    els.cartItems.innerHTML = validItems
      .map(({ entry, product }) => {
        const lineTotal = product.price * entry.qty;
        total += lineTotal;
        return `
          <div class="cart-item">
            <img src="${escapeHTML(sanitizeImageUrl(product.image))}" alt="${escapeHTML(product.name)}" width="58" height="58" />
            <div class="cart-item-info">
              <h4>${escapeHTML(product.name)}</h4>
              <span class="product-meta tabular">${escapeHTML(global.PijarStore.formatRupiah(lineTotal))}</span>
            </div>
            <div class="qty-control" aria-label="Jumlah ${escapeHTML(product.name)}">
              <button type="button" class="qty-btn" data-cart-delta="-1" data-id="${escapeHTML(product.id)}" aria-label="Kurangi jumlah">&minus;</button>
              <span class="tabular" style="min-width:20px; text-align:center;">${entry.qty}</span>
              <button type="button" class="qty-btn" data-cart-delta="1" data-id="${escapeHTML(product.id)}" aria-label="Tambah jumlah">+</button>
            </div>
          </div>
        `;
      })
      .join('');

    els.cartTotal.textContent = global.PijarStore.formatRupiah(total);
    els.cartSubmitBtn.disabled = false;
    els.cartClearBtn.disabled = false;
  }

  function openCartDrawer() {
    state.lastFocused = document.activeElement;
    renderCartDrawer();
    els.cartDrawer.removeAttribute('inert');
    els.cartDrawer.setAttribute('aria-hidden', 'false');
    els.cartDrawer.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    els.cartClose.focus();
  }

  function closeCartDrawer() {
    if (!isOverlayOpen(els.cartDrawer)) return;
    els.cartDrawer.classList.remove('is-open');
    els.cartDrawer.setAttribute('aria-hidden', 'true');
    els.cartDrawer.setAttribute('inert', '');
    document.body.style.overflow = '';
    if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
      state.lastFocused.focus();
      state.lastFocused = null;
    }
  }

  function trapFocus(container, event) {
    if (event.key !== 'Tab') return;
    const focusable = container.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function addProductToCart(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product || !product.available) {
      global.PijarUI.showToast('Menu sedang tidak tersedia.', true);
      return;
    }
    global.PijarStore.addToCart(productId);
    renderCartBadge();
    global.PijarUI.showToast(`${product.name} ditambahkan ke keranjang.`);
  }

  function bindEvents() {
    // Mobile nav toggle
    if (els.mobileMenuToggle && els.primaryNav) {
      els.mobileMenuToggle.addEventListener('click', () => {
        const isOpen = els.primaryNav.classList.toggle('is-open');
        els.mobileMenuToggle.setAttribute('aria-expanded', String(isOpen));
      });
      els.primaryNav.addEventListener('click', (event) => {
        if (event.target.closest('a')) {
          els.primaryNav.classList.remove('is-open');
          els.mobileMenuToggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // Hero mockup temperature toggle & quick add
    document.querySelectorAll('[data-mockup-temp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const temp = btn.getAttribute('data-mockup-temp');
        document.querySelectorAll('[data-mockup-temp]').forEach((el) => {
          const active = el === btn;
          el.classList.toggle('chip--active', active);
          el.setAttribute('aria-pressed', String(active));
        });
        if (els.mockupPrice) {
          const prices = global.PijarStore.HERO_SIGNATURE_PRICES;
          const amount = temp === 'hot' ? prices.hot : prices.ice;
          els.mockupPrice.textContent = global.PijarStore.formatRupiah(amount);
        }
      });
    });

    if (els.mockupQuickAdd) {
      els.mockupQuickAdd.addEventListener('click', () => {
        const featured =
          state.products.find((p) => p.id === global.PijarStore.FEATURED_PRODUCT_ID) ||
          state.products.find((p) => p.category === 'Kopi') ||
          state.products[0];
        if (featured) addProductToCart(featured.id);
      });
    }

    // Category filter pills
    if (els.categoryFilters) {
      els.categoryFilters.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-category]');
        if (!btn) return;
        state.category = btn.getAttribute('data-category') || 'Semua';
        els.categoryFilters.querySelectorAll('[data-category]').forEach((el) => {
          el.setAttribute('aria-pressed', String(el === btn));
        });
        renderProducts();
      });
    }

    // Search input
    if (els.menuSearch) {
      els.menuSearch.addEventListener('input', (event) => {
        state.search = event.target.value || '';
        renderProducts();
      });
    }

    // Delegated actions for products, posts, and recovery buttons
    document.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;

      const action = target.getAttribute('data-action');
      const id = target.getAttribute('data-id');

      if (action === 'add-cart' && id) {
        addProductToCart(id);
      } else if (action === 'add-cart-close' && id) {
        addProductToCart(id);
        closeModal();
      } else if (action === 'detail-product' && id) {
        openProductDetail(id);
      } else if (action === 'read-post' && id) {
        openPostDetail(id);
      } else if (action === 'reset-filter') {
        state.category = 'Semua';
        state.search = '';
        if (els.menuSearch) els.menuSearch.value = '';
        els.categoryFilters.querySelectorAll('[data-category]').forEach((el) => {
          el.setAttribute('aria-pressed', String(el.getAttribute('data-category') === 'Semua'));
        });
        renderProducts();
      } else if (action === 'recover-demo') {
        global.PijarStore.resetDemoData();
        loadStoreData();
        global.PijarUI.showToast('Data katalog demo dipulihkan.');
      }
    });

    // Cart open/close & quantity controls
    if (els.headerCartBtn) els.headerCartBtn.addEventListener('click', openCartDrawer);
    if (els.openCartInline) els.openCartInline.addEventListener('click', openCartDrawer);
    if (els.cartClose) els.cartClose.addEventListener('click', closeCartDrawer);
    if (els.modalClose) els.modalClose.addEventListener('click', closeModal);

    els.modal.addEventListener('click', (event) => {
      if (event.target === els.modal) closeModal();
    });
    els.cartDrawer.addEventListener('click', (event) => {
      if (event.target === els.cartDrawer) closeCartDrawer();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (isOverlayOpen(els.modal)) closeModal();
        if (isOverlayOpen(els.cartDrawer)) closeCartDrawer();
        return;
      }
      if (isOverlayOpen(els.modal)) trapFocus(els.modal, event);
      if (isOverlayOpen(els.cartDrawer)) trapFocus(els.cartDrawer, event);
    });

    els.cartItems.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-cart-delta]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const delta = Number(btn.getAttribute('data-cart-delta')) || 0;
      global.PijarStore.updateCartQty(id, delta);
      renderCartBadge();
      renderCartDrawer();
    });

    if (els.orderMode && els.tableField) {
      els.orderMode.addEventListener('change', () => {
        els.tableField.hidden = els.orderMode.value !== 'dine-in';
      });
    }

    if (els.cartClearBtn) {
      els.cartClearBtn.addEventListener('click', () => {
        global.PijarStore.clearCart();
        renderCartBadge();
        renderCartDrawer();
        global.PijarUI.showToast('Keranjang dikosongkan.');
      });
    }

    if (els.cartSubmitBtn) {
      els.cartSubmitBtn.addEventListener('click', () => {
        const mode = els.orderMode.value === 'dine-in'
          ? els.tableNumber.value
          : 'Pickup di Kasir';
        const total = els.cartTotal.textContent;
        global.PijarStore.clearCart();
        renderCartBadge();
        closeCartDrawer();
        global.PijarUI.showToast(`Pesanan demo tercatat untuk ${mode} (${total}).`);
      });
    }

    // Live cross-tab sync when Admin Dashboard updates localStorage
    global.addEventListener('storage', () => {
      loadStoreData();
      if (isOverlayOpen(els.cartDrawer)) renderCartDrawer();
    });
  }

  function initScrollReveals() {
    const items = document.querySelectorAll('.reveal');
    if (
      !('IntersectionObserver' in global) ||
      global.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  function init() {
    cacheElements();
    if (els.copyrightYear) {
      els.copyrightYear.textContent = String(new Date().getFullYear());
    }
    bindEvents();
    initScrollReveals();
    showLoadingStates();

    // Brief micro-delay demonstrates the loading skeleton cleanly without jank
    global.setTimeout(loadStoreData, 160);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
