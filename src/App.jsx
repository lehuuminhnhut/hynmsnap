import React, { useCallback, useState } from 'react';
import Header from './components/Header';
import InAppBrowserBanner from './components/InAppBrowserBanner';
import LandingView from './components/LandingView';
import CaptureView from './components/CaptureView';
import StudioEditor from './components/StudioEditor';
import ResultView from './components/ResultView';
import { LAYOUTS, FILTERS, FRAMES, DEFAULT_BEAUTY } from './data/presets';
import { renderPhotoboothStrip, generateRecapVideo } from './utils/canvasRenderer';
import { createDemoPhotos } from './utils/demoPhotos';

export default function App() {
  const [step, setStep] = useState('landing'); // 'landing' | 'capture' | 'edit' | 'result'
  const [captureMode, setCaptureMode] = useState('camera'); // 'camera' | 'upload'
  const [selectedLayout, setSelectedLayout] = useState(LAYOUTS[0]);
  const [selectedFilter, setSelectedFilter] = useState(FILTERS[1]); // Seoul Soft default
  const [beauty, setBeauty] = useState(DEFAULT_BEAUTY);
  const [selectedFrame, setSelectedFrame] = useState(FRAMES[0]); // Spotify Music featured default
  const [caption, setCaption] = useState(FRAMES[0].defaultCaption);
  const [showDate, setShowDate] = useState(true);
  const [captionFont, setCaptionFont] = useState('serif');

  const [photos, setPhotos] = useState(Array(LAYOUTS[0].shots).fill(null));
  const [motionFrames, setMotionFrames] = useState(Array(LAYOUTS[0].shots).fill(null));
  const [stickers, setStickers] = useState([]);

  const [isExporting, setIsExporting] = useState(false);
  const [finalImageUrl, setFinalImageUrl] = useState('');
  const [videoState, setVideoState] = useState({ status: 'idle', url: '', ext: 'mp4', error: '', progress: 0 });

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
    goToStep('landing');
  }

  async function handleExport() {
    setIsExporting(true);
    resetVideoState();
    try {
      const dataUrl = await renderPhotoboothStrip(photos, {
        layout: selectedLayout,
        frame: selectedFrame,
        filter: selectedFilter,
        beauty,
        caption,
        showDate,
        captionFont,
        stickers,
        previewMode: false,
      });
      setFinalImageUrl(dataUrl);
      goToStep('result');
    } finally {
      setIsExporting(false);
    }
  }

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
  }, [photos, motionFrames, selectedLayout, selectedFrame, selectedFilter, beauty, caption, showDate, captionFont, stickers]);

  return (
    <div className="min-h-screen bg-cream text-ink">
      <InAppBrowserBanner />
      <Header step={step} onResetHome={handleResetHome} />

      {step === 'landing' && (
        <LandingView
          selectedLayout={selectedLayout}
          onSelectLayout={handleSelectLayout}
          onStartMode={handleStartMode}
          onQuickDemo={handleQuickDemo}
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
          videoState={videoState}
          onGenerateVideo={handleGenerateVideo}
          onBackToEdit={() => {
            resetVideoState();
            goToStep('edit');
          }}
          onStartFresh={handleResetHome}
        />
      )}
    </div>
  );
}
