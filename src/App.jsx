import React, { useCallback, useEffect, useState } from 'react';
import Header from './components/Header';
import InAppBrowserBanner from './components/InAppBrowserBanner';
import LandingView from './components/LandingView';
import CaptureView from './components/CaptureView';
import StudioEditor from './components/StudioEditor';
import ResultView from './components/ResultView';
import VipModal from './components/VipModal';
import InstallAppModal from './components/InstallAppModal';
import { LAYOUTS, FILTERS, FRAMES, DEFAULT_BEAUTY } from './data/presets';
import { renderPhotoboothStrip, generateRecapVideo } from './utils/canvasRenderer';
import { createDemoPhotos } from './utils/demoPhotos';
import { createTemporaryHttpsUrl, fetchSavedPhotoAsDataUrl } from './utils/tempShare';
import { getBrowserEnvironment, getOpenInChromeUrl } from './utils/inAppBrowser';
import { getVipStatus, isVipFrame } from './utils/vipAccess';

const DEFAULT_FREE_FRAME = FRAMES.find((f) => !isVipFrame(f.id)) || FRAMES[0];

export default function App() {
  const [step, setStep] = useState('landing'); // 'landing' | 'capture' | 'edit' | 'result'
  const [captureMode, setCaptureMode] = useState('camera'); // 'camera' | 'upload'
  const [selectedLayout, setSelectedLayout] = useState(LAYOUTS[0]);
  const [selectedFilter, setSelectedFilter] = useState(FILTERS[1]); // Seoul Soft default
  const [beauty, setBeauty] = useState(DEFAULT_BEAUTY);
  const [selectedFrame, setSelectedFrame] = useState(DEFAULT_FREE_FRAME);
  const [caption, setCaption] = useState(DEFAULT_FREE_FRAME.defaultCaption);
  const [showDate, setShowDate] = useState(true);
  const [hideWatermark, setHideWatermark] = useState(false);
  const [captionFont, setCaptionFont] = useState('serif');

  const [vipStatus, setVipStatus] = useState(() => getVipStatus());
  const [showVipModal, setShowVipModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [isInstalledApp, setIsInstalledApp] = useState(() => getBrowserEnvironment().isStandalone);

  const [photos, setPhotos] = useState(Array(LAYOUTS[0].shots).fill(null));
  const [motionFrames, setMotionFrames] = useState(Array(LAYOUTS[0].shots).fill(null));
  const [stickers, setStickers] = useState([]);

  const [isExporting, setIsExporting] = useState(false);
  const [openingChrome, setOpeningChrome] = useState(false);
  const [restoringPhoto, setRestoringPhoto] = useState(false);
  const [autoDownloadFlag, setAutoDownloadFlag] = useState(false);
  const [finalImageUrl, setFinalImageUrl] = useState('');
  const [videoState, setVideoState] = useState({ status: 'idle', url: '', ext: 'mp4', error: '', progress: 0 });

  // Bắt sự kiện cài đặt PWA gốc trên Android Chrome / Edge / Desktop
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsInstalledApp(true);
      setShowInstallModal(false);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  async function handleInstallPwa() {
    if (!deferredInstallPrompt) return false;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    setDeferredInstallPrompt(null);
    return outcome === 'accepted';
  }

  // Khi được chuyển từ Messenger / Zalo sang Chrome kèm ?saved=... (& ?savedVideo=...), tự động khôi phục cả Ảnh & Video Recap!
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const savedUrl = params.get('saved');
    const savedVideoUrl = params.get('savedVideo');
    const savedExt = params.get('ext') || 'mp4';
    const shouldAutoDl = params.get('autodl') === '1';

    if (!savedUrl || !savedUrl.startsWith('https://')) return;

    let cancelled = false;
    setRestoringPhoto(true);

    const tasks = [
      fetchSavedPhotoAsDataUrl(savedUrl),
      savedVideoUrl && savedVideoUrl.startsWith('https://')
        ? fetch(savedVideoUrl, { mode: 'cors' })
            .then((r) => (r.ok ? r.blob() : null))
            .then((blob) => (blob ? URL.createObjectURL(blob) : ''))
            .catch(() => '')
        : Promise.resolve(''),
    ];

    Promise.all(tasks)
      .then(([dataUrl, localVideoUrl]) => {
        if (cancelled) return;
        setFinalImageUrl(dataUrl);
        if (localVideoUrl) {
          setVideoState({ status: 'ready', url: localVideoUrl, ext: savedExt, error: '', progress: 100 });
        }
        setAutoDownloadFlag(shouldAutoDl);
        setStep('result');
        const cleanPath = `${window.location.origin}${window.location.pathname}`;
        window.history.replaceState({}, '', cleanPath);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setRestoringPhoto(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function goToStep(nextStep) {
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function resetVideoState() {
    if (videoState.url) {
      URL.revokeObjectURL(videoState.url);
    }
    setVideoState({ status: 'idle', url: '', ext: 'mp4', error: '', progress: 0 });
  }

  function handleSelectLayout(layout) {
    setSelectedLayout(layout);
    setPhotos(Array(layout.shots).fill(null));
    setMotionFrames(Array(layout.shots).fill(null));
  }

  function handleStartMode(mode) {
    setCaptureMode(mode);
    setPhotos(Array(selectedLayout.shots).fill(null));
    setMotionFrames(Array(selectedLayout.shots).fill(null));
    goToStep('capture');
  }

  function handleQuickDemo() {
    const demo = createDemoPhotos(selectedLayout.shots);
    setPhotos(demo);
    setMotionFrames(Array(selectedLayout.shots).fill(null));
    goToStep('edit');
  }

  function handleResetHome() {
    resetVideoState();
    setPhotos(Array(selectedLayout.shots).fill(null));
    setMotionFrames(Array(selectedLayout.shots).fill(null));
    setStickers([]);
    setFinalImageUrl('');
    setAutoDownloadFlag(false);
    goToStep('landing');
  }

  const effectiveHideWatermark = false;

  async function handleExport() {
    if (isVipFrame(selectedFrame.id) && !vipStatus.isVip) {
      setShowVipModal(true);
      return;
    }

    setIsExporting(true);
    resetVideoState();
    setAutoDownloadFlag(false);
    try {
      const dataUrl = await renderPhotoboothStrip(photos, {
        layout: selectedLayout,
        frame: selectedFrame,
        filter: selectedFilter,
        beauty,
        caption,
        showDate,
        captionFont,
        hideWatermark: effectiveHideWatermark,
        stickers,
        previewMode: false,
      });
      setFinalImageUrl(dataUrl);
      goToStep('result');
    } finally {
      setIsExporting(false);
    }
  }

  const handleOpenChromeWithPhoto = useCallback(async () => {
    setOpeningChrome(true);
    try {
      let imageToTransfer = finalImageUrl;
      if (!imageToTransfer && photos.filter(Boolean).length === selectedLayout.shots) {
        if (isVipFrame(selectedFrame.id) && !vipStatus.isVip) {
          setOpeningChrome(false);
          setShowVipModal(true);
          return;
        }
        imageToTransfer = await renderPhotoboothStrip(photos, {
          layout: selectedLayout,
          frame: selectedFrame,
          filter: selectedFilter,
          beauty,
          caption,
          showDate,
          captionFont,
          hideWatermark: effectiveHideWatermark,
          stickers,
          previewMode: false,
        });
        setFinalImageUrl(imageToTransfer);
      }

      if (imageToTransfer) {
        const uploadTasks = [
          createTemporaryHttpsUrl(imageToTransfer, `hynmsnap-${Date.now()}.png`),
          videoState.status === 'ready' && videoState.url
            ? createTemporaryHttpsUrl(videoState.url, `hynmsnap-recap-${Date.now()}.${videoState.ext || 'mp4'}`).catch(
                () => ''
              )
            : Promise.resolve(''),
        ];

        const [tempPhotoUrl, tempVideoUrl] = await Promise.all(uploadTasks);
        const base = `${window.location.origin}${window.location.pathname}`;
        const query = new URLSearchParams({ saved: tempPhotoUrl, autodl: '1' });
        if (tempVideoUrl) {
          query.set('savedVideo', tempVideoUrl);
          query.set('ext', videoState.ext || 'mp4');
        }
        const handoffUrl = `${base}?${query.toString()}`;
        window.location.href = getOpenInChromeUrl(handoffUrl);
      } else {
        window.location.href = getOpenInChromeUrl();
      }
    } catch {
      window.location.href = getOpenInChromeUrl();
    } finally {
      setTimeout(() => setOpeningChrome(false), 1500);
    }
  }, [
    finalImageUrl,
    videoState,
    photos,
    selectedLayout,
    selectedFrame,
    selectedFilter,
    beauty,
    caption,
    showDate,
    captionFont,
    effectiveHideWatermark,
    vipStatus.isVip,
    stickers,
  ]);

  const handleGenerateVideo = useCallback(async () => {
    setVideoState({ status: 'loading', url: '', ext: 'mp4', error: '', progress: 5 });
    try {
      const result = await generateRecapVideo(
        photos,
        motionFrames,
        {
          layout: selectedLayout,
          frame: selectedFrame,
          filter: selectedFilter,
          beauty,
          caption,
          showDate,
          captionFont,
          hideWatermark: effectiveHideWatermark,
          stickers,
        },
        (pct) => {
          setVideoState((prev) => (prev.status === 'loading' ? { ...prev, progress: pct } : prev));
        }
      );
      setVideoState({ status: 'ready', url: result.url, ext: result.ext, error: '', progress: 100 });
    } catch (err) {
      setVideoState({
        status: 'error',
        url: '',
        ext: 'mp4',
        error: err?.message || 'Không thể dựng Video Recap trên trình duyệt này.',
        progress: 0,
      });
    }
  }, [
    photos,
    motionFrames,
    selectedLayout,
    selectedFrame,
    selectedFilter,
    beauty,
    caption,
    showDate,
    captionFont,
    effectiveHideWatermark,
    stickers,
  ]);

  const hasCapturedStrip = Boolean(finalImageUrl) || photos.filter(Boolean).length === selectedLayout.shots;

  return (
    <div className="min-h-screen bg-cream text-ink">
      <InAppBrowserBanner
        hasPhoto={hasCapturedStrip}
        onOpenChromeWithPhoto={handleOpenChromeWithPhoto}
        openingChrome={openingChrome}
      />
      <Header
        step={step}
        onResetHome={handleResetHome}
        vipStatus={vipStatus}
        onOpenVip={() => setShowVipModal(true)}
        showInstallApp={!isInstalledApp}
        onOpenInstall={() => setShowInstallModal(true)}
      />

      {restoringPhoto ? (
        <main className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-ink" />
          <p className="mt-4 text-sm font-bold text-ink">Đang nhận ảnh bạn vừa chụp sang Chrome...</p>
          <p className="mt-1 text-xs text-muted">Chờ 1 giây thôi là tải ảnh về máy ngay!</p>
        </main>
      ) : (
        <>
          {step === 'landing' && (
            <LandingView
              selectedLayout={selectedLayout}
              onSelectLayout={handleSelectLayout}
              onStartMode={handleStartMode}
              onQuickDemo={handleQuickDemo}
              showInstallApp={!isInstalledApp}
              onOpenInstall={() => setShowInstallModal(true)}
            />
          )}

          {step === 'capture' && (
            <CaptureView
              mode={captureMode}
              onSwitchMode={setCaptureMode}
              layout={selectedLayout}
              selectedFilter={selectedFilter}
              onSelectFilter={setSelectedFilter}
              photos={photos}
              setPhotos={setPhotos}
              motionFrames={motionFrames}
              setMotionFrames={setMotionFrames}
              onContinueToEdit={() => goToStep('edit')}
              onUseDemoPhotos={handleQuickDemo}
            />
          )}

          {step === 'edit' && (
            <StudioEditor
              layout={selectedLayout}
              onSwitchLayout={setSelectedLayout}
              photos={photos}
              selectedFrame={selectedFrame}
              onSelectFrame={setSelectedFrame}
              selectedFilter={selectedFilter}
              onSelectFilter={setSelectedFilter}
              beauty={beauty}
              onChangeBeauty={setBeauty}
              caption={caption}
              onChangeCaption={setCaption}
              showDate={showDate}
              onToggleDate={setShowDate}
              hideWatermark={effectiveHideWatermark}
              onToggleHideWatermark={(val) => {
                if (!vipStatus.isVip) {
                  setShowVipModal(true);
                  return;
                }
                setHideWatermark(val);
              }}
              vipStatus={vipStatus}
              onOpenVip={() => setShowVipModal(true)}
              captionFont={captionFont}
              onChangeCaptionFont={setCaptionFont}
              stickers={stickers}
              setStickers={setStickers}
              onBackToCapture={() => goToStep('capture')}
              onExport={handleExport}
              isExporting={isExporting}
            />
          )}

          {step === 'result' && (
            <ResultView
              finalImageUrl={finalImageUrl}
              hasSourcePhotos={photos.filter(Boolean).length === selectedLayout.shots}
              autoDownloadOnMount={autoDownloadFlag}
              onClearAutoDownload={() => setAutoDownloadFlag(false)}
              onOpenChromeWithPhoto={handleOpenChromeWithPhoto}
              openingChrome={openingChrome}
              videoState={videoState}
              onGenerateVideo={handleGenerateVideo}
              onBackToEdit={() => {
                resetVideoState();
                goToStep('edit');
              }}
              onStartFresh={handleResetHome}
            />
          )}
        </>
      )}

      <VipModal
        open={showVipModal}
        onClose={() => setShowVipModal(false)}
        vipStatus={vipStatus}
        onVipUpdated={(nextStatus) => {
          setVipStatus(nextStatus);
        }}
      />

      <InstallAppModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        deferredPrompt={deferredInstallPrompt}
        onInstallPwa={handleInstallPwa}
      />
    </div>
  );
}
