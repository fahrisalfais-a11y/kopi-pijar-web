const FEATURES = [
  {
    title: 'Pesan langsung ke bar',
    body: 'Dari meja luar atau seberang jalan, pesananmu langsung masuk ke antrean bar dan dapur tanpa antre di kasir.',
    lead: true,
  },
  {
    title: 'Racikan segar tiap gelas',
    body: 'Espresso ditarik sesuai pesanan, gula aren dituang pas, dan menu non-coffee diracik seimbang tanpa terlalu manis.',
    lead: false,
  },
  {
    title: 'Katalog selalu terkini',
    body: 'Perubahan menu dari Admin Dashboard langsung terbarui di halaman ini sehingga kamu tahu menu yang siap diseduh.',
    lead: false,
  },
];

export default function Features() {
  return (
    <section id="keunggulan" aria-labelledby="features-heading" className="bg-elevated bg-speckled-graphite py-18 sm:py-24">
      <div className="mx-auto w-[min(1140px,calc(100%-2rem))]">
        <div className="mb-10 max-w-[58ch]">
          <h2 id="features-heading" className="text-[clamp(1.75rem,3.2vw,2.55rem)] font-bold">
            Dirancang untuk ritme nongkrong malam
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {FEATURES.map((item) => (
            <article
              key={item.title}
              className={[
                'hover-lift relative overflow-hidden flex flex-col gap-3 rounded-[12px] p-7',
                item.lead ? 'bg-card-accent' : 'bg-card',
              ].join(' ')}
            >
              {item.lead && (
                <div
                  aria-hidden="true"
                  className="bg-halftone-pijar pointer-events-none absolute inset-y-0 right-0 w-32"
                />
              )}
              <h3 className="relative z-10 text-xl font-bold text-ink-primary">{item.title}</h3>
              <p className="relative z-10 text-[0.94rem] leading-relaxed text-ink-secondary">{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
