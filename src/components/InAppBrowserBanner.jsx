import React, { useMemo, useState } from 'react';
import { ExternalLink, Copy, Check, X, Loader2 } from 'lucide-react';
import { getBrowserEnvironment, getOpenInChromeUrl } from '../utils/inAppBrowser';

export default function InAppBrowserBanner({ hasPhoto, onOpenChromeWithPhoto, openingChrome }) {
  const env = useMemo(() => getBrowserEnvironment(), []);
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!env.isInApp || dismissed) return null;

  function handleCopyLink() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-3 py-2.5 text-ink">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
        <div className="min-w-0 flex-1 text-[11px] leading-snug sm:text-xs">
          <p className="font-bold text-amber-950">
            Đang mở trong {env.appName}
          </p>
          <p className="text-amber-900/80">
            {hasPhoto
              ? 'Bấm "Mở Chrome" sẽ tự mang nguyên ảnh bạn vừa chụp sang Chrome!'
              : env.isAndroid
              ? 'Bấm "Mở Chrome" để chụp & tải ảnh, video mượt nhất!'
              : 'Bấm dấu ••• góc trên → "Mở bằng Safari" để tải ảnh mượt nhất!'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {env.isAndroid ? (
            hasPhoto && onOpenChromeWithPhoto ? (
              <button
                type="button"
                disabled={openingChrome}
                onClick={onOpenChromeWithPhoto}
                className="inline-flex items-center gap-1 rounded-xl bg-ink px-3 py-1.5 text-[11px] font-bold text-cream shadow-sm disabled:opacity-60"
              >
                {openingChrome ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                <span>{openingChrome ? 'Đang chuyển...' : 'Mở Chrome'}</span>
                {!openingChrome && <ExternalLink className="h-3 w-3" />}
              </button>
            ) : (
              <a
                href={getOpenInChromeUrl()}
                className="inline-flex items-center gap-1 rounded-xl bg-ink px-3 py-1.5 text-[11px] font-bold text-cream shadow-sm"
              >
                <span>Mở Chrome</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )
          ) : (
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1 rounded-xl bg-ink px-3 py-1.5 text-[11px] font-bold text-cream shadow-sm"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Đã copy' : 'Copy link'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Đóng thông báo"
            className="flex h-7 w-7 items-center justify-center rounded-full text-amber-900/70 hover:bg-amber-200/50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
