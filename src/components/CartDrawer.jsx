import { useEffect, useRef, useState } from 'react';
import { formatRupiah, sanitizeImageUrl } from '../lib/store';

const TABLES = [
  'Meja 1 (Dalam)',
  'Meja 2 (Dalam)',
  'Meja 3 (Dalam)',
  'Meja 4 (Dalam)',
  'Meja 5 (Dalam)',
  'Meja 6 (Dalam)',
  'Meja 7 (Dalam)',
  'Meja 8 (Luar)',
  'Meja 9 (Luar)',
  'Meja 10 (Seberang)',
  'Meja 11 (Seberang)',
  'Meja 12 (Seberang)',
  'Meja 13 (Seberang)',
];

export default function CartDrawer({
  open,
  cart,
  products,
  onClose,
  onUpdateQty,
  onClear,
  onSubmitOrder,
}) {
  const [orderMode, setOrderMode] = useState('dine-in');
  const [tableNumber, setTableNumber] = useState('Meja 9 (Luar)');
  const closeRef = useRef(null);
  const lastFocusedRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    lastFocusedRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      lastFocusedRef.current?.focus?.();
    };
  }, [open, onClose]);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const rows = cart
    .map((entry) => ({ entry, product: productMap.get(entry.productId) }))
    .filter((row) => Boolean(row.product));

  const total = rows.reduce((sum, row) => sum + row.product.price * row.entry.qty, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      aria-hidden={!open}
      inert={!open ? '' : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={[
        'fixed inset-0 z-50 flex justify-end bg-black/80 transition-[opacity,visibility] duration-200',
        open ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none',
      ].join(' ')}
    >
      <div
        className={[
          'flex h-screen w-[min(440px,100vw)] flex-col bg-elevated p-6 transition-transform duration-300 ease-[var(--ease-drawer)]',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <span className="mb-1 block text-[0.84rem] font-semibold text-pijar">Pesanan Demo</span>
            <h2 id="cart-drawer-title" className="text-[1.45rem] font-bold">
              Keranjang Kamu
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="inline-flex h-12 w-12 items-center justify-center rounded-[6px] border border-line bg-card text-xl text-ink-primary active:scale-[0.97]"
          >
            &times;
          </button>
        </div>

        <div className="mb-4 rounded-[6px] bg-warn-bg px-3.5 py-2.5 text-[0.84rem] font-medium text-warn-text">
          Mode demo lokal: tanpa pembayaran nyata atau koneksi server.
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto py-1">
          {rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-[10px] bg-card px-5 py-9 text-center">
              <h3 className="text-base font-bold">Keranjang masih kosong</h3>
              <p className="text-sm text-ink-secondary">
                Pilih kopi, non-coffee, atau mie dari katalog untuk mencoba simulasi pesanan.
              </p>
            </div>
          ) : (
            rows.map(({ entry, product }) => (
              <div
                key={product.id}
                className="flex items-center gap-3.5 rounded-[10px] bg-card p-3"
              >
                <img
                  src={sanitizeImageUrl(product.image)}
                  alt={product.name}
                  width="58"
                  height="58"
                  className="h-[58px] w-[58px] shrink-0 rounded-[6px] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-[0.95rem] font-bold">{product.name}</h4>
                  <span className="text-[0.82rem] text-ink-muted tabular-nums">
                    {formatRupiah(product.price * entry.qty)}
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5" aria-label={`Jumlah ${product.name}`}>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(product.id, -1)}
                    aria-label="Kurangi jumlah"
                    className="h-11 w-11 rounded-[6px] border border-line bg-void font-bold text-ink-primary hover:border-pijar hover:text-pijar active:scale-[0.97]"
                  >
                    &minus;
                  </button>
                  <span className="min-w-5 text-center text-sm font-semibold tabular-nums">
                    {entry.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(product.id, 1)}
                    aria-label="Tambah jumlah"
                    className="h-11 w-11 rounded-[6px] border border-line bg-void font-bold text-ink-primary hover:border-pijar hover:text-pijar active:scale-[0.97]"
                  >
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3.5 pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="order-mode" className="text-[0.84rem] font-semibold text-ink-secondary">
                Tipe Pesanan
              </label>
              <select
                id="order-mode"
                value={orderMode}
                onChange={(event) => setOrderMode(event.target.value)}
                className="min-h-12 w-full rounded-[6px] border border-line bg-void px-3 text-sm text-ink-primary focus:border-pijar focus:outline-none"
              >
                <option value="dine-in">Dine-In (Meja)</option>
                <option value="pickup">Pickup di Kasir</option>
              </select>
            </div>

            {orderMode === 'dine-in' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="table-number" className="text-[0.84rem] font-semibold text-ink-secondary">
                  Nomor Meja (1-13)
                </label>
                <select
                  id="table-number"
                  value={tableNumber}
                  onChange={(event) => setTableNumber(event.target.value)}
                  className="min-h-12 w-full rounded-[6px] border border-line bg-void px-3 text-sm text-ink-primary focus:border-pijar focus:outline-none"
                >
                  {TABLES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between font-display text-xl font-extrabold">
            <span>Total Estimasi</span>
            <span className="text-pijar tabular-nums">{formatRupiah(total)}</span>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={rows.length === 0}
              onClick={onClear}
              className="inline-flex min-h-12 items-center justify-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97] disabled:opacity-45"
            >
              Kosongkan
            </button>
            <button
              type="button"
              disabled={rows.length === 0}
              onClick={() =>
                onSubmitOrder(
                  orderMode === 'dine-in' ? tableNumber : 'Pickup di Kasir',
                  formatRupiah(total)
                )
              }
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[6px] bg-pijar px-4 text-sm font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97] disabled:opacity-45"
            >
              Kirim Ringkasan Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
