/**
 * Nhận diện toàn diện trình duyệt nhúng trong ứng dụng
 * (Messenger, Facebook, TikTok, Instagram, Zalo, Android WebView `; wv)`...)
 * và nhận diện App chính thức `hynmsnap` (APK Android / PWA Standalone).
 */
export function getBrowserEnvironment() {
  if (typeof navigator === 'undefined') {
    return { isInApp: false, isNativeApp: false, isStandalone: false, appName: '', isAndroid: false, isIOS: false };
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isNativeApp =
    /HynmSnapApp/i.test(ua) || (typeof window !== 'undefined' && Boolean(window.HynmNative));
  const isPwaStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator?.standalone === true);

  let appName = '';
  if (!isNativeApp) {
    if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Orca/i.test(ua)) appName = 'Messenger / Facebook';
    else if (/BytedanceWebview|TikTok|musical_ly/i.test(ua)) appName = 'TikTok';
    else if (/Instagram/i.test(ua)) appName = 'Instagram';
    else if (/Zalo/i.test(ua)) appName = 'Zalo';
    else if (/Line\/|MicroMessenger/i.test(ua)) appName = 'ứng dụng chat';
    else if (/;\s*wv\)|\bWebView\b/i.test(ua)) appName = 'trình duyệt trong app';
  }

  return {
    isInApp: Boolean(appName),
    isNativeApp,
    isStandalone: isNativeApp || isPwaStandalone,
    appName,
    isAndroid,
    isIOS,
  };
}

/**
 * Lưu trực tiếp ảnh PNG hoặc Video MP4/WebM vào Thư viện điện thoại qua cầu nối Native Android APK
 */
export async function saveFileViaNativeBridge(sourceUrl, filename, mimeType) {
  if (typeof window === 'undefined' || !window.HynmNative?.saveBase64File) {
    throw new Error('Native bridge unavailable');
  }

  let dataUrl = sourceUrl;
  if (!sourceUrl.startsWith('data:')) {
    const res = await fetch(sourceUrl);
    const blob = await res.blob();
    dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  const result = window.HynmNative.saveBase64File(dataUrl, filename, mimeType);
  if (result !== 'OK') {
    throw new Error(result || 'Không thể lưu file vào máy');
  }
  return true;
}

/**
 * Tạo Android Intent URL để bật thẳng trang (hoặc link kèm ảnh vừa chụp) ra Google Chrome
 */
export function getOpenInChromeUrl(targetUrl) {
  if (typeof window === 'undefined') return '';
  const urlToOpen = targetUrl || window.location.href;
  const cleanUrl = urlToOpen.replace(/^https?:\/\//, '');
  const scheme = urlToOpen.startsWith('http://') ? 'http' : 'https';
  const fallback = encodeURIComponent(urlToOpen);
  return `intent://${cleanUrl}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
}

export function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}
