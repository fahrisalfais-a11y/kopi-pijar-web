import { formatDateID } from '../lib/store';

export default function MicroblogSection({ posts, loading, error, onReadPost, onRecoverDemo }) {
  return (
    <section id="catatan" aria-labelledby="blog-heading" className="relative overflow-hidden py-18 sm:py-24">
      <div
        aria-hidden="true"
        className="bg-halftone-muted pointer-events-none absolute right-0 top-0 h-44 w-64 sm:w-80 opacity-90"
      />
      <div className="relative z-10 mx-auto w-[min(1140px,calc(100%-2rem))]">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="blog-heading" className="text-[clamp(1.75rem,3.2vw,2.55rem)] font-bold">
              Catatan dari bar dan dapur
            </h2>
            <p className="mt-2 text-ink-secondary">
              Kabar singkat soal racikan, dapur mie, dan suasana 13 meja Kopi Pijar.
            </p>
          </div>
          <a
            href="admin.html#microblog"
            className="inline-flex min-h-11 items-center justify-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary hover:border-line-hover active:scale-[0.97]"
          >
            Kelola di Admin Demo
          </a>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3" aria-live="polite">
          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-3 rounded-[12px] bg-card p-6" aria-hidden="true">
                <div className="h-4 w-1/3 animate-pulse rounded-[6px] bg-card-hover" />
                <div className="h-6 w-5/6 animate-pulse rounded-[6px] bg-card-hover" />
                <div className="h-14 w-full animate-pulse rounded-[6px] bg-card-hover" />
              </div>
            ))}

          {!loading && error && (
            <div role="alert" className="col-span-full flex flex-col items-center gap-3 rounded-[12px] bg-danger-bg px-6 py-10 text-center">
              <h3 className="text-lg font-bold">Catatan tidak dapat dimuat</h3>
              <p className="text-sm text-ink-secondary">Terjadi kendala saat membaca catatan dari localStorage.</p>
              <button
                type="button"
                onClick={onRecoverDemo}
                className="inline-flex min-h-11 items-center rounded-[6px] border border-line bg-card px-4 text-sm font-semibold text-ink-primary"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {!loading && !error && posts.length === 0 && (
            <div role="status" className="col-span-full flex flex-col items-center gap-3 rounded-[12px] bg-card px-6 py-10 text-center">
              <h3 className="text-lg font-bold">Belum ada catatan terbaru</h3>
              <p className="text-sm text-ink-secondary">
                Tambahkan pembaruan singkat dari bar atau dapur melalui Admin Dashboard.
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            posts.slice(0, 6).map((post) => (
              <article
                key={post.id}
                className="hover-lift flex flex-col gap-3 rounded-[12px] bg-card p-6"
              >
                <div className="flex items-center justify-between gap-2 text-[0.82rem] text-ink-muted">
                  <span className="font-semibold text-pijar">{post.tag}</span>
                  <time dateTime={post.date}>{formatDateID(post.date)}</time>
                </div>
                <h3 className="text-[1.16rem] font-bold">{post.title}</h3>
                <p className="line-clamp-3 text-[0.92rem] leading-relaxed text-ink-secondary">
                  {post.excerpt}
                </p>
                <button
                  type="button"
                  onClick={() => onReadPost(post)}
                  className="mt-auto inline-flex min-h-11 self-start items-center text-[0.9rem] font-bold text-pijar hover:text-pijar-hover active:scale-[0.97]"
                >
                  Baca catatan
                </button>
              </article>
            ))}
        </div>
      </div>
    </section>
  );
}
