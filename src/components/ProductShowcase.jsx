import { useMemo, useState } from 'react';
import { CATEGORIES, formatRupiah, getStationLabel, sanitizeImageUrl } from '../lib/store';

export default function ProductShowcase({
  products,
  loading,
  error,
  cartCount,
  onOpenCart,
  onSelectProduct,
  onAddToCart,
  onRecoverDemo,
}) {
  const [category, setCategory] = useState('Semua');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== 'Semua' && p.category !== category) return false;
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    });
  }, [products, category, search]);

  const filterOptions = ['Semua', ...CATEGORIES];

  return (
    <section id="menu" aria-labelledby="menu-heading" className="py-18 sm:py-24">
      <div className="mx-auto w-[min(1140px,calc(100%-2rem))]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="menu-heading" className="text-[clamp(1.75rem,3.2vw,2.55rem)] font-bold">
              Menu Kopi, Non-Coffee, dan Mie
            </h2>
            <p className="mt-2 text-ink-secondary">
              Tersimpan di browser agar selaras langsung dengan manajemen produk di Admin Dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex min-h-11 items-center justify-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
          >
            Lihat Keranjang (<span className="tabular-nums">{cartCount}</span>)
          </button>
        </div>

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori menu">
            {filterOptions.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
                className={[
                  'min-h-12 rounded-[6px] border px-4 text-sm font-semibold transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.97]',
                  category === cat
                    ? 'border-pijar bg-pijar text-ink-dark'
                    : 'border-line bg-card text-ink-secondary hover:border-line-hover hover:text-ink-primary',
                ].join(' ')}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative min-w-[min(100%,270px)]">
            <label htmlFor="menu-search" className="sr-only">
              Cari menu Kopi Pijar
            </label>
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              id="menu-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari menu (mis. Klepon, Matcha)..."
              autoComplete="off"
              className="min-h-12 w-full rounded-[6px] border border-line bg-card py-2.5 pl-10 pr-4 text-[0.92rem] text-ink-primary placeholder:text-ink-muted focus:border-pijar focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          {loading &&
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-3.5 rounded-[12px] bg-card p-5" aria-hidden="true">
                <div className="h-[170px] animate-pulse rounded-[6px] bg-card-hover" />
                <div className="h-5 w-3/4 animate-pulse rounded-[6px] bg-card-hover" />
                <div className="h-4 w-11/12 animate-pulse rounded-[6px] bg-card-hover" />
                <div className="h-11 w-full animate-pulse rounded-[6px] bg-card-hover" />
              </div>
            ))}

          {!loading && error && (
            <div role="alert" className="col-span-full flex flex-col items-center gap-3 rounded-[12px] bg-danger-bg px-6 py-10 text-center">
              <h3 className="text-lg font-bold">Gagal memuat katalog menu</h3>
              <p className="max-w-[46ch] text-sm text-ink-secondary">
                Penyimpanan browser bermasalah ({error}). Coba pulihkan data awal demo.
              </p>
              <button
                type="button"
                onClick={onRecoverDemo}
                className="inline-flex min-h-11 items-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary"
              >
                Pulihkan Data Demo
              </button>
            </div>
          )}

          {!loading && !error && products.length === 0 && (
            <div role="status" className="col-span-full flex flex-col items-center gap-3 rounded-[12px] bg-card px-6 py-10 text-center">
              <h3 className="text-lg font-bold">Belum ada menu tersedia</h3>
              <p className="max-w-[46ch] text-sm text-ink-secondary">
                Tambahkan produk dari Admin Dashboard atau pulihkan katalog awal Kopi Pijar.
              </p>
              <button
                type="button"
                onClick={onRecoverDemo}
                className="inline-flex min-h-11 items-center rounded-[6px] border border-line bg-void px-4 text-sm font-semibold text-ink-primary"
              >
                Pulihkan Katalog Awal
              </button>
            </div>
          )}

          {!loading && !error && products.length > 0 && filtered.length === 0 && (
            <div role="status" className="col-span-full flex flex-col items-center gap-3 rounded-[12px] bg-card px-6 py-10 text-center">
              <h3 className="text-lg font-bold">Menu tidak ditemukan</h3>
              <p className="max-w-[46ch] text-sm text-ink-secondary">
                Tidak ada item yang cocok dengan pencarian atau kategori yang dipilih.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('Semua');
                  setSearch('');
                }}
                className="inline-flex min-h-11 items-center rounded-[6px] border border-line bg-void px-4 text-sm font-semibold text-ink-primary"
              >
                Reset Filter
              </button>
            </div>
          )}

          {!loading &&
            !error &&
            filtered.map((product) => {
              const station = getStationLabel(product.category);
              const categoryText = product.bestSeller
                ? `${station} · Favorit`
                : `${station} · ${product.category}`;
              return (
                <article
                  key={product.id}
                  className="hover-lift group flex flex-col overflow-hidden rounded-[12px] bg-card"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-void">
                    <img
                      src={sanitizeImageUrl(product.image)}
                      alt={product.name}
                      width="480"
                      height="360"
                      loading="lazy"
                      decoding="async"
                      className="hover-zoom-img h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <div className="flex items-center justify-between gap-2 text-[0.8rem] text-ink-muted">
                      <span>{categoryText}</span>
                      <span className={product.available ? 'font-semibold text-ok' : 'font-semibold text-danger-text'}>
                        {product.available ? 'Tersedia' : 'Habis'}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[1.15rem] font-bold">{product.name}</h3>
                      <span className="font-display text-[1.08rem] font-extrabold text-pijar tabular-nums whitespace-nowrap">
                        {formatRupiah(product.price)}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-[0.9rem] leading-relaxed text-ink-secondary">
                      {product.description}
                    </p>
                    <p className="text-[0.82rem] text-ink-muted">{product.variantNote}</p>
                    <div className="mt-auto flex gap-2.5 pt-3">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[6px] border border-line bg-void px-3 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
                      >
                        Detail
                      </button>
                      <button
                        type="button"
                        disabled={!product.available}
                        onClick={() => onAddToCart(product)}
                        className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[6px] bg-pijar px-3 text-sm font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97] disabled:opacity-45"
                      >
                        {product.available ? '+ Tambah' : 'Habis'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      </div>
    </section>
  );
}
