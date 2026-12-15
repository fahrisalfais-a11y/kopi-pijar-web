import { useMemo, useState } from 'react';
import ReadingMorphCard from '@/components/ui/reading-morph-card';
import { CATEGORIES, formatRupiah, getStationLabel, sanitizeImageUrl } from '../lib/store';

function buildProductScenes(product, allProducts) {
  const ownSrc = sanitizeImageUrl(product.image);
  const scenes = [{ src: ownSrc, alt: product.name }];
  const seen = new Set([ownSrc]);

  const candidates = [
    ...allProducts.filter((item) => item.id !== product.id && item.category === product.category),
    ...allProducts.filter((item) => item.id !== product.id && item.category !== product.category),
  ];

  for (const item of candidates) {
    const src = sanitizeImageUrl(item.image);
    if (!seen.has(src)) {
      seen.add(src);
      scenes.push({ src, alt: `${item.name} (${item.category})` });
    }
    if (scenes.length >= 3) break;
  }

  return scenes;
}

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
            <p className="mt-1 text-[0.84rem] text-ink-muted">
              Arahkan kursor atau ketuk kartu untuk melihat galeri, catatan racikan, dan tombol tambah keranjang.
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

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          {loading &&
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-[456px] animate-pulse rounded-[22px] bg-card"
                aria-hidden="true"
              />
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
              const subtitle = product.bestSeller
                ? `${station} · ${product.category} · Favorit`
                : `${station} · ${product.category}`;
              const synopsis = `${product.description} ${product.variantNote || ''}`.trim();
              const scenes = buildProductScenes(product, products);
              const stats = [
                { value: formatRupiah(product.price), label: 'Harga' },
                { value: product.available ? 'Tersedia' : 'Habis', label: 'Status' },
                { value: station, label: 'Stasiun' },
                {
                  value: product.bestSeller ? 'Favorit' : product.category,
                  label: 'Pilihan',
                  restOnly: true,
                },
              ];

              return (
                <ReadingMorphCard
                  key={product.id}
                  width="100%"
                  height="456px"
                  fontHref={null}
                  title={product.name}
                  author={subtitle}
                  synopsis={synopsis}
                  scenes={scenes}
                  stats={stats}
                  resumeLabel={product.available ? '+ Keranjang' : 'Habis'}
                  disabled={!product.available}
                  onResume={() => onAddToCart(product)}
                  detailLabel="Detail"
                  onDetail={() => onSelectProduct(product)}
                />
              );
            })}
        </div>
      </div>
    </section>
  );
}
