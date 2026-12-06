/**
 * Cấu hình kiếm tiền & liên hệ Giai đoạn 1 (0đ chi phí) cho hynmsnap.
 */
export const MONETIZATION_CONFIG = {
  // 1. Gói VIP (Mở full 6 Frame hot nhất + Bỏ Watermark)
  vip: {
    price: 10000,
    priceLabel: '10.000đ',
    transferNote: 'VIP HYNMSNAP',
    // 👉 THAY LINK NÀY BẰNG LINK SHOPEE AFFILIATE CỦA BẠN (vd: https://s.shopee.vn/xxxxxx)
    // Mỗi khi khách bấm mở VIP miễn phí 24h, họ mở Shopee qua link này và bạn ăn hoa hồng 7 ngày!
    shopeeUnlockUrl: 'https://shopee.vn/flash_sale',
    zaloSupportUrl: 'https://zalo.me/0886471134',
    zaloPhone: '0886471134',
  },

  // 2. VietQR Donate ("Mời dev ly trà đá")
  donate: {
    enabled: true,
    bankId: 'VCB',
    bankName: 'Vietcombank',
    accountNo: '1063349587',
    accountName: 'LE HUU MINH NHUT',
    branch: 'PGD Tân Hòa',
    fallbackQrImage: './qr-donate.jpg',
    defaultAmount: 10000,
    transferNote: 'Moi hynmsnap ly tra da',
    title: 'Mời dev ly trà đá 10k 🧋',
    subtitle:
      'Mình là học sinh tự code hynmsnap miễn phí cho mọi người chụp ảnh đẹp. Nếu bạn thấy vui thì mời mình 1 ly trà đá lấy động lực vẽ thêm nhiều Frame trend hơn nhé!',
  },

  // 3. Dịch vụ đặt làm Frame riêng (Cặp đôi / Lớp / Sinh nhật Idol) — 4 kênh liên hệ trực tiếp
  customFrame: {
    enabled: true,
    priceText: 'Từ 29k / Frame',
    title: 'Đặt làm Frame riêng theo yêu cầu ✨',
    description:
      'In tên cặp đôi, logo lớp, sinh nhật Idol hoặc ảnh nền riêng cực độc quyền gửi link dùng ngay trong 30 phút. Nhắn trực tiếp qua kênh bạn tiện nhất:',
    channels: [
      {
        id: 'zalo',
        label: 'Zalo · 0886471134',
        shortLabel: 'Zalo',
        url: 'https://zalo.me/0886471134',
        primary: true,
      },
      {
        id: 'instagram',
        label: 'Instagram @mipshop0',
        shortLabel: 'Instagram',
        url: 'https://www.instagram.com/mipshop0?evlk=MXF3aGd0YTkzdXVweg==',
        primary: false,
      },
      {
        id: 'tiktok',
        label: 'TikTok @lehuuminhnhut',
        shortLabel: 'TikTok',
        url: 'https://www.tiktok.com/@lehuuminhnhut',
        primary: false,
      },
      {
        id: 'facebook',
        label: 'Facebook',
        shortLabel: 'Facebook',
        url: 'https://www.facebook.com/share/1CRBjx2HDa/',
        primary: false,
      },
    ],
  },

  // 4. Thẻ gợi ý phụ kiện chụp ảnh (Affiliate Shopee / TikTok Shop)
  affiliates: [
    {
      id: 'light',
      badge: 'Best-seller',
      name: 'Đèn trợ sáng mini kẹp điện thoại',
      price: '39.000đ',
      note: 'Chụp ban đêm sáng mịn như ngoài tiệm',
      emoji: '💡',
      url: 'https://shopee.vn/search?keyword=den%20tro%20sang%20kep%20dien%20thoai',
    },
    {
      id: 'headband',
      badge: 'Trend Noel',
      name: 'Bờm tuần lộc & phụ kiện chụp Noel',
      price: '19.000đ',
      note: 'Đạo cụ sống ảo cực hợp Frame Noel',
      emoji: '🦌',
      url: 'https://shopee.vn/search?keyword=bom%20noel%20tuan%20loc',
    },
    {
      id: 'tripod',
      badge: 'Tiện lợi',
      name: 'Tripod mini có remote chụp từ xa',
      price: '55.000đ',
      note: 'Tự tạo dáng cả nhóm không cần cầm máy',
      emoji: '📸',
      url: 'https://shopee.vn/search?keyword=tripod%20mini%20remote%20bluetooth',
    },
  ],
};

export function getVietQrImageUrl(
  amount = MONETIZATION_CONFIG.donate.defaultAmount,
  transferNote = MONETIZATION_CONFIG.donate.transferNote
) {
  const { bankId, accountNo, accountName } = MONETIZATION_CONFIG.donate;
  const params = new URLSearchParams({
    amount: String(amount),
    addInfo: transferNote,
    accountName,
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNo)}-compact2.png?${params.toString()}`;
}

export function getVipVietQrImageUrl() {
  return getVietQrImageUrl(MONETIZATION_CONFIG.vip.price, MONETIZATION_CONFIG.vip.transferNote);
}
