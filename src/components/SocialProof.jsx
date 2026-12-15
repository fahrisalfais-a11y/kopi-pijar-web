const SAMPLE_TESTIMONIALS = [
  {
    quote:
      '“Biasanya duduk di meja seberang jalan bareng teman kampus. Enaknya sekarang bisa langsung cek menu dan pesan Es Kopi Klepon tanpa bolak-balik ke kasir.”',
    name: '[Contoh Pelanggan 1]',
    role: 'Mahasiswa · Meja Seberang Jalan (Demo)',
  },
  {
    quote:
      '“Pilihan non-coffee seperti Matcha Oreo tidak terlalu manis. Malam hari sambil kerja santai dan pesan Mie Ayam Geprek level 2 sangat pas.”',
    name: '[Contoh Pelanggan 2]',
    role: 'Desainer Lepas · Meja Luar (Demo)',
  },
  {
    quote:
      '“Tampilannya enak dibaca malam hari dan harganya jelas sejak awal. Americano panasnya konsisten, pas buat mampir sebentar sebelum pulang.”',
    name: '[Contoh Pelanggan 3]',
    role: 'Pekerja Malam · Meja Dalam (Demo)',
  },
];

export default function SocialProof() {
  return (
    <section id="testimoni" aria-labelledby="social-heading" className="bg-elevated py-18 sm:py-24">
      <div className="mx-auto w-[min(1140px,calc(100%-2rem))]">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 id="social-heading" className="text-[clamp(1.75rem,3.2vw,2.55rem)] font-bold">
            Kesan dari meja-meja Kopi Pijar
          </h2>
          <div
            role="note"
            className="inline-flex items-center rounded-[6px] bg-warn-bg px-4 py-2.5 text-[0.85rem] font-medium text-warn-text"
          >
            Konten demonstrasi: contoh testimoni ilustratif, bukan ulasan terverifikasi.
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {SAMPLE_TESTIMONIALS.map((item) => (
            <article
              key={item.name}
              className="flex flex-col justify-between gap-5 rounded-[12px] bg-card p-6 sm:p-7"
            >
              <p className="text-[0.97rem] leading-relaxed text-ink-primary">{item.quote}</p>
              <div className="flex flex-col gap-0.5">
                <div className="font-display text-[0.98rem] font-bold text-ink-primary">{item.name}</div>
                <div className="text-[0.83rem] text-ink-muted">{item.role}</div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
