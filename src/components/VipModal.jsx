import React, { useState } from 'react';
import { Crown, ShoppingBag, KeyRound, QrCode, Copy, Check, ExternalLink, X, Sparkles, Loader2 } from 'lucide-react';
import { MONETIZATION_CONFIG, getVipVietQrImageUrl } from '../data/monetization';
import { redeemPermanentCode, unlockTrial24h } from '../utils/vipAccess';

export default function VipModal({ open, onClose, vipStatus, onVipUpdated }) {
  const [tab, setTab] = useState('free'); // 'free' | 'buy' | 'code'
  const [shopeeWaiting, setShopeeWaiting] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [copiedAccount, setCopiedAccount] = useState(false);

  if (!open) return null;

  function handleShopeeUnlock() {
    if (shopeeWaiting) return;
    window.open(MONETIZATION_CONFIG.vip.shopeeUnlockUrl, '_blank', 'noopener,noreferrer');
    setShopeeWaiting(true);
    setFeedback({ type: 'info', text: 'Đang xác nhận ủng hộ Shopee (3 giây)...' });

    setTimeout(() => {
      const updated = unlockTrial24h();
      onVipUpdated(updated);
      setShopeeWaiting(false);
      setFeedback({
        type: 'success',
        text: '🎉 Đã mở khóa VIP miễn phí trong 24 giờ! Dùng thoải mái full 24 Frame & Bỏ Watermark nhé.',
      });
    }, 2800);
  }

  function handleRedeemCode(e) {
    e.preventDefault();
    const res = redeemPermanentCode(codeInput);
    if (res.ok) {
      onVipUpdated(res.status);
      setFeedback({ type: 'success', text: res.message });
      setCodeInput('');
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  }

  function handleCopyStk() {
    navigator.clipboard?.writeText(MONETIZATION_CONFIG.donate.accountNo).catch(() => {});
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-sand text-ink hover:bg-stone-200"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5 pr-8">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Crown className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-ink">Đặc quyền hynmsnap VIP</h3>
            <p className="text-xs text-muted">
              {vipStatus.mode === 'permanent'
                ? 'Bạn đã mở khóa VIP VĨNH VIỄN 👑'
                : vipStatus.mode === 'trial24h'
                ? `Đang dùng VIP 24h (còn ~${vipStatus.remainingHours} giờ)`
                : 'Mở full 6 Frame HOT nhất + Bỏ dòng chữ Watermark'}
            </p>
          </div>
        </div>

        {/* Perks Pill Summary */}
        <div className="mt-3.5 rounded-2xl bg-cream p-3 text-xs text-ink">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full bg-white px-2.5 py-1 font-semibold shadow-sm ring-1 ring-stone-200/80">
              🎵 Spotify Music
            </span>
            <span className="rounded-full bg-white px-2.5 py-1 font-semibold shadow-sm ring-1 ring-stone-200/80">
              📹 Digicam REC
            </span>
            <span className="rounded-full bg-white px-2.5 py-1 font-semibold shadow-sm ring-1 ring-stone-200/80">
              💎 Toploader Kpop
            </span>
            <span className="rounded-full bg-white px-2.5 py-1 font-semibold shadow-sm ring-1 ring-stone-200/80">
              🐆 Da Báo · 🍬 Noel · 💻 Win98
            </span>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 font-bold text-amber-900 ring-1 ring-amber-200">
              ✨ Bỏ Watermark
            </span>
          </div>
        </div>

        {/* 3 Clean Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-sand/80 p-1">
          <button
            type="button"
            onClick={() => {
              setTab('free');
              setFeedback({ type: '', text: '' });
            }}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
              tab === 'free' ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Free 24h</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('buy');
              setFeedback({ type: '', text: '' });
            }}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
              tab === 'buy' ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>Mua 10k</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('code');
              setFeedback({ type: '', text: '' });
            }}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
              tab === 'code' ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Nhập mã</span>
          </button>
        </div>

        {/* Tab 1: 1-Tap Shopee Free 24h */}
        {tab === 'free' && (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-4">
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                0Đ · KHÔNG QUẢNG CÁO RÁC
              </span>
              <h4 className="mt-2 text-sm font-extrabold text-ink">
                Mở Shopee 1 chạm → Mở khóa VIP 24h ngay!
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Chỉ cần bấm nút dưới để mở ứng dụng Shopee ủng hộ dev, quay lại là mở full toàn bộ 24 Frame VIP &amp;
                Bỏ Watermark miễn phí trong 24 giờ.
              </p>
              <button
                type="button"
                disabled={shopeeWaiting}
                onClick={handleShopeeUnlock}
                className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-orange-600 active:scale-[0.99] disabled:opacity-60"
              >
                {shopeeWaiting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang mở khóa VIP 24h...</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>Mở Shopee &amp; Nhận VIP 24h miễn phí</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTab('buy')}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-cream/70 py-2.5 text-xs font-bold text-ink hover:bg-sand/60"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>Hoặc mua VIP VĨNH VIỄN chỉ 10.000đ →</span>
            </button>
          </div>
        )}

        {/* Tab 2: Buy Permanent VIP 10k */}
        {tab === 'buy' && (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-amber-200 bg-cream/80 p-3.5 text-center">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-900 px-3 py-0.5 text-[10px] font-extrabold text-amber-50">
                👑 VIP VĨNH VIỄN · CHỈ {MONETIZATION_CONFIG.vip.priceLabel}
              </span>
              <p className="mt-1.5 text-xs text-muted">
                Trả đúng 1 lần duy nhất — dùng vĩnh viễn không giới hạn, không watermark!
              </p>

              <img
                src={getVipVietQrImageUrl()}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = MONETIZATION_CONFIG.donate.fallbackQrImage;
                }}
                alt="Mã VietQR mua VIP Vĩnh Viễn 10k"
                className="mx-auto mt-3 h-52 w-52 rounded-2xl bg-white object-contain p-1 shadow-sm ring-1 ring-stone-200"
              />

              <div className="mt-2.5 flex items-center justify-center gap-2 text-xs">
                <span className="font-mono font-bold text-ink">
                  {MONETIZATION_CONFIG.donate.bankName} · {MONETIZATION_CONFIG.donate.accountNo}
                </span>
                <button
                  type="button"
                  onClick={handleCopyStk}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-ink shadow-sm ring-1 ring-stone-200"
                >
                  {copiedAccount ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedAccount ? 'Đã copy' : 'Copy'}</span>
                </button>
              </div>
              <p className="mt-1 text-[11px] font-semibold text-ink">
                {MONETIZATION_CONFIG.donate.accountName} · Nội dung: <code className="font-mono">VIP HYNMSNAP</code>
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-3 text-xs leading-relaxed text-muted">
              <p className="font-bold text-ink">2 bước nhận mã vĩnh viễn cực nhanh:</p>
              <p className="mt-1">1. Quét mã QR chuyển khoản <strong>10.000đ</strong> &amp; chụp bill.</p>
              <p>2. Gửi bill qua Zalo <strong>{MONETIZATION_CONFIG.vip.zaloPhone}</strong> để nhận <strong>Mã VIP Vĩnh Viễn</strong> nhập vào tab <em>Nhập mã</em>!</p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <a
                  href={MONETIZATION_CONFIG.vip.zaloSupportUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-ink py-2.5 text-xs font-bold text-cream hover:bg-stone-800"
                >
                  <span>Gửi bill Zalo</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setTab('code')}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-stone-200 bg-cream py-2.5 text-xs font-bold text-ink hover:bg-sand"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Đã có mã →</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Enter Permanent VIP Unlock Code */}
        {tab === 'code' && (
          <form onSubmit={handleRedeemCode} className="mt-4 space-y-3">
            <div className="rounded-2xl border border-stone-200 bg-cream/60 p-4">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-ink">
                Nhập mã mở khóa VIP Vĩnh Viễn
              </label>
              <p className="mt-1 text-[11px] text-muted">
                Nhập mã bạn nhận được sau khi mua gói 10k để mở khóa vĩnh viễn trên thiết bị này.
              </p>
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="VD: HYNM-VIP01"
                className="mt-3 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-3 font-mono text-sm font-bold uppercase tracking-wider text-ink focus:border-ink focus:outline-none"
              />
              <button
                type="submit"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-xs font-bold text-cream shadow-sm transition hover:bg-stone-800"
              >
                <KeyRound className="h-4 w-4" />
                <span>Kích hoạt VIP Vĩnh Viễn</span>
              </button>
            </div>
          </form>
        )}

        {/* Status Feedback Banner */}
        {feedback.text && (
          <p
            className={`mt-3 rounded-xl px-3 py-2.5 text-center text-xs font-bold ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : feedback.type === 'error'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-amber-50 text-amber-900'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>
    </div>
  );
}
