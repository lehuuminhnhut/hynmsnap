/**
 * Nhận diện toàn diện trình duyệt nhúng trong ứng dụng
 * (Messenger, Facebook, TikTok, Instagram, Zalo, Android WebView `; wv)`...)
 */
export function getBrowserEnvironment() {
  if (typeof navigator === 'undefined') {
    return { isInApp: false, appName: '', isAndroid: false, isIOS: false };
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  let appName = '';
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Orca/i.test(ua)) appName = 'Messenger / Facebook';
  else if (/BytedanceWebview|TikTok|musical_ly/i.test(ua)) appName = 'TikTok';
  else if (/Instagram/i.test(ua)) appName = 'Instagram';
  else if (/Zalo/i.test(ua)) appName = 'Zalo';
  else if (/Line\/|MicroMessenger/i.test(ua)) appName = 'ứng dụng chat';
  else if (/;\s*wv\)|\bWebView\b/i.test(ua)) appName = 'trình duyệt trong app';

  return {
    isInApp: Boolean(appName),
    appName,
    isAndroid,
    isIOS,
  };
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
