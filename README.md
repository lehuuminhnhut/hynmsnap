# hynmsnap — Photobooth Online chuẩn tiệm Hàn (0đ vận hành)

Web Photobooth online tối ưu cho điện thoại (Mobile-first & TikTok In-App Browser), xử lý 100% ảnh và **Video Recap động** ngay trên trình duyệt bằng `HTML5 Canvas` + `MediaRecorder` — không tốn chi phí server.

## Tính năng chính (MVP v1)
- **2 chế độ lấy ảnh:** Chụp trực tiếp bằng Camera (tự động chụp liên tiếp + đèn màn hình trợ sáng + ghi khoảnh khắc làm Video Recap) **và** Ghép ảnh có sẵn từ thư viện điện thoại.
- **3 bố cục chuẩn tiệm Hàn:** `4 Ảnh Dọc (1x4)`, `4 Ảnh Vuông (2x2)`, `2 Ảnh Lớn (1x2)`.
- **24 mẫu Frame mode giới trẻ đồ họa nhiều lớp (High-DPI 2x):**
  - *Hot Trend:* Spotify Music Player, Digicam REC (khung ngắm + ngày cam), Toploader Kpop (hologram + ngọc trai), Feed Instagram (tick xanh + tim đỏ), Bìa Tạp Chí, Hóa Đơn Slay (mép răng cưa + barcode).
  - *Noel & Tết 2027:* Noel Kẹo Gậy (tuyết đọng viền ảnh + quả châu), Noel Caro Đỏ, Đêm Tuyết Aurora, Tết 2027 Pháo Hoa, Xuân Hoa Đào.
  - *Y2K / Cool:* Y2K Acid Chrome, Da Báo Hồng Y2K, Jean Bò Đinh Tán, Đua Xe Neon, Truyện Tranh Pop (Manga).
  - *Cute / Coquette:* Coquette Ren Nơ, Vở Lò Xo Washi, Hồng Sữa Dâu, Bò Sữa Pastel, Matcha Cafe Hàn, Thư Tình AirMail.
  - *Retro / UI:* Windows 98 Pixel (`hynmsnap.exe`), Máy Game Pastel (Gameboy).
- **Tùy biến linh hoạt:** 6 bộ lọc màu Hàn Quốc, gõ chữ caption + chọn kiểu chữ + in ngày chụp, dán & kéo thả/phóng to/xoay Sticker trực tiếp trên ảnh.
- **Xuất ảnh PNG & Video Recap động** + tối ưu lưu ảnh trên iPhone/TikTok WebView.
- **Gắn sẵn khung kiếm tiền Giai đoạn 1 (0đ):** Đã tích hợp sẵn Vietcombank VietQR (`LE HUU MINH NHUT` · `1063349587`, kèm ảnh dự phòng `/qr-donate.jpg`), thẻ nhận làm Frame riêng (29k+), thẻ gợi ý phụ kiện Affiliate Shopee/TikTok Shop.

## Cấu hình thông tin nhận tiền & liên hệ
Mở file `src/data/monetization.js` để cập nhật khi cần:
1. `donate`: đã cài sẵn Vietcombank (`VCB` · `1063349587` · `LE HUU MINH NHUT`) + file ảnh QR gốc tại `public/qr-donate.jpg`.
2. `customFrame.channels`: đã gắn sẵn **Zalo (`0886471134`)**, **Instagram (`@mipshop0`)**, **TikTok (`@lehuuminhnhut`)** và **Facebook**.
3. `affiliates`: thay `url` bằng link Affiliate Shopee / TikTok Shop của bạn.

## Chạy thử trên máy (Local)
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://127.0.0.1:5173`.

## Đưa lên mạng miễn phí 0đ (GitHub + Cloudflare Pages / Vercel)
1. Tạo 1 repo trống tên `hynmsnap` trên GitHub (`https://github.com/new` — **không** tick README/.gitignore).
2. Đẩy code từ thư mục dự án lên GitHub:
   ```bash
   git remote add origin https://github.com/<USERNAME_CUA_BAN>/hynmsnap.git
   git push -u origin main
   ```
3. Đăng nhập **Cloudflare Pages** (`dash.cloudflare.com` → **Workers & Pages → Create → Pages → Connect to Git**) hoặc **Vercel** (`vercel.com/new`) bằng GitHub.
4. Chọn repo `hynmsnap`, cài đặt build:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
5. Bấm **Save and Deploy** — sau 1 phút bạn có ngay link HTTPS (vd: `https://hynmsnap.pages.dev`) để gắn bio TikTok và mở Camera mượt mà trên điện thoại!
