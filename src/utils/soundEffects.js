/**
 * Bộ tạo âm thanh chụp ảnh "TÁCH!" cơ học và tiếng bíp đếm ngược bằng Web Audio API (0 byte tải mạng).
 */

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  getAudioContext();
}

/**
 * Tiếng bíp nhẹ khi đếm ngược 3 - 2 - 1 giống máy Photobooth Hàn Quốc
 */
export function playCountdownBeep(secondsLeft = 3) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(secondsLeft === 1 ? 1046 : 784, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Âm thanh màn trập máy ảnh cơ "TÁCH!" siêu chân thật (kết hợp white-noise burst + click kép)
 */
export function playShutterSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // 1. Tạo buffer tiếng tách cơ học ngắn (white noise lọc bandpass)
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.09);
    const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      // Hai xung sắc liên tiếp mô phỏng lá màn trập đóng-mở ("tách-cạch")
      const env1 = Math.exp(-i / (sampleRate * 0.01));
      const delay2 = Math.floor(sampleRate * 0.032);
      const env2 = i > delay2 ? Math.exp(-(i - delay2) / (sampleRate * 0.012)) * 0.72 : 0;
      data[i] = (Math.random() * 2 - 1) * Math.min(1, env1 + env2);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.setValueAtTime(0.9, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.55, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. Xung thump trầm rất ngắn tạo độ đầm của nút chụp
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(220, now);
    clickOsc.frequency.exponentialRampToValueAtTime(55, now + 0.045);

    clickGain.gain.setValueAtTime(0.28, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.055);
  } catch {
    // Ignore audio errors
  }
}
