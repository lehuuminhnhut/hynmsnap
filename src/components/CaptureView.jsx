import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ImagePlus,
  FlipHorizontal2,
  SwitchCamera,
  Sun,
  Timer,
  Trash2,
  ArrowRight,
  AlertTriangle,
  Wand2,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FILTERS } from '../data/presets';
import { playCountdownBeep, playShutterSound, unlockAudio } from '../utils/soundEffects';

const TIMER_OPTIONS = [0, 3, 5];

export default function CaptureView({
  mode,
  onSwitchMode,
  layout,
  selectedFilter,
  onSelectFilter,
  photos,
  setPhotos,
  motionFrames,
  setMotionFrames,
  onContinueToEdit,
  onUseDemoPhotos,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const replaceIndexRef = useRef(null);
  const isShootingRef = useRef(false);
  const isFlashingRef = useRef(false);
  const rollingBufferRef = useRef([]);
  const bufferCanvasRef = useRef(null);
  const mirroredRef = useRef(true);
  const facingModeRef = useRef('user');

  const [facingMode, setFacingMode] = useState('user');
  const [mirrored, setMirrored] = useState(true);
  const [fillLight, setFillLight] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [timerSec, setTimerSec] = useState(3);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isShooting, setIsShooting] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [flashActive, setFlashActive] = useState(false);

  mirroredRef.current = mirrored;
  facingModeRef.current = facingMode;

  const totalShots = layout.shots;
  const filledCount = photos.filter(Boolean).length;

  useEffect(() => {
    if (mode !== 'camera') {
      stopCamera();
      return;
    }

    let cancelled = false;

    async function startCamera() {
      stopCamera();
      setCameraError('');
      setCameraReady(false);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Trình duyệt hiện tại (như trình duyệt nhúng TikTok) đang chặn Camera. Bạn có thể bấm "Ghép ảnh có sẵn" hoặc mở link bằng Safari / Chrome nhé!'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setCameraReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            'Chưa mở được Camera (có thể bạn chưa cấp quyền hoặc đang mở trong ứng dụng TikTok). Chuyển sang "Ghép ảnh có sẵn" để làm ảnh ngay nhé!'
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [mode, facingMode]);

  // Ghi ngầm liên tục cảnh hậu trường (chỉnh tóc, đổi dáng, cười đùa) khi camera đang mở
  // Giúp Video Recap tua nhanh chân thực kiểu tiệm Hàn ở cả chế độ 0s, 3s và 5s!
  useEffect(() => {
    if (mode !== 'camera' || !cameraReady) {
      rollingBufferRef.current = [];
      return;
    }

    const MAX_ROLLING_FRAMES = 34; // ~5.8 giây hậu trường gần nhất trước mỗi lần tách ảnh
    const timer = setInterval(() => {
      if (isFlashingRef.current) return;
      const frame = grabVideoFrame(0.72, 640, true);
      if (frame) {
        rollingBufferRef.current.push(frame);
        if (rollingBufferRef.current.length > MAX_ROLLING_FRAMES) {
          rollingBufferRef.current.shift();
        }
      }
    }, 170);

    return () => {
      clearInterval(timer);
      rollingBufferRef.current = [];
    };
  }, [mode, cameraReady]);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    rollingBufferRef.current = [];
    setCameraReady(false);
  }

  function grabVideoFrame(quality = 0.9, maxWidth = 960, reuseCanvas = false) {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return null;

    const ratio = video.videoHeight / video.videoWidth;
    const width = Math.min(maxWidth, video.videoWidth);
    const height = Math.round(width * ratio);

    let canvas;
    if (reuseCanvas) {
      if (!bufferCanvasRef.current) {
        bufferCanvasRef.current = document.createElement('canvas');
      }
      canvas = bufferCanvasRef.current;
    } else {
      canvas = document.createElement('canvas');
    }

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    if (mirroredRef.current && facingModeRef.current === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);
    ctx.restore();
    return canvas.toDataURL('image/jpeg', quality);
  }

  async function captureSingleSlot(slotIdx) {
    if (timerSec > 0) {
      for (let s = timerSec; s >= 1; s--) {
        if (!isShootingRef.current) {
          return false;
        }
        setCountdown(s);
        if (soundEnabled) playCountdownBeep(s);
        await new Promise((r) => setTimeout(r, 950));
      }
      setCountdown(null);
    }

    // Shutter sound "TÁCH!" + white flash feedback
    if (soundEnabled) playShutterSound();
    isFlashingRef.current = true;
    setFlashActive(true);

    const finalSnap = grabVideoFrame(0.9, 960, false);
    if (finalSnap) {
      // Lấy toàn bộ cảnh hậu trường đã ghi trước khi tách ảnh + ảnh chụp cuối cùng
      const capturedSequence = [...rollingBufferRef.current, finalSnap];
      rollingBufferRef.current = [];

      setPhotos((prev) => {
        const next = [...prev];
        next[slotIdx] = finalSnap;
        return next;
      });
      setMotionFrames((prev) => {
        const next = [...prev];
        next[slotIdx] = capturedSequence.length >= 2 ? capturedSequence : null;
        return next;
      });
    }

    await new Promise((r) => setTimeout(r, 170));
    isFlashingRef.current = false;
    setFlashActive(false);
    return true;
  }

  async function handleStartAutoShoot() {
    if (!cameraReady || isShooting) return;
    unlockAudio();
    isShootingRef.current = true;
    setIsShooting(true);

    const emptyIndices = [];
    for (let i = 0; i < totalShots; i++) {
      if (!photos[i]) emptyIndices.push(i);
    }

    // Chế độ 0s: bấm nút là chụp ngay 1 tấm vào ô trống tiếp theo ("TÁCH!" tức thì!)
    if (timerSec === 0) {
      let nextSlot = emptyIndices[0];
      if (nextSlot === undefined) {
        setPhotos(Array(totalShots).fill(null));
        setMotionFrames(Array(totalShots).fill(null));
        nextSlot = 0;
      }
      await captureSingleSlot(nextSlot);
      isShootingRef.current = false;
      setIsShooting(false);
      return;
    }

    // Chế độ 3s / 5s: chụp tự động liên tiếp tất cả các ô còn trống
    const targetIndices = emptyIndices.length > 0 ? emptyIndices : Array.from({ length: totalShots }, (_, i) => i);

    if (emptyIndices.length === 0) {
      setPhotos(Array(totalShots).fill(null));
      setMotionFrames(Array(totalShots).fill(null));
    }

    for (let k = 0; k < targetIndices.length; k++) {
      if (!isShootingRef.current) break;
      await captureSingleSlot(targetIndices[k]);
      if (k < targetIndices.length - 1 && isShootingRef.current) {
        await new Promise((r) => setTimeout(r, 450));
      }
    }

    isShootingRef.current = false;
    setIsShooting(false);
    setCountdown(null);
  }

  function cycleTimer() {
    const nextIdx = (TIMER_OPTIONS.indexOf(timerSec) + 1) % TIMER_OPTIONS.length;
    setTimerSec(TIMER_OPTIONS[nextIdx]);
  }

  function handleCancelShoot() {
    isShootingRef.current = false;
    setIsShooting(false);
    setCountdown(null);
  }

  function handleDeleteSlot(idx) {
    setPhotos((prev) => {
      const next = [...prev];
      next[idx] = null;
      return next;
    });
    setMotionFrames((prev) => {
      const next = [...prev];
      next[idx] = null;
      return next;
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleFileChange(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const urls = await Promise.all(files.map(readFileAsDataUrl));
    setPhotos((prev) => {
      const next = [...prev];
      if (replaceIndexRef.current !== null) {
        next[replaceIndexRef.current] = urls[0];
        replaceIndexRef.current = null;
      } else {
        let uIdx = 0;
        for (let i = 0; i < totalShots && uIdx < urls.length; i++) {
          if (!next[i]) {
            next[i] = urls[uIdx++];
          }
        }
        // If all slots were filled, overwrite from start
        if (uIdx === 0) {
          for (let i = 0; i < Math.min(totalShots, urls.length); i++) {
            next[i] = urls[i];
          }
        }
      }
      return next;
    });
    // Uploaded static photos clear old motion clips for those slots
    setMotionFrames(Array(totalShots).fill(null));
    e.target.value = '';
  }

  function triggerUpload(slotIndex = null) {
    replaceIndexRef.current = slotIndex;
    fileInputRef.current?.click();
  }

  return (
    <main
      className={`min-h-[calc(100vh-64px)] transition-colors duration-300 ${
        fillLight ? 'bg-[#FFF5F7]' : 'bg-cream'
      }`}
    >
      {/* Screen Fill Light Glow Frame when enabled */}
      {fillLight && mode === 'camera' && (
        <div className="pointer-events-none fixed inset-0 z-30 border-[14px] border-white/95 shadow-[inset_0_0_80px_rgba(255,240,245,0.95)]" />
      )}

      <div className="mx-auto max-w-4xl px-4 pb-28 pt-5">
        {/* Mode Switcher */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="inline-flex rounded-2xl bg-sand p-1">
            <button
              type="button"
              onClick={() => onSwitchMode('camera')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                mode === 'camera' ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Chụp Camera</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('upload')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                mode === 'upload' ? 'bg-ink text-cream shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Ghép ảnh sẵn</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onUseDemoPhotos}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-muted transition hover:text-ink"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>Ảnh mẫu</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />

        {mode === 'camera' ? (
          <div className="space-y-4">
            {/* Camera Viewport */}
            <div className="relative mx-auto max-w-lg overflow-hidden rounded-3xl border border-stone-200 bg-stone-900 shadow-studio">
              <div className="relative aspect-[4/3] w-full">
                {cameraError ? (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center text-stone-100">
                    <AlertTriangle className="h-9 w-9 text-amber-300" />
                    <p className="mt-3 text-sm font-semibold">Không thể mở Camera</p>
                    <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-stone-300">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => onSwitchMode('upload')}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-ink"
                    >
                      <ImagePlus className="h-4 w-4" />
                      <span>Chuyển sang Ghép ảnh có sẵn</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      autoPlay
                      className="h-full w-full object-cover transition-transform"
                      style={{
                        transform: mirrored && facingMode === 'user' ? 'scaleX(-1)' : 'none',
                        filter: selectedFilter.css,
                      }}
                    />

                    {/* Shot Progress Pill */}
                    <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                      <span className="h-2 w-2 rounded-full bg-rose-400" />
                      <span>
                        {filledCount}/{totalShots} tấm
                      </span>
                      {isShooting && <span className="ml-1 text-amber-300">· Đang ghi Recap</span>}
                    </div>

                    {/* Quick Top Right Camera Controls */}
                    <div className="absolute right-3 top-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          unlockAudio();
                          setSoundEnabled((v) => !v);
                        }}
                        title={soundEnabled ? 'Tắt tiếng tách chụp ảnh' : 'Bật tiếng tách chụp ảnh'}
                        className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition ${
                          soundEnabled ? 'bg-black/45 text-white hover:bg-black/65' : 'bg-rose-500/80 text-white'
                        }`}
                      >
                        {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFillLight((v) => !v)}
                        title="Đèn trợ sáng màn hình"
                        className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition ${
                          fillLight ? 'bg-amber-200 text-ink' : 'bg-black/45 text-white hover:bg-black/65'
                        }`}
                      >
                        <Sun className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setMirrored((v) => !v)}
                        title="Lật gương"
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/65"
                      >
                        <FlipHorizontal2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
                        title="Đổi camera trước/sau"
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/65"
                      >
                        <SwitchCamera className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Big Countdown Overlay */}
                    {countdown !== null && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                        <span className="animate-ping-once font-serif text-8xl font-bold text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
                          {countdown}
                        </span>
                      </div>
                    )}

                    {/* White Shutter Flash */}
                    {flashActive && <div className="absolute inset-0 bg-white transition-opacity" />}
                  </>
                )}
              </div>

              {/* Camera Controls Bar */}
              {!cameraError && (
                <div className="flex items-center justify-between bg-stone-950/95 px-5 py-4 text-white">
                  <button
                    type="button"
                    disabled={isShooting}
                    onClick={cycleTimer}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                      timerSec === 0
                        ? 'bg-amber-400 text-ink hover:bg-amber-300'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    <Timer className="h-3.5 w-3.5" />
                    <span>{timerSec === 0 ? '0s · Chụp ngay' : `${timerSec} giây`}</span>
                  </button>

                  {isShooting ? (
                    <button
                      type="button"
                      onClick={handleCancelShoot}
                      className="rounded-full bg-rose-600 px-6 py-3 text-xs font-bold text-white shadow-lg"
                    >
                      Dừng chụp
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!cameraReady}
                      onClick={handleStartAutoShoot}
                      className="group relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/80 bg-white/15 transition active:scale-95 disabled:opacity-40"
                      aria-label="Bắt đầu chụp tự động"
                    >
                      <span className="h-12 w-12 rounded-full bg-white transition group-hover:scale-95" />
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isShooting || filledCount === 0}
                    onClick={() => {
                      setPhotos(Array(totalShots).fill(null));
                      setMotionFrames(Array(totalShots).fill(null));
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-40"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Chụp lại</span>
                  </button>
                </div>
              )}
            </div>

            {/* Live Filter Strip */}
            <div className="mx-auto max-w-lg">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Bộ lọc màu Hàn Quốc</p>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {FILTERS.map((f) => {
                  const active = f.id === selectedFilter.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onSelectFilter(f)}
                      className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-ink bg-ink text-cream'
                          : 'border-stone-200 bg-white text-ink hover:border-stone-300'
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: f.swatch }} />
                      <span>{f.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Gallery Upload Mode */
          <div className="mx-auto max-w-lg rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blush text-roseaccent">
                <ImagePlus className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-bold text-ink">
                Chọn {totalShots} ảnh từ thư viện điện thoại
              </h2>
              <p className="mt-1 text-xs text-muted">
                Ghép cực nhanh không cần bật camera. Bạn có thể chọn cùng lúc nhiều ảnh!
              </p>
              <button
                type="button"
                onClick={() => triggerUpload(null)}
                className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-xs font-bold text-cream shadow-sm transition hover:bg-stone-800 active:scale-[0.98]"
              >
                <ImagePlus className="h-4 w-4" />
                <span>Chọn ảnh từ máy ({filledCount}/{totalShots})</span>
              </button>
            </div>
          </div>
        )}

        {/* Captured / Uploaded Slots Preview */}
        <div className="mx-auto mt-5 max-w-lg">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Ảnh đã chọn ({filledCount}/{totalShots})
            </span>
            <span className="text-[11px] text-muted">Bấm vào ô để thay / xóa từng tấm</span>
          </div>

          <div
            className={`grid gap-2.5 ${
              totalShots === 1
                ? 'mx-auto max-w-[180px] grid-cols-1'
                : totalShots === 2
                ? 'grid-cols-2'
                : totalShots === 3 || totalShots === 6
                ? 'grid-cols-3'
                : 'grid-cols-4'
            }`}
          >
            {Array.from({ length: totalShots }).map((_, idx) => {
              const photo = photos[idx];
              return (
                <div
                  key={idx}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
                >
                  {photo ? (
                    <>
                      <img
                        src={photo}
                        alt={`Ảnh ${idx + 1}`}
                        className="h-full w-full object-cover"
                        style={{ filter: selectedFilter.css }}
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(idx)}
                        className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-rose-600"
                        title="Xóa tấm này"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        0{idx + 1}
                      </span>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (mode === 'upload' ? triggerUpload(idx) : null)}
                      className="flex h-full w-full flex-col items-center justify-center gap-1 text-stone-400 transition hover:bg-sand/40 hover:text-ink"
                    >
                      <span className="font-mono text-xs font-bold">0{idx + 1}</span>
                      <span className="text-[10px]">{mode === 'upload' ? 'Thêm ảnh' : 'Chờ chụp'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Continue Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-stone-200/90 bg-cream/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-bold text-ink">
              {filledCount === totalShots ? 'Đủ ảnh rồi, chọn Frame thôi!' : `Cần thêm ${totalShots - filledCount} tấm nữa`}
            </p>
            <p className="text-[11px] text-muted">
              {motionFrames.some(Boolean) ? '✨ Đã ghi sẵn Video Recap động' : 'Sẽ tạo cả ảnh PNG & Video Recap'}
            </p>
          </div>
          <button
            type="button"
            disabled={filledCount < totalShots || isShooting}
            onClick={onContinueToEdit}
            className="inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-xs font-bold text-cream shadow-card transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Chọn Frame</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </main>
  );
}
