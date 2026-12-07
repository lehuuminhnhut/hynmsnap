import React, { useMemo, useState } from 'react';
import { X, Download, Smartphone, Share, PlusSquare, CheckCircle2, Sparkles, ShieldCheck } from 'lucide-react';
import { BRAND_NAME } from '../data/presets';
import { getBrowserEnvironment } from '../utils/inAppBrowser';

export const ANDROID_APK_DOWNLOAD_URL =
  'https://github.com/lehuuminhnhut/hynmsnap/releases/download/latest-apk/hynmsnap.apk';

export default function InstallAppModal({ isOpen, onClose, deferredPrompt, onInstallPwa }) {
  const browserEnv = useMemo(() => getBrowserEnvironment(), []);
  const [installingPwa, setInstallingPwa] = useState(false);
  const [pwaDone, setPwaDone] = useState(false);

  if (!isOpen) return null;

  async function handlePwaClick() {
    if (!deferredPrompt || installingPwa) return;
    setInstallingPwa(true);
    try {
      const accepted = await onInstallPwa();
      if (accepted) {
        setPwaDone(true);
      }
    } finally {
      setInstallingPwa(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-cream p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with crisp app icon */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="./icon-192.png"
              alt="hynmsnap App Icon"
              className="h-14 w-14 rounded-2xl shadow-card ring-1 ring-black/10"
            />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                <Sparkles className="h-3 w-3" />
                <span>App chính thức · Miễn phí</span>
              </span>
              <h3 className="mt-0.5 font-serif text-xl font-bold leading-tight text-ink">
                Tải App {BRAND_NAME}
              </h3>
              <p className="text-[11px] text-muted">
                Chụp mượt toàn màn hình · Tự lưu thẳng vào Thư viện
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-sand p-1.5 text-ink transition hover:bg-stone-200"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {/* Option 1: Direct Android APK Download */}
          <div
            className={`rounded-2xl border p-4 shadow-sm ${
              !browserEnv.isIOS
                ? 'border-ink bg-white ring-1 ring-ink/10'
                : 'border-stone-200 bg-white/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Smartphone className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-ink">Tải App Android (.APK)</h4>
                  <p className="text-[11px] text-muted">Siêu nhẹ (~200 KB) · Tự cập nhật Frame mới</p>
                </div>
              </div>
              {!browserEnv.isIOS && (
                <span className="rounded-full bg-ink px-2 py-0.5 text-[9px] font-extrabold text-cream">
                  Khuyên dùng
                </span>
              )}
            </div>

            <a
              href={ANDROID_APK_DOWNLOAD_URL}
              download="hynmsnap.apk"
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3 text-xs font-extrabold text-cream shadow-sm transition hover:bg-stone-800 active:scale-[0.99]"
            >
              <Download className="h-4 w-4" />
              <span>Tải xuống hynmsnap.apk ngay</span>
            </a>

            <div className="mt-2.5 rounded-xl bg-sand/60 p-2.5 text-[11px] leading-relaxed text-ink">
              <p className="font-bold">Cách cài cực nhanh trên Android:</p>
              <ol className="mt-1 list-inside list-decimal space-y-0.5 text-muted">
                <li>Bấm nút tải phía trên để lưu file <strong className="text-ink">hynmsnap.apk</strong>.</li>
                <li>Mở file vừa tải → chọn <strong className="text-ink">Cài đặt</strong> (nếu máy hỏi thì bật <em>Cho phép từ nguồn này</em>).</li>
                <li>Mở icon <strong className="text-ink">hynmsnap</strong> ngoài màn hình — lưu ảnh &amp; Video Recap thẳng vào Thư viện!</li>
              </ol>
            </div>
          </div>

          {/* Option 2: 1-Tap PWA Install if browser supports beforeinstallprompt */}
          {deferredPrompt && (
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 to-white p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold text-ink">Cài nhanh 1 chạm (Không cần tải APK)</h4>
                  <p className="text-[11px] text-muted">Thêm icon thẳng ra màn hình chính qua Chrome (0 MB)</p>
                </div>
              </div>
              <button
                type="button"
                disabled={installingPwa || pwaDone}
                onClick={handlePwaClick}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-60"
              >
                {pwaDone ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Đã cài App ra màn hình chính!</span>
                  </>
                ) : (
                  <>
                    <PlusSquare className="h-4 w-4" />
                    <span>{installingPwa ? 'Đang cài...' : 'Cài ngay lên màn hình chính'}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Option 3: iPhone / iOS Safari Install Guide */}
          <div
            className={`rounded-2xl border p-4 ${
              browserEnv.isIOS
                ? 'border-ink bg-white ring-1 ring-ink/10'
                : 'border-stone-200 bg-white/80'
            }`}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-ink">Cài App cho iPhone (iOS)</h4>
              {browserEnv.isIOS && (
                <span className="rounded-full bg-ink px-2 py-0.5 text-[9px] font-extrabold text-cream">
                  Máy bạn
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-muted">
              iPhone không cài file .apk — bạn tạo App toàn màn hình siêu mượt qua Safari chỉ trong 5 giây:
            </p>
            <ol className="mt-2 space-y-1.5 rounded-xl bg-sand/60 p-2.5 text-[11px] text-ink">
              <li className="flex items-start gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-cream">
                  1
                </span>
                <span>
                  Mở link này bằng trình duyệt <strong>Safari</strong>, bấm biểu tượng{' '}
                  <strong className="inline-flex items-center gap-0.5">
                    Chia sẻ <Share className="inline h-3 w-3" />
                  </strong>{' '}
                  ở thanh dưới cùng.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-cream">
                  2
                </span>
                <span>
                  Cuộn xuống chọn <strong>Thêm vào MH chính (Add to Home Screen)</strong> → bấm <strong>Thêm</strong>.
                </span>
              </li>
            </ol>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>An toàn 100% · Không quảng cáo rác · Xử lý ảnh trực tiếp trên máy</span>
          </p>
        </div>
      </div>
    </div>
  );
}
