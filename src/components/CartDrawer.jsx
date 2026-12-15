import { useEffect, useRef, useState } from 'react';
import { formatRupiah, sanitizeImageUrl } from '../lib/store';
import {
  SpringAnimator,
  computeVelocity,
  haptic,
  prefersReducedMotion,
  project,
  rubberband,
} from '../lib/physics';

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

/**
 * Apple Fluid Cart Drawer:
 * - 1:1 Pointer Events drag tracking with 10px horizontal hysteresis (preserves vertical list scroll)
 * - Rubber-band resistance when dragging left past 0
 * - Velocity handoff + Apple momentum projection (project(v, 0.992)) on release
 * - Interruptible mid-flight spring (can grab while closing and pull back open)
 */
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
  const [rendered, setRendered] = useState(false);

  const panelRef = useRef(null);
  const backdropRef = useRef(null);
  const closeRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const springRef = useRef(null);
  const dragRef = useRef({
    active: false,
    locked: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startOffset: 0,
    samples: [],
  });

  // Step 1: Mount drawer when opening, or animate closed when closing
  useEffect(() => {
    if (open) {
      lastFocusedRef.current = document.activeElement;
      setRendered(true);
      return undefined;
    }
    if (rendered && springRef.current) {
      const closed = Math.min(440, window.innerWidth) + 24;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        setRendered(false);
        lastFocusedRef.current?.focus?.();
      };
      springRef.current.animateTo(closed, {
        dampingRatio: 1.0,
        response: 0.24,
        onRest: finish,
      });
      const fallback = window.setTimeout(finish, 420);
      return () => window.clearTimeout(fallback);
    }
    return undefined;
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Step 2: Once mounted, attach spring + Escape + scroll lock
  useEffect(() => {
    if (!rendered) return undefined;
    const closed = Math.min(440, window.innerWidth) + 24;

    const applyPosition = (x) => {
      if (panelRef.current) {
        panelRef.current.style.transform = `translateX(${x.toFixed(2)}px)`;
      }
      if (backdropRef.current) {
        const progress = Math.max(0, Math.min(1, 1 - x / Math.max(closed, 1)));
        backdropRef.current.style.opacity = progress.toFixed(3);
      }
    };

    springRef.current = new SpringAnimator(closed, applyPosition);
    applyPosition(closed);

    if (prefersReducedMotion()) {
      springRef.current.snap(0);
    } else {
      springRef.current.animateTo(0, { dampingRatio: 0.96, response: 0.32 });
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 40);

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        haptic(6);
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      springRef.current?.stop();
    };
  }, [rendered]); // eslint-disable-line react-hooks/exhaustive-deps

  function onPointerDown(event) {
    if (event.button !== 0 || event.target.closest('button, select, input, a')) return;
    springRef.current?.stop();
    dragRef.current = {
      active: true,
      locked: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: springRef.current?.value || 0,
      samples: [{ value: event.clientX, time: performance.now() }],
    };
  }

  function onPointerMove(event) {
    const d = dragRef.current;
    if (!d.active || event.pointerId !== d.pointerId) return;

    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    if (!d.locked) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        d.active = false;
        return;
      }
      d.locked = true;
      panelRef.current?.setPointerCapture?.(event.pointerId);
    }

    const width = panelRef.current?.offsetWidth || 440;
    const raw = d.startOffset + dx;
    const nextX = raw < 0 ? rubberband(raw, width, 0.35) : raw;

    springRef.current?.snap(nextX);
    d.samples.push({ value: event.clientX, time: performance.now() });
    if (d.samples.length > 6) d.samples.shift();
  }

  function onPointerUp(event) {
    const d = dragRef.current;
    if (!d.active || event.pointerId !== d.pointerId) return;
    d.active = false;
    if (!d.locked) return;

    const width = panelRef.current?.offsetWidth || 440;
    const velocity = computeVelocity(d.samples);
    const currentX = springRef.current?.value || 0;
    const projected = currentX + project(velocity, 0.992);

    if (projected > width * 0.42) {
      haptic(8);
      onClose();
      springRef.current?.animateTo(width + 24, {
        dampingRatio: 0.95,
        response: 0.28,
        velocity: Math.max(0, velocity),
        onRest: () => {
          setRendered(false);
          lastFocusedRef.current?.focus?.();
        },
      });
    } else {
      springRef.current?.animateTo(0, {
        dampingRatio: Math.abs(velocity) > 300 ? 0.82 : 1.0,
        response: 0.32,
        velocity,
      });
    }
  }

  if (!rendered) return null;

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
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        ref={backdropRef}
        onClick={onClose}
        className="fixed inset-0 bg-black/78"
      />

      <div
        ref={panelRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative z-10 flex h-screen w-[min(440px,100vw)] touch-pan-y flex-col border-l border-line bg-elevated p-6"
      >
        <div className="mb-3 flex items-start justify-between gap-4">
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

        <div className="mb-4 flex items-center justify-between gap-2 rounded-[6px] bg-warn-bg px-3.5 py-2.5 text-[0.82rem] font-medium text-warn-text">
          <span>Mode demo lokal: tanpa pembayaran nyata.</span>
          <span className="hidden sm:inline text-ink-muted">Geser kanan untuk tutup</span>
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
                    onClick={() => {
                      haptic(6);
                      onUpdateQty(product.id, -1);
                    }}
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
                    onClick={() => {
                      haptic(6);
                      onUpdateQty(product.id, 1);
                    }}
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
                onChange={(event) => {
                  haptic(5);
                  setOrderMode(event.target.value);
                }}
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
              onClick={() => {
                haptic(8);
                onClear();
              }}
              className="inline-flex min-h-12 items-center justify-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97] disabled:opacity-45"
            >
              Kosongkan
            </button>
            <button
              type="button"
              disabled={rows.length === 0}
              onClick={() => {
                haptic([10, 30, 12]);
                onSubmitOrder(
                  orderMode === 'dine-in' ? tableNumber : 'Pickup di Kasir',
                  formatRupiah(total)
                );
              }}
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
