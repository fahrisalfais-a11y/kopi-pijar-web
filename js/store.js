/**
 * Kopi Pijar: Client-Side Demo Data Store (localStorage)
 *
 * Manages products, microblog updates, cart items, and demonstration-only
 * admin session state without requiring a backend database.
 */
(function initStore(global) {
  'use strict';

  const STORAGE_KEYS = {
    products: 'kopi_pijar_products_v1',
    posts: 'kopi_pijar_posts_v1',
    cart: 'kopi_pijar_cart_v1',
    session: 'kopi_pijar_demo_admin_v1',
  };

  // Demonstration-only credentials. NOT production authentication.
  const DEMO_ADMIN = {
    email: 'admin@kopipijar.id',
    passcode: 'pijar2026',
    name: 'Barista Admin (Demo)',
  };

  const FEATURED_PRODUCT_ID = 'kopi-susu-gula-aren';
  const HERO_SIGNATURE_PRICES = { ice: 15000, hot: 13000 };

  const IMAGE_PRESETS = [
    { label: 'Kopi Susu Gula Aren', path: 'assets/menu/kopi-susu-gula-aren.jpg' },
    { label: 'Es Kopi Klepon', path: 'assets/menu/es-kopi-klepon.jpg' },
    { label: 'Cappuccino', path: 'assets/menu/cappuccino.jpg' },
    { label: 'Americano', path: 'assets/menu/americano.jpg' },
    { label: 'Matcha Oreo', path: 'assets/menu/matcha-oreo.jpg' },
    { label: 'Matcha Latte', path: 'assets/menu/matcha-latte.jpg' },
    { label: 'Thai Tea', path: 'assets/menu/thai-tea.jpg' },
    { label: 'Chocolate Peanut Butter Milk', path: 'assets/menu/choco-pb-milk.jpg' },
    { label: 'Lychee Tea', path: 'assets/menu/lychee-tea.jpg' },
    { label: 'Mie Ayam Geprek Pedas', path: 'assets/menu/mie-geprek-pedas.jpg' },
    { label: 'Mie Lava', path: 'assets/menu/mie-lava.jpg' },
  ];

  const SEED_PRODUCTS = [
    {
      id: 'kopi-susu-gula-aren',
      name: 'Kopi Susu Gula Aren',
      category: 'Kopi',
      price: 15000,
      variantNote: 'Es Rp15.000 · Panas Rp13.000',
      description: 'Espresso, susu segar, dan gula aren. Manis legit khas kopi susu malam Kopi Pijar.',
      image: 'assets/menu/kopi-susu-gula-aren.jpg',
      available: true,
      bestSeller: true,
    },
    {
      id: 'es-kopi-klepon',
      name: 'Es Kopi Klepon',
      category: 'Kopi',
      price: 15000,
      variantNote: 'Disajikan dingin (Es)',
      description: 'Kopi susu dengan aroma pandan dan gula merah yang wangi seperti kue klepon.',
      image: 'assets/menu/es-kopi-klepon.jpg',
      available: true,
      bestSeller: true,
    },
    {
      id: 'cappuccino',
      name: 'Cappuccino',
      category: 'Kopi',
      price: 15000,
      variantNote: 'Es Rp15.000 · Panas Rp12.000',
      description: 'Espresso house blend dengan susu creamy dan busa susu yang padat serta lembut.',
      image: 'assets/menu/cappuccino.jpg',
      available: true,
      bestSeller: false,
    },
    {
      id: 'americano',
      name: 'Americano',
      category: 'Kopi',
      price: 15000,
      variantNote: 'Es Rp15.000 · Panas Rp10.000',
      description: 'Espresso dengan air bersih. Rasa kopi tegas tanpa susu, cocok teman begadang.',
      image: 'assets/menu/americano.jpg',
      available: true,
      bestSeller: false,
    },
    {
      id: 'matcha-oreo',
      name: 'Matcha Oreo',
      category: 'Non-Coffee',
      price: 18000,
      variantNote: 'Disajikan dingin (Es)',
      description: 'Matcha susu lembut dipadu remahan Oreo renyah untuk penikmat non-kopi.',
      image: 'assets/menu/matcha-oreo.jpg',
      available: true,
      bestSeller: true,
    },
    {
      id: 'matcha-latte',
      name: 'Matcha Latte',
      category: 'Non-Coffee',
      price: 15000,
      variantNote: 'Disajikan dingin (Es)',
      description: 'Matcha Jepang dengan susu segar, halus dan seimbang tanpa rasa terlalu manis.',
      image: 'assets/menu/matcha-latte.jpg',
      available: true,
      bestSeller: false,
    },
    {
      id: 'choco-pb-milk',
      name: 'Chocolate Peanut Butter Milk',
      category: 'Non-Coffee',
      price: 18000,
      variantNote: 'Disajikan dingin (Es)',
      description: 'Susu cokelat pekat dengan sentuhan selai kacang gurih yang mengenyangkan.',
      image: 'assets/menu/choco-pb-milk.jpg',
      available: true,
      bestSeller: false,
    },
    {
      id: 'thai-tea',
      name: 'Thai Tea',
      category: 'Non-Coffee',
      price: 13000,
      variantNote: 'Disajikan dingin (Es)',
      description: 'Teh seduh Thailand dengan susu manis dan aroma rempah wangi yang segar.',
      image: 'assets/menu/thai-tea.jpg',
      available: true,
      bestSeller: false,
    },
    {
      id: 'mie-geprek-pedas',
      name: 'Mie Ayam Geprek Pedas',
      category: 'Mie',
      price: 18000,
      variantNote: 'Dapur · Tulis level 1–5',
      description: 'Mie gurih dengan ayam geprek renyah dan sambal pedas hangat dari dapur kami.',
      image: 'assets/menu/mie-geprek-pedas.jpg',
      available: true,
      bestSeller: true,
    },
    {
      id: 'mie-lava',
      name: 'Mie Lava',
      category: 'Mie',
      price: 18000,
      variantNote: 'Dapur · Pedas spesial',
      description: 'Mie berbumbu lava spesial dengan rasa pedas gurih yang pas buat nongkrong malam.',
      image: 'assets/menu/mie-lava.jpg',
      available: true,
      bestSeller: false,
    },
  ];

  const SEED_POSTS = [
    {
      id: 'post-jam-ramai-malam',
      title: 'Jam Paling Ramai: Mulai 20.00 di 13 Meja Kopi Pijar',
      tag: 'Outlet',
      date: '2026-12-10',
      excerpt: 'Tujuh meja dalam, dua di teras luar, dan empat di seberang jalan kini makin tertata lewat pemesanan langsung ke bar.',
      content: 'Setiap malam mulai pukul 20.00, area luar dan seberang jalan Kopi Pijar selalu penuh cerita. Dengan daftar menu digital ini, pesanan langsung tercatat rapi untuk barista dan dapur tanpa perlu antre panjang di kasir.',
      published: true,
    },
    {
      id: 'post-racikan-klepon',
      title: 'Di Balik Es Kopi Klepon: Pandan Wangi & Gula Merah',
      tag: 'Menu',
      date: '2026-12-04',
      excerpt: 'Rasio sirup pandan dan gula merah yang kami racik tiap sore menjaga rasa Es Kopi Klepon tetap ringan sampai tegukan terakhir.',
      content: 'Kami meracik sirup pandan dan gula merah sendiri setiap sore agar aromanya tidak terlalu menyengat saat bertemu espresso. Hasilnya tetap ringan, manis pas, dan nyaman diminum sampai tegukan terakhir.',
      published: true,
    },
    {
      id: 'post-dapur-mie-hangat',
      title: 'Teman Kopi Malam: Mie Ayam Geprek & Mie Lava Dapur Pijar',
      tag: 'Dapur',
      date: '2026-11-28',
      excerpt: 'Selain racikan bar kopi dan non-kopi, dapur kami menyiapkan dua menu mie favorit dengan pilihan level pedas 0 sampai 5.',
      content: 'Nongkrong malam sering bikin lapar di tengah obrolan. Kamu bisa memilih Mie Ayam Geprek Original tanpa cabai atau meminta level pedas 1 sampai 5 di catatan pesanan agar sesuai selera.',
      published: true,
    },
  ];

  function safeRead(key) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) return { ok: true, value: null };
      return { ok: true, value: JSON.parse(raw) };
    } catch (err) {
      return { ok: false, error: err.message || 'Gagal membaca localStorage' };
    }
  }

  function safeWrite(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message || 'Gagal menyimpan ke localStorage' };
    }
  }

  function upsertById(list, item) {
    const idx = list.findIndex((entry) => entry.id === item.id);
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.unshift(item);
    }
    return list;
  }

  function slugify(text) {
    return String(text || 'item')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'item';
  }

  function ensureSeeded() {
    const existingProducts = safeRead(STORAGE_KEYS.products);
    if (existingProducts.ok && existingProducts.value === null) {
      safeWrite(STORAGE_KEYS.products, SEED_PRODUCTS);
    }
    const existingPosts = safeRead(STORAGE_KEYS.posts);
    if (existingPosts.ok && existingPosts.value === null) {
      safeWrite(STORAGE_KEYS.posts, SEED_POSTS);
    }
    const existingCart = safeRead(STORAGE_KEYS.cart);
    if (existingCart.ok && existingCart.value === null) {
      safeWrite(STORAGE_KEYS.cart, []);
    }
  }

  function getProducts() {
    ensureSeeded();
    const res = safeRead(STORAGE_KEYS.products);
    if (!res.ok) throw new Error(res.error);
    return Array.isArray(res.value) ? res.value : [];
  }

  function saveProduct(input) {
    const products = getProducts();
    const clean = {
      id: input.id || `${slugify(input.name)}-${Date.now().toString(36)}`,
      name: String(input.name || '').trim(),
      category: String(input.category || 'Kopi').trim(),
      price: Math.max(0, Number(input.price) || 0),
      variantNote: String(input.variantNote || '').trim() || 'Tersedia di outlet',
      description: String(input.description || '').trim(),
      image: String(input.image || '').trim() || IMAGE_PRESETS[0].path,
      available: Boolean(input.available),
      bestSeller: Boolean(input.bestSeller),
    };

    if (!clean.name || clean.price <= 0) {
      throw new Error('Nama produk dan harga valid wajib diisi.');
    }

    const result = safeWrite(STORAGE_KEYS.products, upsertById(products, clean));
    if (!result.ok) throw new Error(result.error);
    return clean;
  }

  function deleteProduct(id) {
    const products = getProducts().filter((p) => p.id !== id);
    const result = safeWrite(STORAGE_KEYS.products, products);
    if (!result.ok) throw new Error(result.error);

    const cart = getCart().filter((item) => item.productId !== id);
    safeWrite(STORAGE_KEYS.cart, cart);
  }

  function getPosts(options) {
    ensureSeeded();
    const opts = options || {};
    const res = safeRead(STORAGE_KEYS.posts);
    if (!res.ok) throw new Error(res.error);
    const list = Array.isArray(res.value) ? res.value : [];
    return opts.onlyPublished ? list.filter((p) => p.published !== false) : list;
  }

  function savePost(input) {
    const posts = getPosts();
    const today = new Date().toISOString().slice(0, 10);
    const clean = {
      id: input.id || `post-${slugify(input.title)}-${Date.now().toString(36)}`,
      title: String(input.title || '').trim(),
      tag: String(input.tag || 'Outlet').trim(),
      date: String(input.date || today).trim(),
      excerpt: String(input.excerpt || '').trim(),
      content: String(input.content || '').trim(),
      published: input.published !== false,
    };

    if (!clean.title || !clean.excerpt) {
      throw new Error('Judul dan ringkasan catatan wajib diisi.');
    }

    const result = safeWrite(STORAGE_KEYS.posts, upsertById(posts, clean));
    if (!result.ok) throw new Error(result.error);
    return clean;
  }

  function deletePost(id) {
    const posts = getPosts().filter((p) => p.id !== id);
    const result = safeWrite(STORAGE_KEYS.posts, posts);
    if (!result.ok) throw new Error(result.error);
  }

  function getCart() {
    ensureSeeded();
    const res = safeRead(STORAGE_KEYS.cart);
    if (!res.ok || !Array.isArray(res.value)) return [];
    return res.value;
  }

  function addToCart(productId) {
    const cart = getCart();
    const existing = cart.find((item) => item.productId === productId);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ productId, qty: 1 });
    }
    safeWrite(STORAGE_KEYS.cart, cart);
    return cart;
  }

  function updateCartQty(productId, delta) {
    const cart = getCart()
      .map((item) =>
        item.productId === productId ? { ...item, qty: item.qty + delta } : item
      )
      .filter((item) => item.qty > 0);
    safeWrite(STORAGE_KEYS.cart, cart);
    return cart;
  }

  function clearCart() {
    safeWrite(STORAGE_KEYS.cart, []);
    return [];
  }

  function getDemoSession() {
    const res = safeRead(STORAGE_KEYS.session);
    if (!res.ok || !res.value) return null;
    return res.value;
  }

  function loginDemo(email, passcode) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPass = String(passcode || '').trim();
    if (
      normalizedEmail === DEMO_ADMIN.email &&
      normalizedPass === DEMO_ADMIN.passcode
    ) {
      const session = {
        email: DEMO_ADMIN.email,
        name: DEMO_ADMIN.name,
        loggedInAt: new Date().toISOString(),
        isDemoOnly: true,
      };
      safeWrite(STORAGE_KEYS.session, session);
      return { ok: true, session };
    }
    return {
      ok: false,
      error: 'Email atau kode akses demo tidak cocok. Gunakan akun demo yang tertera di bawah.',
    };
  }

  function logoutDemo() {
    try {
      global.localStorage.removeItem(STORAGE_KEYS.session);
    } catch (_) {
      // Ignore storage removal errors in restricted contexts
    }
  }

  function resetDemoData() {
    safeWrite(STORAGE_KEYS.products, SEED_PRODUCTS);
    safeWrite(STORAGE_KEYS.posts, SEED_POSTS);
    safeWrite(STORAGE_KEYS.cart, []);
  }

  function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
  }

  function formatDateID(isoDate) {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) return isoDate || '';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  }

  global.PijarStore = {
    DEMO_ADMIN,
    FEATURED_PRODUCT_ID,
    HERO_SIGNATURE_PRICES,
    IMAGE_PRESETS,
    getProducts,
    saveProduct,
    deleteProduct,
    getPosts,
    savePost,
    deletePost,
    getCart,
    addToCart,
    updateCartQty,
    clearCart,
    getDemoSession,
    loginDemo,
    logoutDemo,
    resetDemoData,
    formatRupiah,
    formatDateID,
  };
})(window);
