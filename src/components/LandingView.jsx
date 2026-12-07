import React from 'react';
import { Camera, ImagePlus, Sparkles, Film, Wand2, Check, Download, Smartphone } from 'lucide-react';
import { LAYOUTS } from '../data/presets';
import { MONETIZATION_CONFIG } from '../data/monetization';

function PreviewStripCard({ bg, border, title, dateText, emojis, className }) {
  return (
    <div
      className={`w-32 rounded-2xl p-2.5 shadow-studio sm:w-36 ${className}`}
      style={{ background: bg, border: `1.5px solid ${border}` }}
    >
      <div className="mb-1.5 text-center font-mono text-[7px] uppercase tracking-[0.2em] opacity-75">
        ✦ HYNMSNAP ✦
      </div>
      <div className="space-y-1.5">
        {emojis.map((em, i) => (
          <div
            key={i}
            className="flex aspect-[4/3] items-center justify-center rounded-md bg-white/85 text-2xl shadow-inner"
          >
            {em}
          </div>
        ))}
      </div>
      <div className="mt-2 text-center">
        <p className="font-serif text-[11px] font-bold italic leading-tight">{title}</p>
        <p className="font-mono text-[7px] opacity-75">{dateText}</p>
      </div>
    </div>
  );
}

export default function LandingView({
  selectedLayout,
  onSelectLayout,
  onStartMode,
  onQuickDemo,
  showInstallApp,
  onOpenInstall,
}) {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:pt-10">
      {/* Hero Grid */}
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Miễn phí 100% · Chụp ngay hoặc tải App Android / iOS</span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold leading-[1.15] tracking-tight text-ink sm:text-5xl">
            Photobooth chuẩn tiệm Hàn,{' '}
            <span className="font-serif italic font-bold text-roseaccent">ngay trên điện thoại.</span>
          </h1>

          <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Chụp 4-cut trực tiếp hoặc ghép ảnh sẵn từ thư viện. Xuất ảnh sắc nét kèm{' '}
            <strong className="font-semibold text-ink">Video Recap Timelapse</strong> như đi chụp Photoism ngoài tiệm —
            full bộ Frame <strong className="font-semibold text-ink">Noel, Tết 2027, Hàn Quốc &amp; Y2K</strong>.
          </p>

          {/* Layout Picker */}
          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Bước 1 · Chọn bố cục ảnh ({LAYOUTS.length} kiểu)
              </span>
              <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-ink">
                {selectedLayout.name} · {selectedLayout.shots} tấm
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {LAYOUTS.map((layout) => {
                const isSelected = layout.id === selectedLayout.id;
                const cellColor = isSelected ? 'bg-cream' : 'bg-ink/70';
                return (
                  <button
                    key={layout.id}
                    type="button"
                    onClick={() => onSelectLayout(layout)}
                    className={`relative rounded-2xl border p-2.5 text-left transition-all ${
                      isSelected
                        ? 'border-ink bg-ink text-cream shadow-card'
                        : 'border-stone-200 bg-white text-ink hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      {/* Accurate mini visual layout icon */}
                      {layout.customType === 'hero-top-2-bottom' ? (
                        <div className={`flex flex-col gap-0.5 rounded p-1 ${isSelected ? 'bg-white/15' : 'bg-sand'}`}>
                          <span className={`block h-2.5 w-6 rounded-[2px] ${cellColor}`} />
                          <div className="grid grid-cols-2 gap-0.5">
                            <span className={`block h-2 w-full rounded-[2px] ${cellColor}`} />
                            <span className={`block h-2 w-full rounded-[2px] ${cellColor}`} />
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`grid gap-0.5 rounded p-1 ${
                            isSelected ? 'bg-white/15' : 'bg-sand'
                          }`}
                          style={{
                            gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
                          }}
                        >
                          {Array.from({ length: layout.shots }).map((_, idx) => {
                            let sizeClass = 'h-2.5 w-2.5';
                            if (layout.shots === 1) sizeClass = 'h-5 w-4';
                            else if (layout.cols === 1 && layout.shots === 4) sizeClass = 'h-1.5 w-3.5';
                            else if (layout.cols === 1 && layout.shots === 3) sizeClass = 'h-1.5 w-4';
                            else if (layout.cols === 1 && layout.shots === 2) sizeClass = 'h-2.5 w-4';
                            else if (layout.cols === 2 && layout.shots === 2) sizeClass = 'h-4 w-2.5';
                            else if (layout.cols === 2 && layout.shots === 6) sizeClass = 'h-1.5 w-2.5';
                            return <span key={idx} className={`block rounded-[2px] ${sizeClass} ${cellColor}`} />;
                          })}
                        </div>
                      )}

                      {isSelected ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-cream" />
                      ) : (
                        layout.badge && (
                          <span className="rounded-full bg-sand px-1.5 py-0.5 text-[9px] font-bold text-muted">
                            {layout.badge}
                          </span>
                        )
                      )}
                    </div>
                    <p className="mt-2 truncate text-xs font-bold">{layout.name}</p>
                    <p className={`truncate text-[10px] ${isSelected ? 'text-stone-300' : 'text-muted'}`}>
                      {layout.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main CTAs */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => onStartMode('camera')}
              className="flex flex-1 items-center justify-center gap-2.5 rounded-2xl bg-ink px-6 py-4 text-sm font-bold text-cream shadow-studio transition hover:bg-stone-800 active:scale-[0.98]"
            >
              <Camera className="h-5 w-5" />
              <span>Chụp bằng Camera</span>
            </button>

            <button
              type="button"
              onClick={() => onStartMode('upload')}
              className="flex flex-1 items-center justify-center gap-2.5 rounded-2xl border-2 border-ink bg-white px-6 py-4 text-sm font-bold text-ink shadow-card transition hover:bg-sand/50 active:scale-[0.98]"
            >
              <ImagePlus className="h-5 w-5" />
              <span>Ghép ảnh có sẵn</span>
            </button>
          </div>

          <div className="mt-3 flex items-center justify-center sm:justify-start">
            <button
              type="button"
              onClick={onQuickDemo}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted underline decoration-stone-300 underline-offset-4 transition hover:text-ink"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Muốn xem thử Frame trước? Bấm dùng {selectedLayout.shots} ảnh mẫu ngay</span>
            </button>
          </div>

          {/* Official App Download Banner */}
          {showInstallApp && onOpenInstall && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-card">
              <div className="flex items-center gap-3">
                <img
                  src="./icon-192.png"
                  alt="App hynmsnap"
                  className="h-11 w-11 rounded-xl shadow-sm ring-1 ring-black/10"
                />
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-ink sm:text-sm">
                    <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Tải App hynmsnap về máy</span>
                  </p>
                  <p className="text-[11px] text-muted">
                    Có sẵn file Android (.APK) &amp; iOS · Lưu ảnh &amp; Video thẳng Thư viện
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenInstall}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Tải App ngay</span>
              </button>
            </div>
          )}
        </div>

        {/* Visual Showcase */}
        <div className="relative flex items-center justify-center py-4 lg:col-span-5">
          <div className="absolute inset-0 -z-10 mx-auto my-auto h-64 w-64 rounded-full bg-blush/80 blur-3xl" />
          <div className="flex items-center justify-center gap-4">
            <PreviewStripCard
              bg="linear-gradient(160deg, #991B1B 0%, #6B141A 100%)"
              border="rgba(247,231,206,0.5)"
              title="Merry Christmas"
              dateText="2026.12.24 · hynmsnap"
              emojis={['🎄', '✌️', '❄️']}
              className="animate-float-slow text-amber-50"
            />
            <PreviewStripCard
              bg="#FBF8F3"
              border="#E7E0D6"
              title="today is a good day"
              dateText="2026.12.06 · hynmsnap"
              emojis={['🧸', '🫶', '🍓']}
              className="animate-float-slow-alt mt-8 text-ink"
            />
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mt-12 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-card">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-xmas">
            <Sparkles className="h-4 w-4" />
          </div>
          <h3 className="mt-3 text-sm font-bold text-ink">32 Frame Mode Giới Trẻ</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            TikTok FYP, Spotify, Apple Music, Digicam REC, Vé Máy Bay Seoul, Mèo Con, Cyber Angel, Noel &amp; Tết 2027.
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-card">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Film className="h-4 w-4" />
          </div>
          <h3 className="mt-3 text-sm font-bold text-ink">Xuất Video Recap động</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Tự động ghi lại khoảnh khắc tạo dáng khi chụp camera để xuất video 4 ô chuyển động cực cuốn cho TikTok &amp; Story.
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-card">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Camera className="h-4 w-4" />
          </div>
          <h3 className="mt-3 text-sm font-bold text-ink">Riêng tư tuyệt đối</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Ảnh xử lý 100% ngay trên máy bạn, không gửi lên máy chủ nào. Nhanh, mượt, không lo lộ ảnh cá nhân.
          </p>
        </div>
      </section>

      {/* Creator Social Footer */}
      <footer className="mt-10 border-t border-stone-200/80 pt-6 text-center">
        <p className="text-xs font-semibold text-ink">
          Theo dõi &amp; đặt làm Frame riêng tại <span className="font-serif italic">hynmsnap</span>
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {MONETIZATION_CONFIG.customFrame.channels.map((ch) => (
            <a
              key={ch.id}
              href={ch.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:border-ink hover:bg-sand/50"
            >
              {ch.shortLabel}
            </a>
          ))}
        </div>
      </footer>
    </main>
  );
}
