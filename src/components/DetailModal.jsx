import { useEffect, useRef } from 'react';
import { formatDateID, formatRupiah, sanitizeImageUrl } from '../lib/store';

export default function DetailModal({ modal, onClose, onAddToCart }) {
  const closeRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const isOpen = Boolean(modal);

  useEffect(() => {
    if (!isOpen) return undefined;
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
  }, [isOpen, onClose]);

  const subtitle = modal?.type === 'product' ? modal.item.category : 'Catatan Kopi Pijar';
  const title = modal?.type === 'product' ? modal.item.name : modal?.item?.title || '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      aria-hidden={!isOpen}
      inert={!isOpen ? '' : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={[
        'fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 transition-[opacity,visibility] duration-200',
        isOpen ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none',
      ].join(' ')}
    >
      <div
        className={[
          'max-h-[min(88vh,760px)] w-full max-w-[560px] overflow-y-auto rounded-[12px] bg-elevated p-6 shadow-[0_24px_70px_rgba(0,0,0,0.65)] transition-[transform,opacity] duration-200 ease-[var(--ease-snappy)]',
          isOpen ? 'scale-100 translate-y-0 opacity-100' : 'scale-[0.96] translate-y-2 opacity-0',
        ].join(' ')}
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

        {modal?.type === 'product' && (
          <div>
            <img
              src={sanitizeImageUrl(modal.item.image)}
              alt={modal.item.name}
              width="560"
              height="350"
              className="mb-4 aspect-[16/10] w-full rounded-[10px] bg-void object-cover"
            />
            <div className="mb-3 flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-ink-muted">{modal.item.category}</span>
              <strong className="font-display text-xl font-extrabold text-pijar tabular-nums">
                {formatRupiah(modal.item.price)}
              </strong>
            </div>
            <p className="mb-2.5 leading-relaxed text-ink-secondary">{modal.item.description}</p>
            <p className="mb-5 text-sm text-ink-muted">Info penyajian: {modal.item.variantNote}</p>
            <button
              type="button"
              disabled={!modal.item.available}
              onClick={() => {
                onAddToCart(modal.item);
                onClose();
              }}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-[6px] bg-pijar px-4 text-sm font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97] disabled:opacity-45"
            >
              {modal.item.available ? '+ Tambah ke Keranjang Demo' : 'Stok Sedang Habis'}
            </button>
          </div>
        )}

        {modal?.type === 'post' && (
          <div>
            <div className="mb-4 flex items-center justify-between text-sm text-ink-muted">
              <span className="font-semibold text-pijar">{modal.item.tag}</span>
              <time dateTime={modal.item.date}>{formatDateID(modal.item.date)}</time>
            </div>
            {String(modal.item.content || modal.item.excerpt)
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
