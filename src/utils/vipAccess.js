const STORAGE_KEY = 'hynmsnap_vip_v1';
const HASH_SALT = 'HYNMSNAP_SALT_2026:';

// 8 mẫu Frame hot nhất thuộc gói VIP (24 mẫu còn lại Miễn phí 100%)
export const VIP_FRAME_IDS = new Set([
  'spotify-player',
  'digicam-rec',
  'toploader-deco',
  'noel-candycane',
  'leopard-pink',
  'win98-retro',
  'apple-music-glass',
  'cyber-angel',
]);

// Danh sách mã băm (obfuscated) cho các Mã mở khóa VIP Vĩnh Viễn
const VALID_PERMANENT_HASHES = new Set([
  'iml4sd9eac',
  '1obk2fyveo6',
  '118wqp5vov1',
  'jry20mrywf',
  'h1glmuqj23',
  '11r1osn3bd9',
  '1r1ua4comwj',
  'k8foyjzao5',
  '12rupwqwfa1',
  'mzdujtw2gn',
  '145p4y78kru',
  '27btyh0k6cn',
  'ed0oom1e3p',
  '1ofkilvxx32',
]);

function hashVipCode(normalizedCode) {
  const s = HASH_SALT + normalizedCode;
  let h1 = 0xdeadbeef ^ s.length;
  let h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function isVipFrame(frameId) {
  return VIP_FRAME_IDS.has(frameId);
}

export function getVipStatus() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { isVip: false, mode: 'none', expiresAt: 0, remainingHours: 0 };
    const parsed = JSON.parse(raw);

    if (parsed.mode === 'permanent' && parsed.verified === true) {
      return { isVip: true, mode: 'permanent', expiresAt: Infinity, remainingHours: Infinity };
    }

    if (parsed.mode === 'trial24h' && typeof parsed.expiresAt === 'number') {
      const diffMs = parsed.expiresAt - Date.now();
      if (diffMs > 0) {
        return {
          isVip: true,
          mode: 'trial24h',
          expiresAt: parsed.expiresAt,
          remainingHours: Math.max(1, Math.ceil(diffMs / 3600000)),
        };
      }
    }
  } catch {
    // Ignore storage errors
  }

  return { isVip: false, mode: 'none', expiresAt: 0, remainingHours: 0 };
}

export function unlockTrial24h() {
  const current = getVipStatus();
  if (current.mode === 'permanent') return current;

  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: 'trial24h', expiresAt }));
  } catch {
    // Ignore
  }
  return getVipStatus();
}

export function redeemPermanentCode(rawInput) {
  const normalized = (rawInput || '').trim().toUpperCase();
  if (!normalized) {
    return { ok: false, message: 'Bạn chưa nhập mã mở khóa VIP.' };
  }

  const hashed = hashVipCode(normalized);
  if (!VALID_PERMANENT_HASHES.has(hashed)) {
    return { ok: false, message: 'Mã không đúng hoặc sai chính tả. Kiểm tra lại hoặc nhắn Zalo 0886471134 nhé!' };
  }

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: 'permanent', verified: true, unlockedAt: Date.now() })
    );
  } catch {
    // Ignore
  }

  return {
    ok: true,
    message: '🎉 Kích hoạt VIP VĨNH VIỄN thành công! Đã mở full toàn bộ 24 Frame VIP.',
    status: getVipStatus(),
  };
}
