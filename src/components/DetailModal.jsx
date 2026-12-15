import { useEffect, useRef, useState } from 'react';
import { formatDateID, formatRupiah, sanitizeImageUrl } from '../lib/store';
import { SpringAnimator, haptic, prefersReducedMotion } from '../lib/physics';

/**
 * Interruptible spring DetailModal:
 * - Scales smoothly from 0.95 -> 1.0 using critically damped spring (dampingRatio 1.0, response 0.3s)
 * - Falls back to calm opacity cross-fade under prefers-reduced-motion
 */
export default function DetailModal({ modal, onClose, onAddToCart }) {
  const [rendered, setRendered] = useState(false);
  const [cachedModal, setCachedModal] = useState(null);

  const panelRef = useRef(null);
  const backdropRef = useRef(null);
  const closeRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const springRef = useRef(null);

  const isOpen = Boolean(modal);

  useEffect(() => {
    if (modal) setCachedModal(modal);
  }, [modal]);

  useEffect(() => {
    if (isOpen) {
      lastFocusedRef.current = document.activeElement;
      setRendered(true);
      return undefined;
    }
    if (rendered && springRef.current) {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        setRendered(false);
        lastFocusedRef.current?.focus?.();
      };
      springRef.current.animateTo(0, {
        dampingRatio: 1.0,
        response: 0.2,
        onRest: finish,
      });
      const fallback = window.setTimeout(finish, 360);
      return () => window.clearTimeout(fallback);
    }
    return undefined;
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!rendered) return undefined;

    const applyProgress = (p) => {
      const clamped = Math.max(0, Math.min(1.05, p));
      if (backdropRef.current) {
        backdropRef.current.style.opacity = Math.max(0, Math.min(1, clamped)).toFixed(3);
      }
      if (panelRef.current) {
        if (prefersReducedMotion()) {
          panelRef.current.style.opacity = Math.max(0, Math.min(1, clamped)).toFixed(3);
          panelRef.current.style.transform = 'none';
        } else {
          const scale = 0.95 + clamped * 0.05;
          const ty = (1 - clamped) * 10;
          panelRef.current.style.opacity = Math.max(0, Math.min(1, clamped * 1.2)).toFixed(3);
          panelRef.current.style.transform = `translateY(${ty.toFixed(2)}px) scale(${scale.toFixed(4)})`;
        }
      }
    };

    springRef.current = new SpringAnimator(0, applyProgress);
    applyProgress(0);
    springRef.current.animateTo(1, { dampingRatio: 1.0, response: 0.28 });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 35);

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

  if (!rendered || !cachedModal) return null;

  const subtitle = cachedModal.type === 'product' ? cachedModal.item.category : 'Catatan Kopi Pijar';
  const title = cachedModal.type === 'product' ? cachedModal.item.name : cachedModal.item.title || '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        ref={backdropRef}
        onClick={onClose}
        className="fixed inset-0 bg-black/80"
      />
      <div
        ref={panelRef}
        className="relative z-10 max-h-[min(88vh,760px)] w-full max-w-[560px] overflow-y-auto rounded-[12px] border border-line bg-elevated p-6 shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <span className="mb-1 block text-[0.84rem] font-semibold text-pijar">{subtitle}</span>
            <h2 id="detail-modal-title" className="text-[1.5rem] font-bold">
              {title}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] border border-line bg-card text-xl text-ink-primary active:scale-[0.97]"
          >
            &times;
          </button>
        </div>

        {cachedModal.type === 'product' && (
          <div>
            <img
              src={sanitizeImageUrl(cachedModal.item.image)}
              alt={cachedModal.item.name}
              width="560"
              height="350"
              className="mb-4 aspect-[16/10] w-full rounded-[10px] bg-void object-cover"
            />
            <div className="mb-3 flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-ink-muted">{cachedModal.item.category}</span>
              <strong className="font-display text-xl font-extrabold text-pijar tabular-nums">
                {formatRupiah(cachedModal.item.price)}
              </strong>
            </div>
            <p className="mb-2.5 leading-relaxed text-ink-secondary">{cachedModal.item.description}</p>
            <p className="mb-5 text-sm text-ink-muted">Info penyajian: {cachedModal.item.variantNote}</p>
            <button
              type="button"
              disabled={!cachedModal.item.available}
              onClick={() => {
                haptic(8);
                onAddToCart(cachedModal.item);
                onClose();
              }}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-[6px] bg-pijar px-4 text-sm font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97] disabled:opacity-45"
            >
              {cachedModal.item.available ? '+ Tambah ke Keranjang Demo' : 'Stok Sedang Habis'}
            </button>
          </div>
        )}

        {cachedModal.type === 'post' && (
          <div>
            <div className="mb-4 flex items-center justify-between text-sm text-ink-muted">
              <span className="font-semibold text-pijar">{cachedModal.item.tag}</span>
              <time dateTime={cachedModal.item.date}>{formatDateID(cachedModal.item.date)}</time>
            </div>
            {String(cachedModal.item.content || cachedModal.item.excerpt)
              .split(/\n+/)
              .filter(Boolean)
              .map((line, i) => (
                <p key={i} className="mb-3.5 leading-relaxed text-ink-secondary">
                  {line}
                </p>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
