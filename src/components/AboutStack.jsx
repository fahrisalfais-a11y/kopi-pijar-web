import { useEffect, useRef } from 'react';
import TableMap3D from './three/TableMap3D';

const AREA_CARDS = [
  {
    area: '7 Meja Dalam',
    range: 'Meja 1 - 7',
    title: 'Dekat bar espresso dengan pencahayaan hangat',
    body: 'Tujuh meja di ruang dalam untuk kerja malam, membaca, atau menikmati espresso dan cappuccino panas langsung dari bar.',
    bgClass: 'bg-card',
    topClass: 'lg:top-[94px]',
  },
  {
    area: '2 Meja Luar',
    range: 'Meja 8 - 9',
    title: 'Teras santai untuk singgah cepat atau berdua',
    body: 'Dua meja teras dengan angin malam yang nyaman. Pesanan kopi dingin dan mie dapur diantar hangat tanpa menunggu di kasir.',
    bgClass: 'bg-card-hover',
    topClass: 'lg:top-[152px]',
  },
  {
    area: '4 Meja Seberang Jalan',
    range: 'Meja 10 - 13',
    title: 'Area paling ramai mulai pukul 20.00',
    body: 'Empat meja terbuka di seberang jalan untuk rombongan teman malam. Cukup pesan dari ponsel dan pesanan langsung masuk ke bar serta dapur.',
    bgClass: 'bg-card-accent',
    topClass: 'lg:top-[212px]',
  },
];

export default function AboutStack({ selectedTable = 9, onSelectTable, onOpenCart }) {
  const cardRefs = useRef([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let ticking = false;
    const updateStack = () => {
      ticking = false;
      const cards = cardRefs.current.filter(Boolean);
      if (window.innerWidth < 1024) {
        cards.forEach((el) => {
          el.style.transform = '';
        });
        return;
      }
      for (let i = 0; i < cards.length - 1; i += 1) {
        const curr = cards[i];
        const next = cards[i + 1];
        const distance = next.getBoundingClientRect().top - curr.getBoundingClientRect().top;
        const progress = Math.max(0, Math.min(1, 1 - distance / 260));
        curr.style.transform = `scale(${(1 - progress * 0.04).toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateStack);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section id="tentang" aria-labelledby="about-heading" className="py-18 sm:py-24">
      <div className="mx-auto grid w-[min(1140px,calc(100%-2rem))] grid-cols-1 items-start gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
        <div className="flex flex-col gap-5 lg:sticky lg:top-26">
          <h2 id="about-heading" className="text-[clamp(1.75rem,3.2vw,2.55rem)] font-bold">
            Satu outlet akrab untuk malam yang panjang
          </h2>
          <p className="text-ink-secondary leading-relaxed">
            Kopi Pijar adalah kedai malam dengan 13 meja untuk nongkrong santai tanpa berisik.
            Kami menjaga rasa tetap konsisten agar kamu bisa fokus pada obrolan, bukan antrean kasir.
          </p>

          <div className="grid grid-cols-3 gap-3" aria-label="Ringkasan pembagian 13 meja">
            <div className="rounded-[10px] bg-elevated p-4">
              <strong className="block font-display text-2xl font-bold text-pijar tabular-nums">7</strong>
              <span className="text-[0.82rem] text-ink-secondary">Meja Dalam</span>
            </div>
            <div className="rounded-[10px] bg-elevated p-4">
              <strong className="block font-display text-2xl font-bold text-pijar tabular-nums">2</strong>
              <span className="text-[0.82rem] text-ink-secondary">Meja Luar</span>
            </div>
            <div className="rounded-[10px] bg-elevated p-4">
              <strong className="block font-display text-2xl font-bold text-pijar tabular-nums">4</strong>
              <span className="text-[0.82rem] text-ink-secondary">Seberang Jalan</span>
            </div>
          </div>

          <div className="rounded-[12px] bg-card p-6">
            <h3 className="text-lg font-bold">Harga tetap setiap hari</h3>
            <p className="mt-1.5 text-[0.92rem] text-ink-secondary">
              Kopi Pijar tidak memakai promo atau voucher, jadi harga di katalog adalah harga final di kasir.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-6 pb-6" aria-label="Tiga area duduk Kopi Pijar">
          {AREA_CARDS.map((card, idx) => (
            <article
              key={card.area}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={[
                'stack-card-motion rounded-[12px] p-6 sm:p-8 shadow-[0_18px_42px_rgba(0,0,0,0.42)] origin-top transition-transform duration-150 lg:sticky',
                card.bgClass,
                card.topClass,
              ].join(' ')}
            >
              <div className="mb-3.5 flex items-baseline justify-between gap-3">
                <span className="text-[0.86rem] font-semibold text-pijar">{card.area}</span>
                <span className="text-[0.84rem] text-ink-muted tabular-nums">{card.range}</span>
              </div>
              <h3 className="text-xl font-bold">{card.title}</h3>
              <p className="mt-2.5 text-ink-secondary leading-relaxed">{card.body}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-14 w-[min(1140px,calc(100%-2rem))]">
        <TableMap3D
          selectedTable={selectedTable}
          onSelectTable={onSelectTable}
          onOpenCart={onOpenCart}
        />
      </div>
    </section>
  );
}
