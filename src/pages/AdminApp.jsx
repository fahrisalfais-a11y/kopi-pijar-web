import { useCallback, useEffect, useMemo, useState } from 'react';
import ToastRegion from '../components/ToastRegion';
import {
  CATEGORIES,
  DEMO_ADMIN,
  IMAGE_PRESETS,
  deletePost,
  deleteProduct,
  formatDateID,
  formatRupiah,
  getDemoSession,
  getPosts,
  getProducts,
  loginDemo,
  logoutDemo,
  resetDemoData,
  sanitizeImageUrl,
  savePost,
  saveProduct,
} from '../lib/store';
import { haptic } from '../lib/physics';

const EMPTY_PRODUCT = {
  id: '',
  name: '',
  category: 'Kopi',
  price: '',
  variantNote: '',
  image: IMAGE_PRESETS[0].path,
  description: '',
  available: true,
  bestSeller: false,
};

function makeEmptyPost() {
  return {
    id: '',
    title: '',
    tag: 'Outlet',
    date: new Date().toISOString().slice(0, 10),
    excerpt: '',
    content: '',
    published: true,
  };
}

function validateProductFields(form) {
  const errors = {};
  if (!String(form.name || '').trim()) {
    errors.name = 'Nama produk wajib diisi.';
  } else if (String(form.name).trim().length < 2) {
    errors.name = 'Minimal 2 karakter.';
  }
  const priceNum = Number(form.price);
  if (!form.price || Number.isNaN(priceNum) || priceNum < 1000) {
    errors.price = 'Harga minimal Rp1.000.';
  }
  if (!String(form.description || '').trim()) {
    errors.description = 'Deskripsi singkat wajib diisi.';
  }
  return errors;
}

function validatePostFields(form) {
  const errors = {};
  if (!String(form.title || '').trim()) {
    errors.title = 'Judul catatan wajib diisi.';
  }
  if (!String(form.excerpt || '').trim()) {
    errors.excerpt = 'Ringkasan singkat wajib diisi.';
  }
  if (!String(form.content || '').trim()) {
    errors.content = 'Isi lengkap catatan wajib diisi.';
  }
  return errors;
}

