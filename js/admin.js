/**
 * Kopi Pijar: Admin Dashboard Controller (Demonstration Only)
 *
 * Provides client-side demo login plus full Create, Read, Update, and Delete
 * workflows for Products and Microblog posts backed by localStorage.
 */
(function initAdminApp(global) {
  'use strict';

  const state = {
    activeTab: 'products',
    productSearch: '',
  };

  const els = {};

  function cacheElements() {
    els.authSection = document.getElementById('auth-section');
    els.dashboardSection = document.getElementById('dashboard-section');
    els.logoutBtn = document.getElementById('logout-btn');

    // Login form
    els.loginForm = document.getElementById('login-form');
    els.loginEmail = document.getElementById('login-email');
    els.loginPasscode = document.getElementById('login-passcode');
    els.loginError = document.getElementById('login-error');
    els.fillDemoBtn = document.getElementById('fill-demo-btn');

    // Stats & global actions
    els.statProducts = document.getElementById('stat-products');
    els.statAvailable = document.getElementById('stat-available');
    els.statPosts = document.getElementById('stat-posts');
    els.statPublished = document.getElementById('stat-published');
    els.resetDemoBtn = document.getElementById('reset-demo-btn');

    // Tabs
    els.tabProducts = document.getElementById('tab-products');
    els.tabMicroblog = document.getElementById('tab-microblog');
    els.panelProducts = document.getElementById('panel-products');
    els.panelMicroblog = document.getElementById('panel-microblog');

    // Product CRUD
    els.productForm = document.getElementById('product-form');
    els.productFormTitle = document.getElementById('product-form-title');
    els.productId = document.getElementById('product-id');
    els.productName = document.getElementById('product-name');
    els.productCategory = document.getElementById('product-category');
    els.productPrice = document.getElementById('product-price');
    els.productVariant = document.getElementById('product-variant');
    els.productImagePreset = document.getElementById('product-image-preset');
    els.productImage = document.getElementById('product-image');
    els.productDescription = document.getElementById('product-description');
    els.productAvailable = document.getElementById('product-available');
    els.productBestseller = document.getElementById('product-bestseller');
    els.productFormError = document.getElementById('product-form-error');
    els.productSubmitBtn = document.getElementById('product-submit-btn');
    els.productCancelBtn = document.getElementById('product-cancel-btn');
    els.adminProductSearch = document.getElementById('admin-product-search');
    els.adminProductList = document.getElementById('admin-product-list');

    // Microblog CRUD
    els.postForm = document.getElementById('post-form');
    els.postFormTitle = document.getElementById('post-form-title');
    els.postId = document.getElementById('post-id');
    els.postTitle = document.getElementById('post-title');
    els.postTag = document.getElementById('post-tag');
    els.postDate = document.getElementById('post-date');
    els.postExcerpt = document.getElementById('post-excerpt');
    els.postContent = document.getElementById('post-content');
    els.postPublished = document.getElementById('post-published');
    els.postFormError = document.getElementById('post-form-error');
    els.postSubmitBtn = document.getElementById('post-submit-btn');
    els.postCancelBtn = document.getElementById('post-cancel-btn');
    els.adminPostList = document.getElementById('admin-post-list');
  }

  function populateImagePresets() {
    const presets = global.PijarStore.IMAGE_PRESETS;
    const options = ['<option value="">Pilih foto preset lokal</option>'];
    presets.forEach((preset) => {
      options.push(
        `<option value="${global.PijarUI.escapeHTML(preset.path)}">${global.PijarUI.escapeHTML(preset.label)}</option>`
      );
    });
    els.productImagePreset.innerHTML = options.join('');
    els.productImage.value = presets[0].path;
  }

  function syncAuthView() {
    const session = global.PijarStore.getDemoSession();
    const isLoggedIn = Boolean(session);

    els.authSection.hidden = isLoggedIn;
    els.dashboardSection.hidden = !isLoggedIn;
    els.logoutBtn.hidden = !isLoggedIn;

    if (isLoggedIn) {
      if (global.location.hash === '#microblog') {
        switchTab('microblog');
      }
      els.adminProductList.innerHTML = global.PijarUI.createSkeletonCards(3);
      els.adminPostList.innerHTML = global.PijarUI.createSkeletonCards(2);
      global.setTimeout(renderDashboard, 120);
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    const isProducts = tabName === 'products';

    els.tabProducts.setAttribute('aria-selected', String(isProducts));
    els.tabMicroblog.setAttribute('aria-selected', String(!isProducts));

    els.panelProducts.hidden = !isProducts;
    els.panelMicroblog.hidden = isProducts;
  }

  function renderDashboard() {
    try {
      const products = global.PijarStore.getProducts();
      const posts = global.PijarStore.getPosts();

      els.statProducts.textContent = String(products.length);
      els.statAvailable.textContent = String(products.filter((p) => p.available).length);
      els.statPosts.textContent = String(posts.length);
      els.statPublished.textContent = String(posts.filter((p) => p.published !== false).length);

      renderProductList(products);
      renderPostList(posts);
    } catch (err) {
      els.adminProductList.innerHTML = global.PijarUI.createStateBox({
        title: 'Gagal membaca data localStorage',
        description: err.message || 'Penyimpanan browser sedang tidak tersedia.',
        isError: true,
      });
    }
  }

  function renderProductList(products) {
    const query = state.productSearch.trim().toLowerCase();
    const filtered = products.filter((p) => {
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    });

    if (filtered.length === 0) {
      els.adminProductList.innerHTML = global.PijarUI.createStateBox({
        title: products.length === 0 ? 'Belum ada produk' : 'Produk tidak ditemukan',
        description:
          products.length === 0
            ? 'Gunakan formulir di samping untuk menambahkan produk pertama.'
            : 'Tidak ada nama atau kategori yang cocok dengan kata kunci pencarian.',
      });
      return;
    }

    const { escapeHTML, sanitizeImageUrl, createAvailabilityBadge } = global.PijarUI;
    els.adminProductList.innerHTML = filtered
      .map((product) => {
        const price = global.PijarStore.formatRupiah(product.price);
        const statusBadge = createAvailabilityBadge(product.available);

        return `
          <article class="admin-row">
            <div class="admin-row-main">
              <img
                class="admin-thumb"
                src="${escapeHTML(sanitizeImageUrl(product.image))}"
                alt="${escapeHTML(product.name)}"
                width="56"
                height="56"
                loading="lazy"
              />
              <div class="admin-row-text">
                <h3>${escapeHTML(product.name)}</h3>
                <div class="admin-row-meta">
                  <span>${escapeHTML(product.category)}</span>
                  <strong class="tabular" style="color: var(--pijar-gold);">${escapeHTML(price)}</strong>
                  ${statusBadge}
                  ${product.bestSeller ? '<span style="color: var(--pijar-gold); font-weight: 600;">Favorit</span>' : ''}
                </div>
              </div>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="btn btn--secondary btn--sm" data-edit-product="${escapeHTML(product.id)}">
                Edit
              </button>
              <button type="button" class="btn btn--danger btn--sm" data-delete-product="${escapeHTML(product.id)}">
                Hapus
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderPostList(posts) {
    if (posts.length === 0) {
      els.adminPostList.innerHTML = global.PijarUI.createStateBox({
        title: 'Belum ada catatan microblog',
        description: 'Buat pembaruan singkat di formulir sebelah kiri untuk ditampilkan di halaman depan.',
      });
      return;
    }

    const { escapeHTML } = global.PijarUI;
    els.adminPostList.innerHTML = posts
      .map((post) => {
        const dateLabel = global.PijarStore.formatDateID(post.date);
        const statusBadge =
          post.published !== false
            ? '<span class="status-text status-text--ok">Tayang</span>'
            : '<span>Draft</span>';
        return `
          <article class="admin-row">
            <div class="admin-row-main">
              <div class="admin-row-text">
                <h3>${escapeHTML(post.title)}</h3>
                <div class="admin-row-meta">
                  <span class="blog-category">${escapeHTML(post.tag)}</span>
                  <span>${escapeHTML(dateLabel)}</span>
                  ${statusBadge}
                </div>
              </div>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="btn btn--secondary btn--sm" data-edit-post="${escapeHTML(post.id)}">
                Edit
              </button>
              <button type="button" class="btn btn--danger btn--sm" data-delete-post="${escapeHTML(post.id)}">
                Hapus
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function resetProductForm() {
    els.productForm.reset();
    els.productId.value = '';
    els.productAvailable.checked = true;
    els.productBestseller.checked = false;
    els.productImage.value = global.PijarStore.IMAGE_PRESETS[0].path;
    els.productFormTitle.textContent = 'Tambah Produk Baru';
    els.productSubmitBtn.textContent = 'Simpan Produk';
    els.productCancelBtn.hidden = true;
    els.productFormError.hidden = true;
  }

  function startEditProduct(id) {
    const product = global.PijarStore.getProducts().find((p) => p.id === id);
    if (!product) return;

    els.productId.value = product.id;
    els.productName.value = product.name;
    els.productCategory.value = product.category;
    els.productPrice.value = String(product.price);
    els.productVariant.value = product.variantNote || '';
    els.productImage.value = product.image || '';
    els.productDescription.value = product.description || '';
    els.productAvailable.checked = Boolean(product.available);
    els.productBestseller.checked = Boolean(product.bestSeller);

    els.productFormTitle.textContent = `Edit Produk: ${product.name}`;
    els.productSubmitBtn.textContent = 'Perbarui Produk';
    els.productCancelBtn.hidden = false;
    els.productFormError.hidden = true;
    els.productName.focus();
  }

  function resetPostForm() {
    els.postForm.reset();
    els.postId.value = '';
    els.postDate.value = new Date().toISOString().slice(0, 10);
    els.postPublished.checked = true;
    els.postFormTitle.textContent = 'Tulis Catatan Baru';
    els.postSubmitBtn.textContent = 'Simpan Catatan';
    els.postCancelBtn.hidden = true;
    els.postFormError.hidden = true;
  }

  function startEditPost(id) {
    const post = global.PijarStore.getPosts().find((p) => p.id === id);
    if (!post) return;

    els.postId.value = post.id;
    els.postTitle.value = post.title;
    els.postTag.value = post.tag;
    els.postDate.value = post.date;
    els.postExcerpt.value = post.excerpt;
    els.postContent.value = post.content;
    els.postPublished.checked = post.published !== false;

    els.postFormTitle.textContent = 'Edit Catatan Microblog';
    els.postSubmitBtn.textContent = 'Perbarui Catatan';
    els.postCancelBtn.hidden = false;
    els.postFormError.hidden = true;
    els.postTitle.focus();
  }

  function bindEvents() {
    // Login form
    els.fillDemoBtn.addEventListener('click', () => {
      els.loginEmail.value = global.PijarStore.DEMO_ADMIN.email;
      els.loginPasscode.value = global.PijarStore.DEMO_ADMIN.passcode;
      els.loginError.hidden = true;
    });

    els.loginForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const result = global.PijarStore.loginDemo(
        els.loginEmail.value,
        els.loginPasscode.value
      );
      if (!result.ok) {
        els.loginError.textContent = result.error;
        els.loginError.hidden = false;
        return;
      }
      els.loginError.hidden = true;
      global.PijarUI.showToast('Masuk sebagai Admin Demo.');
      syncAuthView();
    });

    els.logoutBtn.addEventListener('click', () => {
      global.PijarStore.logoutDemo();
      els.loginForm.reset();
      global.PijarUI.showToast('Keluar dari sesi Admin Demo.');
      syncAuthView();
    });

    // Tabs
    els.tabProducts.addEventListener('click', () => switchTab('products'));
    els.tabMicroblog.addEventListener('click', () => switchTab('microblog'));

    // Reset seed data
    els.resetDemoBtn.addEventListener('click', () => {
      const confirmed = global.confirm(
        'Pulihkan semua produk dan catatan microblog ke data awal Kopi Pijar?'
      );
      if (!confirmed) return;
      global.PijarStore.resetDemoData();
      resetProductForm();
      resetPostForm();
      renderDashboard();
      global.PijarUI.showToast('Data demo berhasil dipulihkan ke setelan awal.');
    });

    // Product image preset picker
    els.productImagePreset.addEventListener('change', () => {
      if (els.productImagePreset.value) {
        els.productImage.value = els.productImagePreset.value;
      }
    });

    // Product CRUD submit
    els.productForm.addEventListener('submit', (event) => {
      event.preventDefault();
      try {
        const isUpdate = Boolean(els.productId.value);
        global.PijarStore.saveProduct({
          id: els.productId.value || undefined,
          name: els.productName.value,
          category: els.productCategory.value,
          price: els.productPrice.value,
          variantNote: els.productVariant.value,
          image: els.productImage.value,
          description: els.productDescription.value,
          available: els.productAvailable.checked,
          bestSeller: els.productBestseller.checked,
        });
        resetProductForm();
        renderDashboard();
        global.PijarUI.showToast(
          isUpdate ? 'Produk berhasil diperbarui.' : 'Produk baru berhasil ditambahkan.'
        );
      } catch (err) {
        els.productFormError.textContent = err.message;
        els.productFormError.hidden = false;
      }
    });

    els.productCancelBtn.addEventListener('click', resetProductForm);

    els.adminProductSearch.addEventListener('input', (event) => {
      state.productSearch = event.target.value || '';
      try {
        renderProductList(global.PijarStore.getProducts());
      } catch (err) {
        global.PijarUI.showToast(err.message || 'Gagal memuat produk.', true);
      }
    });

    els.adminProductList.addEventListener('click', (event) => {
      try {
        const editBtn = event.target.closest('[data-edit-product]');
        if (editBtn) {
          startEditProduct(editBtn.getAttribute('data-edit-product'));
          return;
        }

        const deleteBtn = event.target.closest('[data-delete-product]');
        if (deleteBtn) {
          const id = deleteBtn.getAttribute('data-delete-product');
          const confirmed = global.confirm('Hapus produk ini dari katalog demo?');
          if (!confirmed) return;
          global.PijarStore.deleteProduct(id);
          if (els.productId.value === id) resetProductForm();
          renderDashboard();
          global.PijarUI.showToast('Produk dihapus.');
        }
      } catch (err) {
        global.PijarUI.showToast(err.message || 'Gagal memproses produk.', true);
      }
    });

    // Microblog CRUD submit
    els.postForm.addEventListener('submit', (event) => {
      event.preventDefault();
      try {
        const isUpdate = Boolean(els.postId.value);
        global.PijarStore.savePost({
          id: els.postId.value || undefined,
          title: els.postTitle.value,
          tag: els.postTag.value,
          date: els.postDate.value,
          excerpt: els.postExcerpt.value,
          content: els.postContent.value,
          published: els.postPublished.checked,
        });
        resetPostForm();
        renderDashboard();
        global.PijarUI.showToast(
          isUpdate ? 'Catatan microblog diperbarui.' : 'Catatan microblog dipublikasikan.'
        );
      } catch (err) {
        els.postFormError.textContent = err.message;
        els.postFormError.hidden = false;
      }
    });

    els.postCancelBtn.addEventListener('click', resetPostForm);

    els.adminPostList.addEventListener('click', (event) => {
      try {
        const editBtn = event.target.closest('[data-edit-post]');
        if (editBtn) {
          startEditPost(editBtn.getAttribute('data-edit-post'));
          return;
        }

        const deleteBtn = event.target.closest('[data-delete-post]');
        if (deleteBtn) {
          const id = deleteBtn.getAttribute('data-delete-post');
          const confirmed = global.confirm('Hapus catatan microblog ini?');
          if (!confirmed) return;
          global.PijarStore.deletePost(id);
          if (els.postId.value === id) resetPostForm();
          renderDashboard();
          global.PijarUI.showToast('Catatan microblog dihapus.');
        }
      } catch (err) {
        global.PijarUI.showToast(err.message || 'Gagal memproses catatan.', true);
      }
    });
  }

  function init() {
    cacheElements();
    populateImagePresets();
    resetPostForm();
    bindEvents();
    syncAuthView();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
