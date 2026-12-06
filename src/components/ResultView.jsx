import React, { useMemo, useState } from 'react';
import {
  Download,
  Film,
  Image as ImageIcon,
  Share2,
  ArrowLeft,
  Coffee,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  X,
  RotateCcw,
} from 'lucide-react';
import { MONETIZATION_CONFIG, getVietQrImageUrl } from '../data/monetization';
import { BRAND_NAME } from '../data/presets';
import { dataUrlToBlob, getBrowserEnvironment, getOpenInChromeUrl } from '../utils/inAppBrowser';

export default function ResultView({
  finalImageUrl,
  videoState,
  onGenerateVideo,
  onBackToEdit,
  onStartFresh,
}) {
  const browserEnv = useMemo(() => getBrowserEnvironment(), []);
  const [viewMode, setViewMode] = useState('photo'); // 'photo' | 'video'
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [showInAppSaveModal, setShowInAppSaveModal] = useState(false);
  const [cleanFullscreen, setCleanFullscreen] = useState(false);
  const [donateAmount, setDonateAmount] = useState(MONETIZATION_CONFIG.donate.defaultAmount);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareNote, setShareNote] = useState('');

  function handleOpenVideoTab() {
    setViewMode('video');
    if (videoState.status === 'idle') {
      onGenerateVideo();
    }
  }

  async function handleDownloadPhoto() {
    if (!finalImageUrl) return;

    const blob = dataUrlToBlob(finalImageUrl);
    const filename = `${BRAND_NAME}-${Date.now()}.png`;

    // Inside Messenger / Facebook / TikTok / Zalo / WebView, <a download> is blocked by Android/iOS WebView.
    // 1) Try native OS Share Sheet first (user can tap "Save Image" / "Lưu vào ảnh")
    // 2) Immediately open the Save Lightbox so the user ALWAYS gets a working way to save!
    if (browserEnv.isInApp) {
      try {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: `Ảnh Photobooth ${BRAND_NAME}`,
            files: [file],
          });
          return;
        }
      } catch {
        // User dismissed or WebView blocked share; open lightbox
      }
      setShowInAppSaveModal(true);
      return;
    }

    // Standard Chrome / Safari browser: Blob URL download + visible status note
    try {
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
      setShareNote('Đang tải ảnh PNG về máy... Nếu không thấy tải xuống, bấm "Cách lưu khác" bên dưới nhé!');
      setTimeout(() => setShareNote(''), 5000);
    } catch {
      setShowInAppSaveModal(true);
    }
  }

  async function handleDownloadVideo() {
    if (videoState.status === 'idle') {
      setViewMode('video');
      onGenerateVideo();
      return;
    }
    if (!videoState.url) return;

    const ext = videoState.ext || 'mp4';
    const filename = `${BRAND_NAME}-recap-${Date.now()}.${ext}`;

    if (browserEnv.isInApp) {
      try {
        const res = await fetch(videoState.url);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: blob.type || 'video/mp4' });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: `Video Recap ${BRAND_NAME}`,
            files: [file],
          });
          return;
        }
      } catch {
        // Fall through
      }
      setShareNote(
        `${browserEnv.appName} chặn tải video trực tiếp — hãy bấm "Mở Chrome" (hoặc mở bằng Safari) ở thanh vàng trên cùng nhé!`
      );
      setTimeout(() => setShareNote(''), 6000);
      return;
    }

    const link = document.createElement('a');
    link.href = videoState.url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function handleWebShare() {
    if (!finalImageUrl) return;
    try {
      const blob = dataUrlToBlob(finalImageUrl);
      const file = new File([blob], `${BRAND_NAME}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `Ảnh Photobooth từ ${BRAND_NAME}`,
          text: `Chụp ảnh Photobooth chuẩn tiệm Hàn miễn phí tại ${BRAND_NAME} ✨`,
          files: [file],
        });
      } else {
        setShowInAppSaveModal(true);
      }
    } catch {
      // User cancelled share sheet
    }
  }

  function handleCopyAccount() {
    navigator.clipboard?.writeText(MONETIZATION_CONFIG.donate.accountNo).catch(() => {});
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  }

  function handleCopyPageUrl() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-6">
      <div className="grid items-start gap-7 lg:grid-cols-12">
        {/* Left: Exported Photo / Video Preview */}
        <div className="flex flex-col items-center lg:col-span-6">
          {/* Toggle Photo / Video Recap */}
          <div className="mb-4 inline-flex rounded-2xl bg-sand p-1">
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                viewMode === 'photo' ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Ảnh PNG nét</span>
            </button>
            <button
              type="button"
              onClick={handleOpenVideoTab}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                viewMode === 'video' ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              <span>Video Recap</span>
              {videoState.status === 'loading' && <Loader2 className="h-3 w-3 animate-spin" />}
            </button>
          </div>

          {viewMode === 'photo' ? (
            <div className="w-full max-w-[320px] overflow-hidden rounded-2xl shadow-studio ring-1 ring-black/5">
              {finalImageUrl && (
                <img src={finalImageUrl} alt="Ảnh Photobooth hoàn chỉnh" className="h-auto w-full select-auto" />
              )}
            </div>
          ) : (
            <div className="w-full max-w-[320px] overflow-hidden rounded-2xl bg-stone-900 shadow-studio ring-1 ring-black/5">
              {videoState.status === 'ready' && videoState.url ? (
                <video
                  src={videoState.url}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-auto w-full"
                />
              ) : videoState.status === 'error' ? (
                <div className="flex aspect-[9/14] flex-col items-center justify-center p-6 text-center text-stone-200">
                  <Film className="h-8 w-8 text-amber-300" />
                  <p className="mt-3 text-xs font-semibold">{videoState.error}</p>
                  <button
                    type="button"
                    onClick={onGenerateVideo}
                    className="mt-3 rounded-xl bg-white px-4 py-2 text-xs font-bold text-ink"
                  >
                    Thử tạo lại Video
                  </button>
                </div>
              ) : (
                <div className="flex aspect-[9/14] flex-col items-center justify-center p-6 text-center text-stone-200">
                  <Loader2 className="h-8 w-8 animate-spin text-blush" />
                  <p className="mt-3 text-sm font-bold">
                    Đang dựng Video Recap ({videoState.progress || 0}%)
                  </p>
                  <div className="mt-3 h-1.5 w-40 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-blush transition-all duration-150"
                      style={{ width: `${videoState.progress || 5}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-stone-400">
                    Xử lý trực tiếp trên máy bạn, chỉ mất ~4 giây thôi!
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="mt-3 max-w-xs text-center text-[11px] leading-relaxed text-muted">
            Mẹo cho Messenger / TikTok / iPhone: Nếu nút tải bị ứng dụng chặn, bấm{' '}
            <button
              type="button"
              onClick={() => setShowInAppSaveModal(true)}
              className="font-bold text-ink underline underline-offset-2"
            >
              Cách lưu khác / Xem toàn màn hình
            </button>{' '}
            hoặc mở link trên Chrome/Safari.
          </p>
        </div>

        {/* Right: Download Actions + Phase 1 Monetization */}
        <div className="space-y-4 lg:col-span-6">
          {/* Download Action Card */}
          <div className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-card">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              ✓ Hoàn thành ảnh từ {BRAND_NAME}
            </span>
            <h2 className="mt-2.5 text-lg font-extrabold text-ink">Lưu ảnh &amp; khoe lên Story thôi!</h2>

            {browserEnv.isInApp && (
              <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <p className="font-bold">⚠️ Đang mở bằng {browserEnv.appName}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-amber-900">
                  Trình duyệt Messenger/App chặn nút tải file. Bấm nút <strong>Lưu ảnh</strong> bên dưới để mở ảnh
                  sạch (nhấn giữ / chụp màn hình) hoặc bấm <strong>Mở Chrome</strong> để tải file PNG 1 chạm!
                </p>
                {browserEnv.isAndroid && (
                  <a
                    href={getOpenInChromeUrl()}
                    className="mt-2 inline-flex items-center gap-1 rounded-xl bg-amber-950 px-3 py-1.5 text-[11px] font-bold text-amber-50"
                  >
                    <span>Mở ngay bằng Chrome</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadPhoto}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3.5 text-sm font-bold text-cream shadow-sm transition hover:bg-stone-800 active:scale-[0.99]"
              >
                <Download className="h-4 w-4" />
                <span>{browserEnv.isInApp ? 'Lưu Ảnh PNG (Chế độ Messenger)' : 'Tải Ảnh PNG chất lượng cao'}</span>
              </button>

              <button
                type="button"
                disabled={videoState.status === 'loading'}
                onClick={handleDownloadVideo}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-white px-5 py-3 text-sm font-bold text-ink transition hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {videoState.status === 'loading' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang dựng Video Recap ({videoState.progress || 0}%)...</span>
                  </>
                ) : videoState.status === 'ready' ? (
                  <>
                    <Film className="h-4 w-4" />
                    <span>Tải Video Recap động (.{videoState.ext || 'mp4'})</span>
                  </>
                ) : (
                  <>
                    <Film className="h-4 w-4" />
                    <span>Tạo Video Recap từng khung (kiểu tiệm Hàn)</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleWebShare}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-cream/70 py-2.5 text-xs font-bold text-ink hover:bg-sand"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Chia sẻ</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToEdit}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-cream/70 py-2.5 text-xs font-bold text-ink hover:bg-sand"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Đổi Frame</span>
                </button>
                <button
                  type="button"
                  onClick={onStartFresh}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-cream/70 py-2.5 text-xs font-bold text-ink hover:bg-sand"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Chụp mới</span>
                </button>
              </div>
            </div>

            {shareNote && <p className="mt-2.5 text-center text-xs font-semibold text-emerald-700">{shareNote}</p>}
          </div>

          {/* Monetization 1: Donate QR Card */}
          {MONETIZATION_CONFIG.donate.enabled && (
            <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                    <Coffee className="h-4 w-4 text-amber-700" />
                    <span>{MONETIZATION_CONFIG.donate.title}</span>
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {MONETIZATION_CONFIG.donate.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDonateModal(true)}
                className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-900 px-4 py-2.5 text-xs font-bold text-amber-50 transition hover:bg-amber-950"
              >
                <span>Hiện mã VietQR ủng hộ (từ 10k)</span>
              </button>
            </div>
          )}

          {/* Monetization 2: Custom Frame Commission Card */}
          {MONETIZATION_CONFIG.customFrame.enabled && (
            <div className="rounded-3xl border border-rose-200/80 bg-gradient-to-br from-blush/60 to-white p-5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-roseaccent px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <Sparkles className="h-3 w-3" />
                  {MONETIZATION_CONFIG.customFrame.priceText}
                </span>
              </div>
              <h3 className="mt-2 text-sm font-extrabold text-ink">{MONETIZATION_CONFIG.customFrame.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {MONETIZATION_CONFIG.customFrame.description}
              </p>
              <div className="mt-3.5 grid grid-cols-2 gap-2">
                {MONETIZATION_CONFIG.customFrame.channels.map((ch) => (
                  <a
                    key={ch.id}
                    href={ch.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                      ch.primary
                        ? 'col-span-2 bg-ink text-cream shadow-sm hover:bg-stone-800'
                        : 'border border-stone-200 bg-white text-ink hover:bg-sand/50'
                    }`}
                  >
                    <span className="truncate">{ch.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Monetization 3: Subtle Affiliate Accessories */}
          {MONETIZATION_CONFIG.affiliates.length > 0 && (
            <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-card">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                  Đồ chụp ảnh siêu xinh gợi ý
                </h3>
                <span className="text-[10px] text-muted">Link Shopee / TikTok</span>
              </div>
              <div className="space-y-2">
                {MONETIZATION_CONFIG.affiliates.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 rounded-2xl border border-stone-100 bg-cream/60 p-3 transition hover:border-stone-300 hover:bg-sand/40"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
                        {item.emoji}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-ink">{item.name}</p>
                        <p className="text-[11px] text-muted">{item.note}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-xs font-extrabold text-roseaccent">{item.price}</span>
                      <span className="text-[10px] font-semibold text-muted">Xem →</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* VietQR Donate Modal */}
      {showDonateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowDonateModal(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowDonateModal(false)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-sand text-ink hover:bg-stone-200"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-base font-extrabold text-ink">{MONETIZATION_CONFIG.donate.title}</h3>
            <p className="mt-1 text-xs text-muted">Chọn mức ủng hộ tuỳ tâm, cảm ơn bạn nhiều lắm 🤍</p>

            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {[
                { val: 0, label: 'QR gốc' },
                { val: 10000, label: '10k' },
                { val: 20000, label: '20k' },
                { val: 50000, label: '50k' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setDonateAmount(opt.val)}
                  className={`rounded-xl border py-2 text-xs font-bold transition ${
                    donateAmount === opt.val
                      ? 'border-ink bg-ink text-cream'
                      : 'border-stone-200 bg-cream text-ink hover:bg-sand'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-stone-200 bg-cream p-3 text-center">
              <img
                src={
                  donateAmount === 0
                    ? MONETIZATION_CONFIG.donate.fallbackQrImage
                    : getVietQrImageUrl(donateAmount)
                }
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = MONETIZATION_CONFIG.donate.fallbackQrImage;
                }}
                alt="Mã VietQR Vietcombank ủng hộ hynmsnap"
                className="mx-auto h-60 w-60 rounded-xl object-contain bg-white"
              />
              <div className="mt-2.5 flex items-center justify-center gap-2 text-xs">
                <span className="font-mono font-bold text-ink">
                  {MONETIZATION_CONFIG.donate.bankName} · {MONETIZATION_CONFIG.donate.accountNo}
                </span>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-ink shadow-sm ring-1 ring-stone-200"
                >
                  {copiedAccount ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedAccount ? 'Đã copy' : 'Copy'}</span>
                </button>
              </div>
              <p className="mt-1 text-[11px] font-semibold text-ink">
                {MONETIZATION_CONFIG.donate.accountName}
              </p>
              <p className="text-[10px] text-muted">{MONETIZATION_CONFIG.donate.branch}</p>
            </div>
          </div>
        </div>
      )}

      {/* Messenger / In-App Browser Long-Press Save Lightbox */}
      {showInAppSaveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowInAppSaveModal(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowInAppSaveModal(false)}
              className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-sand text-ink hover:bg-stone-200"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="pr-8 text-sm font-extrabold text-ink">
              Lưu ảnh trên {browserEnv.appName || 'trình duyệt ứng dụng'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {browserEnv.appName || 'Ứng dụng này'} chặn nút tải tự động. Bạn chỉ cần{' '}
              <strong className="text-ink">nhấn giữ trực tiếp vào ảnh bên dưới (2 giây)</strong> → chọn{' '}
              <strong className="text-ink">Lưu ảnh / Tải hình ảnh xuống</strong> nhé!
            </p>

            <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200 bg-cream p-2">
              {finalImageUrl && (
                <img
                  src={finalImageUrl}
                  alt="Nhấn giữ để lưu ảnh Photobooth"
                  className="mx-auto max-h-[50vh] w-auto rounded-xl object-contain shadow-sm"
                />
              )}
            </div>

            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setCleanFullscreen(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-roseaccent py-3 text-xs font-bold text-white shadow-sm"
              >
                <span>Mở ảnh sạch toàn màn hình (chụp màn hình)</span>
              </button>
              {browserEnv.isAndroid ? (
                <a
                  href={getOpenInChromeUrl()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-ink py-3 text-xs font-bold text-cream"
                >
                  <span>Mở web bằng Chrome (tải file 1 chạm)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyPageUrl}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-ink py-3 text-xs font-bold text-cream"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedLink ? 'Đã copy link — dán vào Safari nhé!' : 'Copy link để mở trên Safari'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowInAppSaveModal(false)}
                className="w-full rounded-2xl border border-stone-200 py-2.5 text-xs font-bold text-ink hover:bg-sand/50"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Fullscreen View (zero UI clutter for instant screenshot or long-press) */}
      {cleanFullscreen && finalImageUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black p-2"
          onClick={() => setCleanFullscreen(false)}
        >
          <img
            src={finalImageUrl}
            alt="Ảnh Photobooth toàn màn hình"
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}
    </main>
  );
}