export default function AdminApp() {
  const [session, setSession] = useState(() => getDemoSession());
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [loginError, setLoginError] = useState('');

  const [activeTab, setActiveTab] = useState(() =>
    window.location.hash === '#microblog' ? 'microblog' : 'products'
  );
  const [products, setProducts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [productSearch, setProductSearch] = useState('');
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [productTouched, setProductTouched] = useState({});
  const [productSubmitError, setProductSubmitError] = useState('');

  const [postForm, setPostForm] = useState(makeEmptyPost);
  const [postTouched, setPostTouched] = useState({});
  const [postSubmitError, setPostSubmitError] = useState('');

  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, options = {}) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const normalized =
      typeof options === 'boolean' ? { isError: options } : options;
    setToasts((prev) => [
      ...prev,
      { id, message, isError: Boolean(normalized.isError), action: normalized.action || null },
    ]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(() => {
    try {
      setLoadError('');
      setProducts(getProducts());
      setPosts(getPosts());
    } catch (err) {
      setLoadError(err?.message || 'Gagal membaca localStorage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session) return undefined;
    setLoading(true);
    const timer = window.setTimeout(refreshData, 120);
    return () => window.clearTimeout(timer);
  }, [session, refreshData]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const productErrors = useMemo(() => validateProductFields(productForm), [productForm]);
  const postErrors = useMemo(() => validatePostFields(postForm), [postForm]);

  function handleLoginSubmit(event) {
    event.preventDefault();
    const res = loginDemo(email, passcode);
    if (!res.ok) {
      haptic([12, 24, 12]);
      setLoginError(res.error);
      return;
    }
    haptic(8);
    setLoginError('');
    setSession(res.session);
    pushToast('Masuk sebagai Admin Demo.');
  }

  function handleLogout() {
    haptic(6);
    logoutDemo();
    setSession(null);
    setEmail('');
    setPasscode('');
    pushToast('Keluar dari sesi Admin Demo.');
  }

  // Full destructive reset retains explicit confirmation (Apple §16.2)
  function handleResetDemo() {
    if (!window.confirm('Pulihkan semua produk dan catatan microblog ke data awal Kopi Pijar?')) {
      return;
    }
    haptic(10);
    resetDemoData();
    setProductForm(EMPTY_PRODUCT);
    setProductTouched({});
    setPostForm(makeEmptyPost());
    setPostTouched({});
    refreshData();
    pushToast('Data demo berhasil dipulihkan ke setelan awal.');
  }

  function handleProductSubmit(event) {
    event.preventDefault();
    setProductTouched({ name: true, price: true, description: true });
    if (Object.keys(productErrors).length > 0) {
      haptic([10, 20, 10]);
      setProductSubmitError('Periksa kolom yang ditandai sebelum menyimpan.');
      return;
    }
    try {
      const isUpdate = Boolean(productForm.id);
      const next = saveProduct(productForm);
      setProducts(next);
      setProductForm(EMPTY_PRODUCT);
      setProductTouched({});
      setProductSubmitError('');
      haptic(8);
      pushToast(isUpdate ? 'Produk berhasil diperbarui.' : 'Produk baru berhasil ditambahkan.');
    } catch (err) {
      setProductSubmitError(err?.message || 'Gagal menyimpan produk.');
    }
  }

  // Apple Agency: instant delete with 5s Undo button (no blocking confirm popup)
  function handleDeleteProduct(product) {
    try {
      haptic(8);
      const next = deleteProduct(product.id);
      setProducts(next);
      if (productForm.id === product.id) {
        setProductForm(EMPTY_PRODUCT);
        setProductTouched({});
      }
      pushToast(`"${product.name}" dihapus.`, {
        action: {
          label: 'Urungkan',
          onClick: () => {
            const restored = saveProduct(product);
            setProducts(restored);
            pushToast(`"${product.name}" dipulihkan.`);
          },
        },
      });
    } catch (err) {
      pushToast(err?.message || 'Gagal menghapus produk.', { isError: true });
    }
  }

  function handlePostSubmit(event) {
    event.preventDefault();
    setPostTouched({ title: true, excerpt: true, content: true });
    if (Object.keys(postErrors).length > 0) {
      haptic([10, 20, 10]);
      setPostSubmitError('Periksa kolom catatan yang ditandai sebelum menyimpan.');
      return;
    }
    try {
      const isUpdate = Boolean(postForm.id);
      const next = savePost(postForm);
      setPosts(next);
      setPostForm(makeEmptyPost());
      setPostTouched({});
      setPostSubmitError('');
      haptic(8);
      pushToast(isUpdate ? 'Catatan microblog diperbarui.' : 'Catatan microblog dipublikasikan.');
    } catch (err) {
      setPostSubmitError(err?.message || 'Gagal menyimpan catatan.');
    }
  }

  // Apple Agency: instant delete with 5s Undo button
  function handleDeletePost(post) {
    try {
      haptic(8);
      const next = deletePost(post.id);
      setPosts(next);
      if (postForm.id === post.id) {
        setPostForm(makeEmptyPost());
        setPostTouched({});
      }
      pushToast('Catatan microblog dihapus.', {
        action: {
          label: 'Urungkan',
          onClick: () => {
            const restored = savePost(post);
            setPosts(restored);
            pushToast('Catatan microblog dipulihkan.');
          },
        },
      });
    } catch (err) {
      pushToast(err?.message || 'Gagal menghapus catatan.', { isError: true });
    }
  }

  const availableCount = products.filter((p) => p.available).length;
  const publishedCount = posts.filter((p) => p.published !== false).length;

  return (
    <div className="min-h-screen bg-void bg-square-dots text-ink-primary">
      <a
        href="#admin-main"
        className="fixed -top-24 left-4 z-50 rounded-[6px] bg-pijar px-4 py-3 font-bold text-ink-dark focus:top-4"
      >
        Langsung ke konten admin
      </a>

      <header className="apple-frosted sticky top-0 z-40 h-[74px] border-b border-line">
        <div className="mx-auto flex h-full w-[min(1140px,calc(100%-2rem))] items-center justify-between gap-4">
          <a
            href="index.html"
            className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold text-ink-primary whitespace-nowrap"
          >
            <span className="grid h-9 w-9 place-items-center rounded-[6px] bg-pijar p-1.5">
              <img src="assets/logo-mark.svg" alt="" width="24" height="24" className="h-full w-full object-contain" />
            </span>
            <span>Kopi Pijar Admin</span>
          </a>

          <div className="flex items-center gap-2.5">
            <a
              href="index.html"
              className="inline-flex min-h-11 items-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
            >
              &larr; Lihat Website
            </a>
            {session && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-11 items-center rounded-[6px] px-3.5 text-sm font-semibold text-ink-secondary hover:bg-card hover:text-ink-primary active:scale-[0.97]"
              >
                Keluar Demo
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="admin-main" className="mx-auto w-[min(1140px,calc(100%-2rem))]">
        {!session ? (
          <section
            aria-labelledby="login-heading"
            className="grid min-h-[calc(100vh-74px)] place-items-center py-12"
          >
            <div className="flex w-full max-w-[460px] flex-col gap-5 rounded-[12px] border border-line/80 bg-card p-7 sm:p-9">
              <div>
                <h1 id="login-heading" className="text-[1.85rem] font-bold">
                  Masuk Admin Kopi Pijar
                </h1>
                <p className="mt-1.5 text-[0.92rem] text-ink-secondary">
                  Kelola daftar menu dan catatan microblog langsung dari browser tanpa server database.
                </p>
              </div>

              <div role="note" className="rounded-[6px] bg-warn-bg p-4 text-[0.86rem] leading-relaxed text-warn-text">
                <strong className="mb-1 block text-pijar">
                  Peringatan Keamanan: Login Khusus Demonstrasi
                </strong>
                Autentikasi ini berjalan sepenuhnya di browser menggunakan <code>localStorage</code>.
                Bukan autentikasi aman untuk produksi dan tidak melindungi data sensitif secara nyata.
              </div>

              <form onSubmit={handleLoginSubmit} noValidate className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-email" className="text-sm font-semibold text-ink-secondary">
                    Email Admin Demo
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="admin@kopipijar.id"
                    autoComplete="username"
                    required
                    className="min-h-12 w-full rounded-[6px] border border-line bg-void px-3.5 text-[0.94rem] text-ink-primary focus:border-pijar focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-passcode" className="text-sm font-semibold text-ink-secondary">
                    Kode Akses Demo
                  </label>
                  <input
                    id="login-passcode"
                    type="password"
                    value={passcode}
                    onChange={(event) => setPasscode(event.target.value)}
                    placeholder="Masukkan kode akses demo"
                    autoComplete="current-password"
                    required
                    className="min-h-12 w-full rounded-[6px] border border-line bg-void px-3.5 text-[0.94rem] text-ink-primary focus:border-pijar focus:outline-none"
                  />
                </div>

                {loginError && (
                  <p role="alert" className="text-sm font-medium text-danger">
                    {loginError}
                  </p>
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="submit"
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[6px] bg-pijar px-4 text-sm font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97]"
                  >
                    Masuk Dashboard Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      haptic(5);
                      setEmail(DEMO_ADMIN.email);
                      setPasscode(DEMO_ADMIN.passcode);
                      setLoginError('');
                    }}
                    className="inline-flex min-h-12 items-center justify-center rounded-[6px] border border-line bg-void px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
                  >
                    Isi Akun Demo
                  </button>
                </div>
              </form>

              <p className="text-[0.82rem] text-ink-muted">
                Kredensial demo: <code>{DEMO_ADMIN.email}</code> / <code>{DEMO_ADMIN.passcode}</code>
              </p>
            </div>
          </section>
        ) : (
          <section aria-labelledby="dashboard-heading" className="py-9 pb-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 id="dashboard-heading" className="text-[clamp(1.65rem,3vw,2.2rem)] font-bold">
                  Dashboard Manajemen Kopi Pijar
                </h1>
                <p className="mt-1.5 text-[0.92rem] text-ink-secondary">
                  Semua perubahan disimpan di <code>localStorage</code> browser ini dan langsung tampil di halaman utama.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex min-h-11 items-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
                >
                  Reset Data Awal
                </button>
                <a
                  href="index.html#menu"
                  className="inline-flex min-h-11 items-center rounded-[6px] bg-pijar px-4 text-sm font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97]"
                >
                  Buka Katalog Publik
                </a>
              </div>
            </div>

            <div role="note" className="mb-6 rounded-[6px] bg-warn-bg p-4 text-[0.86rem] text-warn-text">
              <strong className="mb-1 block text-pijar">Batasan Mode Demo:</strong>
              Sesi admin dan penyimpanan data berada di sisi klien (<code>localStorage</code>).
              Untuk produksi nyata, sambungkan ke backend API terautentikasi dan database server.
            </div>

            <div className="mb-7 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Ringkasan data demo">
              <div className="rounded-[10px] border border-line/80 bg-card p-5">
                <span className="mb-1 block text-[0.82rem] text-ink-muted">Total Produk</span>
                <strong className="font-display text-3xl font-bold tabular-nums">{products.length}</strong>
              </div>
              <div className="rounded-[10px] border border-line/80 bg-card p-5">
                <span className="mb-1 block text-[0.82rem] text-ink-muted">Menu Tersedia</span>
                <strong className="font-display text-3xl font-bold tabular-nums">{availableCount}</strong>
              </div>
              <div className="rounded-[10px] border border-line/80 bg-card p-5">
                <span className="mb-1 block text-[0.82rem] text-ink-muted">Total Catatan Microblog</span>
                <strong className="font-display text-3xl font-bold tabular-nums">{posts.length}</strong>
              </div>
              <div className="rounded-[10px] border border-line/80 bg-card p-5">
                <span className="mb-1 block text-[0.82rem] text-ink-muted">Catatan Tayang</span>
                <strong className="font-display text-3xl font-bold tabular-nums">{publishedCount}</strong>
              </div>
            </div>

            <div role="tablist" aria-label="Modul manajemen" className="mb-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                role="tab"
                id="tab-products"
                aria-selected={activeTab === 'products'}
                aria-controls="panel-products"
                onClick={() => {
                  haptic(5);
                  setActiveTab('products');
                }}
                className={[
                  'min-h-12 rounded-[6px] border px-4 text-sm font-semibold active:scale-[0.97]',
                  activeTab === 'products'
                    ? 'border-pijar bg-pijar text-ink-dark'
                    : 'border-line bg-card text-ink-secondary hover:border-line-hover hover:text-ink-primary',
                ].join(' ')}
              >
                Manajemen Produk (CRUD)
              </button>
              <button
                type="button"
                role="tab"
                id="tab-microblog"
                aria-selected={activeTab === 'microblog'}
                aria-controls="panel-microblog"
                onClick={() => {
                  haptic(5);
                  setActiveTab('microblog');
                }}
                className={[
                  'min-h-12 rounded-[6px] border px-4 text-sm font-semibold active:scale-[0.97]',
                  activeTab === 'microblog'
                    ? 'border-pijar bg-pijar text-ink-dark'
                    : 'border-line bg-card text-ink-secondary hover:border-line-hover hover:text-ink-primary',
                ].join(' ')}
              >
                Manajemen Microblog (CRUD)
              </button>
            </div>

            {activeTab === 'products' ? (
              <div id="panel-products" role="tabpanel" aria-labelledby="tab-products" className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[380px_1fr]">
                <div className="rounded-[12px] border border-line/80 bg-card p-6">
                  <h2 className="mb-4 text-xl font-bold">
                    {productForm.id ? `Edit Produk: ${productForm.name}` : 'Tambah Produk Baru'}
                  </h2>
                  <form onSubmit={handleProductSubmit} noValidate className="flex flex-col gap-3.5">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="product-name" className="text-sm font-semibold text-ink-secondary">
                        Nama Produk
                      </label>
                      <input
                        id="product-name"
                        type="text"
                        required
                        aria-invalid={Boolean(productTouched.name && productErrors.name)}
                        value={productForm.name}
                        onBlur={() => setProductTouched((t) => ({ ...t, name: true }))}
                        onChange={(e) => {
                          setProductForm((f) => ({ ...f, name: e.target.value }));
                          setProductSubmitError('');
                        }}
                        placeholder="Mis. Es Kopi Pandan"
                        className={[
                          'min-h-12 rounded-[6px] border bg-void px-3.5 text-sm text-ink-primary focus:outline-none',
                          productTouched.name && productErrors.name
                            ? 'border-danger focus:border-danger'
                            : 'border-line focus:border-pijar',
                        ].join(' ')}
                      />
                      {productTouched.name && productErrors.name && (
                        <span className="text-xs font-medium text-danger">{productErrors.name}</span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="product-category" className="text-sm font-semibold text-ink-secondary">
                          Kategori
                        </label>
                        <select
                          id="product-category"
                          value={productForm.category}
                          onChange={(e) => setProductForm((f) => ({ ...f, category: e.target.value }))}
                          className="min-h-12 rounded-[6px] border border-line bg-void px-3 text-sm text-ink-primary focus:border-pijar focus:outline-none"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="product-price" className="text-sm font-semibold text-ink-secondary">
                          Harga (Rp)
                        </label>
                        <input
                          id="product-price"
                          type="number"
                          min="1000"
                          step="500"
                          required
                          aria-invalid={Boolean(productTouched.price && productErrors.price)}
                          value={productForm.price}
                          onBlur={() => setProductTouched((t) => ({ ...t, price: true }))}
                          onChange={(e) => {
                            setProductForm((f) => ({ ...f, price: e.target.value }));
                            setProductSubmitError('');
                          }}
                          placeholder="15000"
                          className={[
                            'min-h-12 rounded-[6px] border bg-void px-3.5 text-sm text-ink-primary tabular-nums focus:outline-none',
                            productTouched.price && productErrors.price
                              ? 'border-danger focus:border-danger'
                              : 'border-line focus:border-pijar',
                          ].join(' ')}
                        />
                        {productTouched.price && productErrors.price && (
                          <span className="text-xs font-medium text-danger">{productErrors.price}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="product-variant" className="text-sm font-semibold text-ink-secondary">
                        Info Varian / Penyajian
                      </label>
                      <input
                        id="product-variant"
                        type="text"
                        value={productForm.variantNote}
                        onChange={(e) => setProductForm((f) => ({ ...f, variantNote: e.target.value }))}
                        placeholder="Mis. Es Rp15.000 · Panas Rp13.000"
                        className="min-h-12 rounded-[6px] border border-line bg-void px-3.5 text-sm text-ink-primary focus:border-pijar focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="product-preset" className="text-sm font-semibold text-ink-secondary">
                        Pilih Foto Lokal (Opsional)
                      </label>
                      <select
                        id="product-preset"
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) setProductForm((f) => ({ ...f, image: e.target.value }));
                        }}
                        className="min-h-12 rounded-[6px] border border-line bg-void px-3 text-sm text-ink-primary focus:border-pijar focus:outline-none"
                      >
                        <option value="">Pilih foto preset lokal</option>
                        {IMAGE_PRESETS.map((p) => (
                          <option key={p.path} value={p.path}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="product-image" className="text-sm font-semibold text-ink-secondary">
                        Path / URL Gambar
                      </label>
                      <input
                        id="product-image"
                        type="text"
                        value={productForm.image}
                        onChange={(e) => setProductForm((f) => ({ ...f, image: e.target.value }))}
                        placeholder="assets/menu/kopi-susu-gula-aren.jpg"
                        className="min-h-12 rounded-[6px] border border-line bg-void px-3.5 text-sm text-ink-primary focus:border-pijar focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="product-description" className="text-sm font-semibold text-ink-secondary">
                        Deskripsi Singkat
                      </label>
                      <textarea
                        id="product-description"
                        required
                        rows={3}
                        aria-invalid={Boolean(productTouched.description && productErrors.description)}
                        value={productForm.description}
                        onBlur={() => setProductTouched((t) => ({ ...t, description: true }))}
                        onChange={(e) => {
                          setProductForm((f) => ({ ...f, description: e.target.value }));
                          setProductSubmitError('');
                        }}
                        placeholder="Jelaskan rasa dan karakter menu maksimal 2 kalimat."
                        className={[
                          'rounded-[6px] border bg-void p-3 text-sm text-ink-primary focus:outline-none',
                          productTouched.description && productErrors.description
                            ? 'border-danger focus:border-danger'
                            : 'border-line focus:border-pijar',
                        ].join(' ')}
                      />
                      {productTouched.description && productErrors.description && (
                        <span className="text-xs font-medium text-danger">{productErrors.description}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-5">
                      <label className="inline-flex items-center gap-2 text-sm text-ink-primary">
                        <input
                          type="checkbox"
                          checked={productForm.available}
                          onChange={(e) => setProductForm((f) => ({ ...f, available: e.target.checked }))}
                          className="h-4.5 w-4.5 accent-pijar"
                        />
                        <span>Tersedia</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm text-ink-primary">
                        <input
                          type="checkbox"
                          checked={productForm.bestSeller}
                          onChange={(e) => setProductForm((f) => ({ ...f, bestSeller: e.target.checked }))}
                          className="h-4.5 w-4.5 accent-pijar"
                        />
                        <span>Tandai Favorit</span>
                      </label>
                    </div>

                    {productSubmitError && (
                      <p role="alert" className="text-sm font-medium text-danger">
                        {productSubmitError}
                      </p>
                    )}

                    <div className="mt-1 flex gap-2.5">
                      <button
                        type="submit"
                        className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[6px] bg-pijar px-4 text-sm font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97]"
                      >
                        {productForm.id ? 'Perbarui Produk' : 'Simpan Produk'}
                      </button>
                      {productForm.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setProductForm(EMPTY_PRODUCT);
                            setProductTouched({});
                            setProductSubmitError('');
                          }}
                          className="inline-flex min-h-12 items-center justify-center rounded-[6px] border border-line bg-void px-4 text-sm font-semibold text-ink-primary active:scale-[0.97]"
                        >
                          Batal Edit
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold">Daftar Produk</h2>
                    <input
                      type="search"
                      aria-label="Cari produk di admin"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Cari produk..."
                      className="min-h-12 w-full sm:w-64 rounded-[6px] border border-line bg-card px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-pijar focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-3" aria-live="polite">
                    {loading &&
                      Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-20 animate-pulse rounded-[10px] bg-card" aria-hidden="true" />
                      ))}

                    {!loading && loadError && (
                      <div role="alert" className="rounded-[10px] bg-danger-bg p-6 text-center text-sm text-danger-text">
                        {loadError}
                      </div>
                    )}

                    {!loading && !loadError && filteredProducts.length === 0 && (
                      <div role="status" className="rounded-[10px] bg-card p-8 text-center">
                        <h3 className="text-base font-bold">
                          {products.length === 0 ? 'Belum ada produk' : 'Produk tidak ditemukan'}
                        </h3>
                        <p className="mt-1 text-sm text-ink-secondary">
                          {products.length === 0
                            ? 'Gunakan formulir di samping untuk menambahkan produk pertama.'
                            : 'Tidak ada nama atau kategori yang cocok dengan pencarian.'}
                        </p>
                      </div>
                    )}

                    {!loading &&
                      !loadError &&
                      filteredProducts.map((product) => (
                        <article
                          key={product.id}
                          className="flex flex-col justify-between gap-3.5 rounded-[10px] border border-line/80 bg-card p-4 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3.5">
                            <img
                              src={sanitizeImageUrl(product.image)}
                              alt={product.name}
                              width="56"
                              height="56"
                              loading="lazy"
                              className="h-14 w-14 shrink-0 rounded-[6px] bg-void object-cover"
                            />
                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold">{product.name}</h3>
                              <div className="mt-1 flex flex-wrap items-center gap-3 text-[0.83rem] text-ink-muted">
                                <span>{product.category}</span>
                                <strong className="text-pijar tabular-nums">{formatRupiah(product.price)}</strong>
                                <span className={product.available ? 'font-semibold text-ok' : 'font-semibold text-danger-text'}>
                                  {product.available ? 'Tersedia' : 'Habis'}
                                </span>
                                {product.bestSeller && (
                                  <span className="font-semibold text-pijar">Favorit</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                haptic(5);
                                setProductForm({
                                  id: product.id,
                                  name: product.name,
                                  category: product.category,
                                  price: String(product.price),
                                  variantNote: product.variantNote || '',
                                  image: product.image || IMAGE_PRESETS[0].path,
                                  description: product.description || '',
                                  available: Boolean(product.available),
                                  bestSeller: Boolean(product.bestSeller),
                                });
                                setProductTouched({});
                                setProductSubmitError('');
                              }}
                              className="inline-flex min-h-11 items-center rounded-[6px] border border-line bg-void px-3.5 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product)}
                              className="inline-flex min-h-11 items-center rounded-[6px] bg-danger-bg px-3.5 text-sm font-semibold text-danger-text hover:bg-[#46283a] active:scale-[0.97]"
                            >
                              Hapus
                            </button>
                          </div>
                        </article>
                      ))}
                  </div>
                </div>
              </div>
            ) : (
              <div id="panel-microblog" role="tabpanel" aria-labelledby="tab-microblog" className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[380px_1fr]">
                <div className="rounded-[12px] border border-line/80 bg-card p-6">
                  <h2 className="mb-4 text-xl font-bold">
                    {postForm.id ? 'Edit Catatan Microblog' : 'Tulis Catatan Baru'}
                  </h2>
                  <form onSubmit={handlePostSubmit} noValidate className="flex flex-col gap-3.5">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="post-title" className="text-sm font-semibold text-ink-secondary">
                        Judul Catatan
                      </label>
                      <input
                        id="post-title"
                        type="text"
                        required
                        aria-invalid={Boolean(postTouched.title && postErrors.title)}
                        value={postForm.title}
                        onBlur={() => setPostTouched((t) => ({ ...t, title: true }))}
                        onChange={(e) => {
                          setPostForm((f) => ({ ...f, title: e.target.value }));
                          setPostSubmitError('');
                        }}
                        placeholder="Mis. Jam Buka Akhir Pekan Kopi Pijar"
                        className={[
                          'min-h-12 rounded-[6px] border bg-void px-3.5 text-sm text-ink-primary focus:outline-none',
                          postTouched.title && postErrors.title
                            ? 'border-danger focus:border-danger'
                            : 'border-line focus:border-pijar',
                        ].join(' ')}
                      />
                      {postTouched.title && postErrors.title && (
                        <span className="text-xs font-medium text-danger">{postErrors.title}</span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="post-tag" className="text-sm font-semibold text-ink-secondary">
                          Topik
                        </label>
                        <select
                          id="post-tag"
                          value={postForm.tag}
                          onChange={(e) => setPostForm((f) => ({ ...f, tag: e.target.value }))}
                          className="min-h-12 rounded-[6px] border border-line bg-void px-3 text-sm text-ink-primary focus:border-pijar focus:outline-none"
                        >
                          <option value="Outlet">Outlet</option>
                          <option value="Menu">Menu</option>
                          <option value="Dapur">Dapur</option>
                          <option value="Komunitas">Komunitas</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="post-date" className="text-sm font-semibold text-ink-secondary">
                          Tanggal
                        </label>
                        <input
                          id="post-date"
                          type="date"
                          required
                          value={postForm.date}
                          onChange={(e) => setPostForm((f) => ({ ...f, date: e.target.value }))}
                          className="min-h-12 rounded-[6px] border border-line bg-void px-3 text-sm text-ink-primary focus:border-pijar focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="post-excerpt" className="text-sm font-semibold text-ink-secondary">
                        Ringkasan (Tampil di Kartu)
                      </label>
                      <textarea
                        id="post-excerpt"
                        required
                        rows={2}
                        aria-invalid={Boolean(postTouched.excerpt && postErrors.excerpt)}
                        value={postForm.excerpt}
                        onBlur={() => setPostTouched((t) => ({ ...t, excerpt: true }))}
                        onChange={(e) => {
                          setPostForm((f) => ({ ...f, excerpt: e.target.value }));
                          setPostSubmitError('');
                        }}
                        placeholder="Ringkasan singkat 1-2 kalimat."
                        className={[
                          'rounded-[6px] border bg-void p-3 text-sm text-ink-primary focus:outline-none',
                          postTouched.excerpt && postErrors.excerpt
                            ? 'border-danger focus:border-danger'
                            : 'border-line focus:border-pijar',
                        ].join(' ')}
                      />
                      {postTouched.excerpt && postErrors.excerpt && (
                        <span className="text-xs font-medium text-danger">{postErrors.excerpt}</span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="post-content" className="text-sm font-semibold text-ink-secondary">
                        Isi Lengkap Catatan
                      </label>
                      <textarea
                        id="post-content"
                        required
                        rows={4}
                        aria-invalid={Boolean(postTouched.content && postErrors.content)}
                        value={postForm.content}
                        onBlur={() => setPostTouched((t) => ({ ...t, content: true }))}
                        onChange={(e) => {
                          setPostForm((f) => ({ ...f, content: e.target.value }));
                          setPostSubmitError('');
                        }}
                        placeholder="Tulis cerita atau pembaruan lengkap di sini..."
                        className={[
                          'rounded-[6px] border bg-void p-3 text-sm text-ink-primary focus:outline-none',
                          postTouched.content && postErrors.content
                            ? 'border-danger focus:border-danger'
                            : 'border-line focus:border-pijar',
                        ].join(' ')}
                      />
                      {postTouched.content && postErrors.content && (
                        <span className="text-xs font-medium text-danger">{postErrors.content}</span>
                      )}
                    </div>

                    <label className="inline-flex items-center gap-2 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        checked={postForm.published}
                        onChange={(e) => setPostForm((f) => ({ ...f, published: e.target.checked }))}
                        className="h-4.5 w-4.5 accent-pijar"
                      />
                      <span>Tayangkan di halaman publik</span>
                    </label>

                    {postSubmitError && (
                      <p role="alert" className="text-sm font-medium text-danger">
                        {postSubmitError}
                      </p>
                    )}

                    <div className="mt-1 flex gap-2.5">
                      <button
                        type="submit"
                        className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[6px] bg-pijar px-4 text-sm font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97]"
                      >
                        {postForm.id ? 'Perbarui Catatan' : 'Simpan Catatan'}
                      </button>
                      {postForm.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setPostForm(makeEmptyPost());
                            setPostTouched({});
                            setPostSubmitError('');
                          }}
                          className="inline-flex min-h-12 items-center justify-center rounded-[6px] border border-line bg-void px-4 text-sm font-semibold text-ink-primary active:scale-[0.97]"
                        >
                          Batal Edit
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                <div>
                  <h2 className="mb-4 text-xl font-bold">Daftar Microblog</h2>
                  <div className="flex flex-col gap-3" aria-live="polite">
                    {posts.length === 0 ? (
                      <div role="status" className="rounded-[10px] bg-card p-8 text-center">
                        <h3 className="text-base font-bold">Belum ada catatan microblog</h3>
                        <p className="mt-1 text-sm text-ink-secondary">
                          Buat pembaruan singkat di formulir sebelah kiri untuk ditampilkan di halaman depan.
                        </p>
                      </div>
                    ) : (
                      posts.map((post) => (
                        <article
                          key={post.id}
                          className="flex flex-col justify-between gap-3.5 rounded-[10px] border border-line/80 bg-card p-4 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-base font-bold">{post.title}</h3>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-[0.83rem] text-ink-muted">
                              <span className="font-semibold text-pijar">{post.tag}</span>
                              <span>{formatDateID(post.date)}</span>
                              <span className={post.published !== false ? 'font-semibold text-ok' : ''}>
                                {post.published !== false ? 'Tayang' : 'Draft'}
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                haptic(5);
                                setPostForm({
                                  id: post.id,
                                  title: post.title,
                                  tag: post.tag,
                                  date: post.date,
                                  excerpt: post.excerpt,
                                  content: post.content,
                                  published: post.published !== false,
                                });
                                setPostTouched({});
                                setPostSubmitError('');
                              }}
                              className="inline-flex min-h-11 items-center rounded-[6px] border border-line bg-void px-3.5 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePost(post)}
                              className="inline-flex min-h-11 items-center rounded-[6px] bg-danger-bg px-3.5 text-sm font-semibold text-danger-text hover:bg-[#46283a] active:scale-[0.97]"
                            >
                              Hapus
                            </button>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
