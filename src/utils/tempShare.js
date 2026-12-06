import { dataUrlToBlob } from './inAppBrowser';

const uploadCache = new Map();

/**
 * Tạo link tải tạm thời HTTPS (tự động xóa sau 1 giờ) cho trình duyệt nhúng Messenger / Zalo,
 * giúp Android DownloadManager tải trực tiếp được file PNG/MP4 và chuyển ảnh sang Chrome không bị mất.
 */
export async function createTemporaryHttpsUrl(source, filename = 'hynmsnap.png') {
  if (!source) return null;
  if (uploadCache.has(source)) {
    return uploadCache.get(source);
  }

  let blob;
  if (source instanceof Blob) {
    blob = source;
  } else if (typeof source === 'string' && source.startsWith('data:')) {
    blob = dataUrlToBlob(source);
  } else {
    const res = await fetch(source);
    blob = await res.blob();
  }

  const formData = new FormData();
  formData.append('reqtype', 'fileupload');
  formData.append('time', '1h');
  formData.append('fileToUpload', blob, filename);

  const response = await fetch('https://litterbox.catbox.moe/resources/internals/api.php', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Không thể tạo link tải tạm thời');
  }

  const url = (await response.text()).trim();
  if (!url.startsWith('https://')) {
    throw new Error('Link tải tạm không hợp lệ');
  }

  uploadCache.set(source, url);
  return url;
}

/**
 * Tải lại ảnh từ link tạm (dùng CORS fetch nên không bị chặn CORP) về dataURL local khi mở trong Chrome.
 */
export async function fetchSavedPhotoAsDataUrl(remoteUrl) {
  const res = await fetch(remoteUrl, { mode: 'cors' });
  if (!res.ok) throw new Error('Link ảnh tạm đã hết hạn (sau 1 giờ)');
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
