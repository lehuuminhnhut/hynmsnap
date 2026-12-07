import React, { useEffect, useMemo, useState } from 'react';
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
import { dataUrlToBlob, getBrowserEnvironment, saveFileViaNativeBridge } from '../utils/inAppBrowser';
import { createTemporaryHttpsUrl } from '../utils/tempShare';

export default function ResultView({
  finalImageUrl,
  hasSourcePhotos = true,
  autoDownloadOnMount = false,
  onClearAutoDownload,
  onOpenChromeWithPhoto,
  openingChrome = false,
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
  const [preparingDownload, setPreparingDownload] = useState(false);
  const [preparingVideoDownload, setPreparingVideoDownload] = useState(false);
  const [directHttpsPhotoUrl, setDirectHttpsPhotoUrl] = useState('');

  // Reset cached link when photo changes
  useEffect(() => {
    setDirectHttpsPhotoUrl('');
  }, [finalImageUrl]);

  // Nếu vừa chuyển từ Messenger / Zalo sang Chrome (?saved=...&autodl=1), tự động tải ảnh luôn!
  useEffect(() => {
    if (!autoDownloadOnMount || !finalImageUrl || browserEnv.isInApp) return;

    const timer = setTimeout(() => {
      triggerLocalBlobDownload(finalImageUrl, `${BRAND_NAME}-${Date.now()}.png`);
      setShareNote('✓ Đã mang ảnh vừa chụp sang Chrome và tự động tải về máy!');
      onClearAutoDownload?.();
    }, 350);

    return () => clearTimeout(timer);
  }, [autoDownloadOnMount, finalImageUrl, browserEnv.isInApp, onClearAutoDownload]);

  function triggerLocalBlobDownload(dataUrl, filename) {
    const blob = dataUrlToBlob(dataUrl);
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
  }

  function handleOpenVideoTab() {
    setViewMode('video');
    if (videoState.status === 'idle') {
      onGenerateVideo();
    }
  }

  async function handleDownloadPhoto() {
    if (!finalImageUrl || preparingDownload) return;
    const filename = `${BRAND_NAME}-${Date.now()}.png`;

    // Trong App Android chính thức hynmsnap: lưu thẳng vào Thư viện ảnh (Pictures/hynmsnap)
    if (browserEnv.isNativeApp) {
      setPreparingDownload(true);
      try {
        await saveFileViaNativeBridge(finalImageUrl, filename, 'image/png');
        setShareNote('✓ Đã lưu ảnh PNG sắc nét thẳng vào Thư viện (album hynmsnap)!');
        setTimeout(() => setShareNote(''), 5000);
      } catch {
        setShowInAppSaveModal(true);
      } finally {
        setPreparingDownload(false);
      }
      return;
    }

    // Trong Messenger / Zalo / Facebook / TikTok:
    // WebView CHỈ tải được link https:// thật (chặn blob:/data:).
    // Tạo link tạm HTTPS (tự xóa sau 1h) rồi kích hoạt tải trực tiếp ngay trong Messenger / Zalo!
    if (browserEnv.isInApp) {
      setPreparingDownload(true);
      setShareNote('');
      try {
        const httpsUrl = directHttpsPhotoUrl || (await createTemporaryHttpsUrl(finalImageUrl, filename));
        setDirectHttpsPhotoUrl(httpsUrl);

        // Kích hoạt tải trực tiếp qua link HTTPS thật (hoạt động với DownloadManager của Messenger & Zalo)
        const link = document.createElement('a');
        link.href = httpsUrl;
        link.download = filename;
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setShareNote(
          '✓ Đã gửi lệnh tải trực tiếp! Nếu máy chưa tự lưu, bấm "Mở link ảnh trực tiếp" hoặc "Mở sang Chrome (giữ nguyên ảnh)" bên dưới.'
        );
      } catch {
        setShowInAppSaveModal(true);
      } finally {
        setPreparingDownload(false);
      }
      return;
    }

    // Trình duyệt chuẩn (Chrome / Safari): tải local 100% không cần mạng
    try {
      triggerLocalBlobDownload(finalImageUrl, filename);
      setShareNote('✓ Đang tải ảnh PNG nét về máy của bạn!');
      setTimeout(() => setShareNote(''), 4500);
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
    if (!videoState.url || preparingVideoDownload) return;

    const ext = videoState.ext || 'mp4';
    const filename = `${BRAND_NAME}-recap-${Date.now()}.${ext}`;
    const mimeType = ext === 'mp4' ? 'video/mp4' : 'video/webm';

    // Trong App Android chính thức hynmsnap: lưu thẳng vào Thư viện Video (Movies/hynmsnap)
    if (browserEnv.isNativeApp) {
      setPreparingVideoDownload(true);
      try {
        await saveFileViaNativeBridge(videoState.url, filename, mimeType);
        setShareNote('✓ Đã lưu Video Timelapse thẳng vào Thư viện (Movies/hynmsnap)!');
        setTimeout(() => setShareNote(''), 5000);
      } catch {
        setShareNote('Chưa lưu được video, hãy thử bấm lại lần nữa nhé!');
      } finally {
        setPreparingVideoDownload(false);
      }
      return;
    }

    if (browserEnv.isInApp) {
      setPreparingVideoDownload(true);
      try {
        const httpsVideoUrl = await createTemporaryHttpsUrl(videoState.url, filename);
        const link = document.createElement('a');
        link.href = httpsVideoUrl;
        link.download = filename;
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setShareNote('✓ Đã gửi lệnh tải Video Recap! Kiểm tra thanh thông báo tải xuống trên máy nhé.');
      } catch {
        setShareNote(
          `${browserEnv.appName} không cho tải video trực tiếp — bấm "Mở Chrome" phía trên để tải Video nhé!`
        );
      } finally {
        setPreparingVideoDownload(false);
      }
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

  async function handleCopyHandoffUrl() {
    try {
      let targetUrl = window.location.href;
      if (finalImageUrl) {
        const httpsUrl = directHttpsPhotoUrl || (await createTemporaryHttpsUrl(finalImageUrl, `${BRAND_NAME}.png`));
        setDirectHttpsPhotoUrl(httpsUrl);
        targetUrl = `${window.location.origin}${window.location.pathname}?saved=${encodeURIComponent(httpsUrl)}&autodl=1`;
      }
      await navigator.clipboard?.writeText(targetUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-6">
      <div className="grid items-start gap-7 lg:grid-cols-12">
        {/* Left: Exported Photo / Video Preview */}
        <div className="flex flex-col items-center lg:col-span-6">
          {/* Toggle Photo / Video Recap */}
          {(hasSourcePhotos || videoState.status === 'ready') && (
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
          )}

          {viewMode === 'photo' ? (
            <div className="w-full max-w-[320px] overflow-hidden rounded-2xl shadow-studio ring-1 ring-black/5">
              {finalImageUrl && (
                <img src={finalImageUrl} alt="Ảnh Photobooth hoàn chỉnh" className="h-auto w-full select-auto" />
              )}
            </div>
          ) : (
            <div className="w-full max-w-[440px] overflow-hidden rounded-2xl bg-stone-900 shadow-studio ring-1 ring-black/5">
              {videoState.status === 'ready' && videoState.url ? (
                <video
                  src={videoState.url}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="mx-auto max-h-[460px] w-full bg-black object-contain"
                />
              ) : videoState.status === 'error' ? (
                <div className="flex aspect-[4/3] flex-col items-center justify-center p-6 text-center text-stone-200">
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
                <div className="flex aspect-[4/3] flex-col items-center justify-center p-6 text-center text-stone-200">
                  <Loader2 className="h-8 w-8 animate-spin text-blush" />
                  <p className="mt-3 text-sm font-bold">
                    Đang dựng Video Timelapse ({videoState.progress || 0}%)
                  </p>
                  <div className="mt-3 h-1.5 w-44 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-blush transition-all duration-150"
                      style={{ width: `${videoState.progress || 5}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-stone-400">
                    Đang tua nhanh hậu trường tạo dáng + dừng ảnh chụp...
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="mt-3 max-w-xs text-center text-[11px] leading-relaxed text-muted">
            Muốn xem sạch hoặc nhấn giữ lưu? Bấm{' '}
            <button
              type="button"
              onClick={() => setShowInAppSaveModal(true)}
              className="font-bold text-ink underline underline-offset-2"
            >
              Mở chế độ Lưu / Toàn màn hình
            </button>
            .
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

            <div className="mt-4 space-y-2.5">
              {browserEnv.isInApp ? (
                <>
                  {browserEnv.isAndroid && onOpenChromeWithPhoto ? (
                    <button
                      type="button"
                      disabled={openingChrome}
                      onClick={onOpenChromeWithPhoto}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3.5 text-sm font-bold text-cream shadow-sm transition hover:bg-stone-800 active:scale-[0.99] disabled:opacity-60"
                    >
                      {openingChrome ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Đang mang {videoState.status === 'ready' ? 'ảnh & Video' : 'ảnh'} sang Chrome...</span>
                        </>
                      ) : (
                        <>
                          <ExternalLink className="h-4 w-4" />
                          <span>
                            {videoState.status === 'ready'
                              ? 'Mở sang Chrome để tải Ảnh & Video'
                              : 'Mở sang Chrome để tải ảnh về máy'}
                          </span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCopyHandoffUrl}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3.5 text-sm font-bold text-cream shadow-sm transition hover:bg-stone-800 active:scale-[0.99]"
                    >
                      {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                      <span>
                        {copiedLink ? 'Đã copy link ảnh — dán vào Safari để tải!' : 'Copy link ảnh để mở & tải trên Safari'}
                      </span>
                    </button>
                  )}

                  {hasSourcePhotos && (
                    <button
                      type="button"
                      disabled={videoState.status === 'loading'}
                      onClick={() => {
                        if (videoState.status === 'ready' && browserEnv.isAndroid && onOpenChromeWithPhoto) {
                          onOpenChromeWithPhoto();
                        } else {
                          handleOpenVideoTab();
                        }
                      }}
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
                          <span>Video Recap đã xong · Mở Chrome để tải</span>
                        </>
                      ) : (
                        <>
                          <Film className="h-4 w-4" />
                          <span>Tạo Video Recap Timelapse (kiểu tiệm Hàn)</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowInAppSaveModal(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-cream/80 px-5 py-3 text-xs font-bold text-ink transition hover:bg-sand/60"
                  >
                    <ImageIcon className="h-4 w-4" />
                    <span>Xem ảnh sạch toàn màn hình (chụp màn hình)</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={preparingDownload}
                    onClick={handleDownloadPhoto}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3.5 text-sm font-bold text-cream shadow-sm transition hover:bg-stone-800 active:scale-[0.99] disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" />
                    <span>Tải Ảnh PNG chất lượng cao</span>
                  </button>

                  {(hasSourcePhotos || videoState.status === 'ready') && (
                    <button
                      type="button"
                      disabled={videoState.status === 'loading' || preparingVideoDownload}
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
                          <span>Tạo Video Recap Timelapse (kiểu tiệm Hàn)</span>
                        </>
                      )}
                    </button>
                  )}
                </>
              )}

              <div className={`grid gap-2 pt-1 ${hasSourcePhotos ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <button
                  type="button"
                  onClick={handleWebShare}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-cream/70 py-2.5 text-xs font-bold text-ink hover:bg-sand"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Chia sẻ</span>
                </button>
                {hasSourcePhotos && (
                  <button
                    type="button"
                    onClick={onBackToEdit}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-cream/70 py-2.5 text-xs font-bold text-ink hover:bg-sand"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Đổi Frame</span>
                  </button>
                )}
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

            {shareNote && (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-center text-xs font-semibold leading-relaxed text-emerald-800">
                {shareNote}
              </p>
            )}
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
                className="mx-auto h-60 w-60 rounded-xl bg-white object-contain"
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

      {/* Messenger / Zalo Save Lightbox */}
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

            <h3 className="pr-8 text-sm font-extrabold text-ink">Lưu ảnh nhanh</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Bạn có thể <strong className="text-ink">nhấn giữ trực tiếp vào ảnh bên dưới</strong> → chọn{' '}
              <strong className="text-ink">Lưu ảnh</strong>, hoặc mở ảnh sạch toàn màn hình để chụp lại sắc nét!
            </p>

            <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200 bg-cream p-2">
              {finalImageUrl && (
                <img
                  src={finalImageUrl}
                  alt="Nhấn giữ để lưu ảnh Photobooth"
                  className="mx-auto max-h-[48vh] w-auto rounded-xl object-contain shadow-sm"
                />
              )}
            </div>

            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setCleanFullscreen(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-roseaccent py-3 text-xs font-bold text-white shadow-sm"
              >
                <span>Mở ảnh sạch toàn màn hình</span>
              </button>

              {browserEnv.isAndroid && onOpenChromeWithPhoto ? (
                <button
                  type="button"
                  disabled={openingChrome}
                  onClick={onOpenChromeWithPhoto}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-ink py-3 text-xs font-bold text-cream disabled:opacity-60"
                >
                  {openingChrome ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  <span>{openingChrome ? 'Đang chuyển ảnh...' : 'Mở sang Chrome (giữ nguyên ảnh & tự tải)'}</span>
                  {!openingChrome && <ExternalLink className="h-3.5 w-3.5" />}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyHandoffUrl}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-ink py-3 text-xs font-bold text-cream"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>
                    {copiedLink ? 'Đã copy link kèm ảnh — dán vào Safari nhé!' : 'Copy link kèm ảnh để mở trên Safari'}
                  </span>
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

      {/* Clean Fullscreen View */}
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
