import React, { useEffect, useRef, useState } from 'react';
import {
  Palette,
  Sliders,
  Type,
  Smile,
  ArrowLeft,
  Download,
  Trash2,
  Loader2,
  Sparkles,
  Crown,
  Lock,
} from 'lucide-react';
import { LAYOUTS, FRAMES, FRAME_CATEGORIES, FILTERS, BEAUTY_PRESETS, STICKERS } from '../data/presets';
import { computeLayoutMetrics, renderPhotoboothStrip } from '../utils/canvasRenderer';
import { isVipFrame } from '../utils/vipAccess';

const TABS = [
  { id: 'frame', label: 'Frame', icon: Palette },
  { id: 'filter', label: 'Làm đẹp', icon: Sliders },
  { id: 'text', label: 'Chữ & Ngày', icon: Type },
  { id: 'sticker', label: 'Sticker', icon: Smile },
];

export default function StudioEditor({
  layout,
  onSwitchLayout,
  photos,
  selectedFrame,
  onSelectFrame,
  selectedFilter,
  onSelectFilter,
  beauty,
  onChangeBeauty,
  caption,
  onChangeCaption,
  showDate,
  onToggleDate,
  hideWatermark,
  onToggleHideWatermark,
  vipStatus,
  onOpenVip,
  captionFont,
  onChangeCaptionFont,
  stickers,
  setStickers,
  onBackToCapture,
  onExport,
  isExporting,
}) {
  const [activeTab, setActiveTab] = useState('frame');
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  const [previewSrc, setPreviewSrc] = useState('');
  const [selectedStickerId, setSelectedStickerId] = useState(null);
  const stageRef = useRef(null);
  const dragStateRef = useRef(null);

  const metrics = computeLayoutMetrics(layout);
  const aspectRatio = `${metrics.canvasWidth} / ${metrics.canvasHeight}`;
  const isWideLayout = metrics.canvasWidth / metrics.canvasHeight > 0.72;
  const sameShotLayouts = LAYOUTS.filter((l) => l.shots === layout.shots);
  const isCurrentFrameLocked = isVipFrame(selectedFrame.id) && !vipStatus?.isVip;

  const filteredFrames =
    activeCategory === 'Tất cả' ? FRAMES : FRAMES.filter((f) => f.category === activeCategory);

  // Fast 1x JPEG preview (~15ms) so mobile UI & scrolling never freeze
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      renderPhotoboothStrip(photos, {
        layout,
        frame: selectedFrame,
        filter: selectedFilter,
        beauty,
        caption,
        showDate,
        captionFont,
        hideWatermark,
        stickers: [],
        previewMode: true,
      })
        .then((url) => {
          if (active) setPreviewSrc(url);
        })
        .catch(() => {});
    }, 25);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [photos, layout, selectedFrame, selectedFilter, beauty, caption, showDate, captionFont, hideWatermark]);

  function handleAddSticker(label) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const offset = ((stickers.length % 5) - 2) * 0.06;
    const newSticker = {
      id,
      label,
      x: Math.min(0.85, Math.max(0.15, 0.5 + offset)),
      y: Math.min(0.85, Math.max(0.15, 0.25 + (stickers.length % 4) * 0.16)),
      scale: 1,
      rotation: 0,
    };
    setStickers((prev) => [...prev, newSticker]);
    setSelectedStickerId(id);
  }

  function handlePointerDownSticker(e, sticker) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setSelectedStickerId(sticker.id);
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragStateRef.current = {
      id: sticker.id,
      rect,
    };
  }

  function handlePointerMoveSticker(e) {
    if (!dragStateRef.current) return;
    const { id, rect } = dragStateRef.current;
    const nx = Math.min(0.95, Math.max(0.05, (e.clientX - rect.left) / rect.width));
    const ny = Math.min(0.95, Math.max(0.05, (e.clientY - rect.top) / rect.height));
    setStickers((prev) => prev.map((s) => (s.id === id ? { ...s, x: nx, y: ny } : s)));
  }

  function handlePointerUpSticker() {
    dragStateRef.current = null;
  }

  const activeSticker = stickers.find((s) => s.id === selectedStickerId) || null;

  function updateActiveSticker(patch) {
    if (!selectedStickerId) return;
    setStickers((prev) => prev.map((s) => (s.id === selectedStickerId ? { ...s, ...patch } : s)));
  }

  function removeActiveSticker() {
    if (!selectedStickerId) return;
    setStickers((prev) => prev.filter((s) => s.id !== selectedStickerId));
    setSelectedStickerId(null);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-28 pt-5">
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Interactive Strip Preview Stage (NOTE: NO touch-none here so mobile vertical scroll works smoothly!) */}
        <div className="flex flex-col items-center lg:col-span-5">
          <div
            ref={stageRef}
            onClick={() => setSelectedStickerId(null)}
            className={`relative w-full select-none overflow-hidden rounded-2xl shadow-studio ring-1 ring-black/5 ${
              isWideLayout ? 'max-w-[330px] sm:max-w-[380px]' : 'max-w-[270px] sm:max-w-[320px]'
            }`}
            style={{ aspectRatio }}
          >
            {previewSrc ? (
              <img
                src={previewSrc}
                alt="Bản xem trước Photobooth"
                className="h-full w-full object-contain"
                draggable={false}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-sand text-xs text-muted">
                Đang tạo khung ảnh...
              </div>
            )}

            {/* Draggable Sticker Overlays (touch-none ONLY on individual stickers) */}
            {stickers.map((st) => {
              const isSelected = st.id === selectedStickerId;
              return (
                <div
                  key={st.id}
                  onPointerDown={(e) => handlePointerDownSticker(e, st)}
                  onPointerMove={handlePointerMoveSticker}
                  onPointerUp={handlePointerUpSticker}
                  onPointerCancel={handlePointerUpSticker}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedStickerId(st.id);
                  }}
                  style={{
                    left: `${st.x * 100}%`,
                    top: `${st.y * 100}%`,
                    transform: `translate(-50%, -50%) rotate(${st.rotation}deg) scale(${st.scale})`,
                  }}
                  className={`absolute cursor-grab touch-none rounded-lg p-1 leading-none active:cursor-grabbing ${
                    isSelected ? 'bg-white/25 ring-2 ring-roseaccent ring-offset-1' : ''
                  }`}
                >
                  <span className="block text-[26px] sm:text-[30px]">{st.label}</span>
                </div>
              );
            })}
          </div>

          <p className="mt-2.5 text-center text-[11px] text-muted">
            {stickers.length > 0
              ? 'Chạm giữ vào sticker để kéo · Lướt vùng khác để cuộn trang'
              : 'Lướt xuống để chọn 32 Frame, bật Làm đẹp mịn da & dán sticker'}
          </p>
        </div>

        {/* Customization Controls Panel */}
        <div className="rounded-3xl border border-stone-200/90 bg-white p-4 shadow-card sm:p-5 lg:col-span-7">
          {/* Tab Navigation */}
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-sand/80 p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition sm:flex-row sm:gap-1.5 sm:text-xs ${
                    active ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Body */}
          <div className="mt-4 min-h-[260px]">
            {activeTab === 'frame' && (
              <div>
                {/* Đổi nhanh kiểu bố cục cùng số tấm (không cần chụp lại!) */}
                {sameShotLayouts.length > 1 && onSwitchLayout && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200/80 bg-cream/70 px-3 py-2">
                    <span className="text-[11px] font-bold text-muted">
                      Đổi bố cục ({layout.shots} ảnh):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {sameShotLayouts.map((item) => {
                        const active = item.id === layout.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSwitchLayout(item)}
                            className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                              active
                                ? 'bg-ink text-cream shadow-sm'
                                : 'bg-white text-ink ring-1 ring-stone-200 hover:bg-sand/60'
                            }`}
                          >
                            {item.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                    Kho Frame Gen Z ({filteredFrames.length}/{FRAMES.length} mẫu)
                  </h3>
                  <span className="text-[11px] font-semibold text-roseaccent">🔥 Spotify · Digicam · Y2K</span>
                </div>

                {/* Category Filter Pills */}
                <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
                  {FRAME_CATEGORIES.map((cat) => {
                    const isCatActive = cat === activeCategory;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                          isCatActive
                            ? 'bg-ink text-cream'
                            : 'bg-sand/80 text-muted hover:bg-stone-200 hover:text-ink'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {filteredFrames.map((frame) => {
                    const active = frame.id === selectedFrame.id;
                    const frameIsVip = isVipFrame(frame.id);
                    const locked = frameIsVip && !vipStatus?.isVip;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => {
                          onSelectFrame(frame);
                          onChangeCaption(frame.defaultCaption);
                        }}
                        className={`group relative flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
                          active
                            ? 'border-ink bg-sand/60 ring-1 ring-ink'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <span
                          className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 text-base shadow-sm"
                          style={{ background: frame.previewBg }}
                        >
                          {frame.icon}
                        </span>
                        <div className="min-w-0 pr-5">
                          <p className="truncate text-xs font-bold text-ink">{frame.name}</p>
                          <p className="truncate text-[10px] text-muted">{frame.category}</p>
                        </div>
                        {frameIsVip ? (
                          <span
                            className={`absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[8px] font-extrabold ${
                              locked
                                ? 'bg-amber-500 text-white'
                                : 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                            }`}
                          >
                            {locked ? <Lock className="h-2.5 w-2.5" /> : <Crown className="h-2.5 w-2.5" />}
                            <span>VIP</span>
                          </span>
                        ) : (
                          frame.badge && (
                            <span className="absolute right-1.5 top-1.5 rounded-full bg-roseaccent px-1.5 py-0.5 text-[8px] font-extrabold text-white">
                              {frame.badge}
                            </span>
                          )
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'filter' && (
              <div className="space-y-5">
                {/* Beauty Retouch Section */}
                <div className="rounded-2xl border border-rose-200/70 bg-gradient-to-br from-blush/40 to-cream/70 p-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                      ✨ Làm đẹp chuẩn tiệm Hàn
                    </h3>
                    <span className="text-[11px] font-semibold text-roseaccent">Áp dụng cả Ảnh &amp; Video</span>
                  </div>

                  {/* 1-Tap Beauty Presets */}
                  <div className="mb-3.5 grid grid-cols-4 gap-1.5">
                    {BEAUTY_PRESETS.map((preset) => {
                      const isMatch =
                        beauty.smooth === preset.values.smooth &&
                        beauty.whiten === preset.values.whiten &&
                        beauty.rosy === preset.values.rosy;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onChangeBeauty({ ...preset.values })}
                          className={`rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                            isMatch
                              ? 'border-ink bg-ink text-cream shadow-sm'
                              : 'border-stone-200 bg-white text-ink hover:bg-sand/50'
                          }`}
                        >
                          {preset.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* 3 Precision Beauty Sliders */}
                  <div className="space-y-2.5">
                    <label className="block text-xs">
                      <div className="mb-1 flex items-center justify-between font-semibold text-ink">
                        <span>🫧 Mịn da &amp; Căng bóng</span>
                        <span className="font-mono text-[11px] text-muted">{beauty.smooth}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={beauty.smooth}
                        onChange={(e) =>
                          onChangeBeauty((prev) => ({ ...prev, smooth: parseInt(e.target.value, 10) }))
                        }
                        className="w-full accent-roseaccent"
                      />
                    </label>

                    <label className="block text-xs">
                      <div className="mb-1 flex items-center justify-between font-semibold text-ink">
                        <span>🤍 Trắng sáng da</span>
                        <span className="font-mono text-[11px] text-muted">{beauty.whiten}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={beauty.whiten}
                        onChange={(e) =>
                          onChangeBeauty((prev) => ({ ...prev, whiten: parseInt(e.target.value, 10) }))
                        }
                        className="w-full accent-roseaccent"
                      />
                    </label>

                    <label className="block text-xs">
                      <div className="mb-1 flex items-center justify-between font-semibold text-ink">
                        <span>🎀 Hồng hào &amp; Má hồng</span>
                        <span className="font-mono text-[11px] text-muted">{beauty.rosy}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={beauty.rosy}
                        onChange={(e) =>
                          onChangeBeauty((prev) => ({ ...prev, rosy: parseInt(e.target.value, 10) }))
                        }
                        className="w-full accent-roseaccent"
                      />
                    </label>
                  </div>
                </div>

                {/* Color Filters Grid */}
                <div>
                  <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted">
                    Bộ lọc màu ({FILTERS.length} màu trend)
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {FILTERS.map((f) => {
                      const active = f.id === selectedFilter.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onSelectFilter(f)}
                          className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
                            active
                              ? 'border-ink bg-ink text-cream'
                              : 'border-stone-200 bg-white text-ink hover:bg-sand/40'
                          }`}
                        >
                          <span
                            className="h-7 w-7 shrink-0 rounded-full border border-black/10"
                            style={{ background: f.swatch }}
                          />
                          <span className="truncate text-xs font-bold">{f.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'text' && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                    Dòng chữ dưới chân ảnh
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={caption}
                    onChange={(e) => onChangeCaption(e.target.value)}
                    placeholder="VD: Noel cùng người thương ❄️"
                    className="w-full rounded-2xl border border-stone-200 bg-cream/60 px-4 py-3 text-sm font-medium text-ink focus:border-ink focus:bg-white focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['Merry Christmas 2026', 'Noel cùng bestie ❄️', 'Chúc Mừng Năm Mới 2027', 'you & me ♥'].map(
                      (preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onChangeCaption(preset)}
                          className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-medium text-ink transition hover:bg-stone-200"
                        >
                          {preset}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted">Kiểu chữ</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'serif', label: 'Thơ mộng', sample: 'font-serif italic' },
                      { id: 'sans', label: 'Hiện đại', sample: 'font-sans' },
                      { id: 'mono', label: 'Máy phim', sample: 'font-mono' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeCaptionFont(opt.id)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                          captionFont === opt.id
                            ? 'border-ink bg-ink text-cream'
                            : 'border-stone-200 bg-white text-ink hover:bg-sand/40'
                        }`}
                      >
                        <span className={opt.sample}>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-stone-200 bg-cream/50 px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-ink">Hiển thị ngày chụp</p>
                    <p className="text-[11px] text-muted">In ngày tháng kiểu máy ảnh Hàn Quốc</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showDate}
                    onChange={(e) => onToggleDate(e.target.checked)}
                    className="h-4 w-4 accent-ink"
                  />
                </label>
              </div>
            )}

            {activeTab === 'sticker' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                    Chạm để dán Sticker cute
                  </h3>
                  {stickers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStickers([]);
                        setSelectedStickerId(null);
                      }}
                      className="text-[11px] font-semibold text-roseaccent hover:underline"
                    >
                      Xóa hết ({stickers.length})
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-6 gap-2">
                  {STICKERS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleAddSticker(st.label)}
                      className="flex aspect-square items-center justify-center rounded-2xl border border-stone-200 bg-cream/60 text-2xl transition hover:scale-105 hover:bg-blush/50 active:scale-95"
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {activeSticker && (
                  <div className="rounded-2xl border border-stone-200 bg-sand/50 p-3.5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">
                        Chỉnh sticker {activeSticker.label}
                      </span>
                      <button
                        type="button"
                        onClick={removeActiveSticker}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Xóa</span>
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-[11px] font-semibold text-muted">
                        Kích thước ({Math.round(activeSticker.scale * 100)}%)
                        <input
                          type="range"
                          min="0.6"
                          max="1.8"
                          step="0.05"
                          value={activeSticker.scale}
                          onChange={(e) => updateActiveSticker({ scale: parseFloat(e.target.value) })}
                          className="mt-1 w-full accent-ink"
                        />
                      </label>
                      <label className="text-[11px] font-semibold text-muted">
                        Xoay ({activeSticker.rotation}°)
                        <input
                          type="range"
                          min="-45"
                          max="45"
                          step="3"
                          value={activeSticker.rotation}
                          onChange={(e) => updateActiveSticker({ rotation: parseInt(e.target.value, 10) })}
                          className="mt-1 w-full accent-ink"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Sticky Export Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-stone-200/90 bg-cream/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCapture}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs font-bold text-ink transition hover:bg-sand/50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Đổi ảnh</span>
          </button>

          {isCurrentFrameLocked ? (
            <button
              type="button"
              onClick={onOpenVip}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-roseaccent px-6 py-3.5 text-sm font-extrabold text-white shadow-studio transition hover:opacity-95 active:scale-[0.99] sm:flex-none"
            >
              <Crown className="h-4 w-4" />
              <span>Mở khóa Frame VIP (Free 24h / 10k)</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isExporting}
              onClick={onExport}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-ink px-6 py-3.5 text-sm font-bold text-cream shadow-studio transition hover:bg-stone-800 active:scale-[0.99] disabled:opacity-60 sm:flex-none"
            >
              {isExporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang xuất ảnh HD...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Xuất Ảnh &amp; Video Recap</span>
                  <Download className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
