# hynmsnap — Photobooth Online chuẩn tiệm Hàn (0đ vận hành)

Web Photobooth online tối ưu cho điện thoại (Mobile-first & TikTok In-App Browser), xử lý 100% ảnh và **Video Recap động** ngay trên trình duyệt bằng `HTML5 Canvas` + `MediaRecorder` — không tốn chi phí server.

## Tính năng chính
- **2 chế độ lấy ảnh:** Chụp trực tiếp bằng Camera (đếm giờ `0s / 3s / 5s`, âm thanh màn trập `"TÁCH!"`, đèn màn hình trợ sáng, ghi ngầm cảnh hậu trường liên tục cho Video Timelapse) **và** Ghép ảnh có sẵn từ thư viện điện thoại.
- **8 bố cục chuẩn tiệm Hàn:** `4 Ảnh Dọc (1x4)`, `4 Ảnh Vuông (2x2)`, `3 Ảnh Dọc (1x3)`, `1 Lớn + 2 Nhỏ`, `2 Ảnh Dọc (1x2)`, `2 Ảnh Ngang (2x1)`, `1 Ảnh Polaroid (1x1)`, `6 Ảnh Lưới (2x3)`.
- **32 mẫu Frame đồ họa nhiều lớp (High-DPI 2x):**
  - *Hot Trend:* Spotify Music Player, Apple Music Glass, TikTok FYP, Digicam REC, Toploader Kpop, Feed Instagram, Bìa Tạp Chí Vogue, Hóa Đơn Slay.
  - *Noel & Tết 2027:* Noel Kẹo Gậy, Noel Caro Đỏ, Đêm Tuyết Aurora, Tết 2027 Pháo Hoa, Xuân Hoa Đào.
  - *Y2K / Cool:* Y2K Acid Chrome, Da Báo Hồng Y2K, Jean Bò Đinh Tán, Đua Xe Neon, Truyện Tranh Pop (Manga), Cyber Angel, Graffiti Street.
  - *Cute / Coquette:* Coquette Ren Nơ, Cherry Coquette, Mèo Bông Paw, Hoàng Hôn Pastel, Vở Lò Xo Washi, Hồng Sữa Dâu, Bò Sữa Pastel, Matcha Cafe Hàn, Thư Tình AirMail.
  - *Retro / UI:* Windows 98 Pixel (`hynmsnap.exe`), Máy Game Pastel (Gameboy), Vé Máy Bay Seoul.
- **Làm đẹp da thật & Filter:** Xử lý riêng vùng da theo không gian màu YCbCr (Mịn da giữ nét, Trắng sáng da, Hồng hào không làm cháy nền) + 10 bộ lọc màu Hàn Quốc + Caption & Sticker kéo thả.
- **Video Recap Timelapse kiểu tiệm Hàn:** Full khung hình camera thực tế, tua nhanh cảnh hậu trường tạo dáng + đứng hình sắc nét ~0.8s ở từng tấm vừa chụp (hỗ trợ cả `0s`, `3s`, `5s`).
- **Tối ưu Messenger / Zalo / TikTok:** Tự chuyển ảnh & Video Recap sang Chrome để tải về máy 1 chạm, vẫn giữ nguyên watermark `hynmsnap`.
- **Tải thành App trên điện thoại (Android .APK & iOS PWA):** Có nút **Tải App** ngay trên web cho phép tải trực tiếp file `hynmsnap.apk` (~200 KB, tự động build & ký phát hành qua GitHub Actions, lưu ảnh/video thẳng vào Thư viện `Pictures/hynmsnap` & `Movies/hynmsnap`) hoặc cài PWA 1 chạm trên Android Chrome / iPhone Safari.
- **Kiếm tiền 0đ:** Vietcombank VietQR (`LE HUU MINH NHUT` · `1063349587`), VIP 24h qua Shopee Affiliate + mở khóa VIP vĩnh viễn 10k bằng mã kích hoạt, và 4 kênh nhận làm Frame riêng (29k+).

## Cấu hình thông tin nhận tiền & liên hệ
Mở file `src/data/monetization.js` để cập nhật khi cần:
1. `donate`: đã cài sẵn Vietcombank (`VCB` · `1063349587` · `LE HUU MINH NHUT`) + file ảnh QR gốc tại `public/qr-donate.jpg`.
2. `customFrame.channels`: đã gắn sẵn **Zalo (`0886471134`)**, **Instagram (`@mipshop0`)**, **TikTok (`@lehuuminhnhut`)** và **Facebook**.
3. `affiliates`: đã gắn link Shopee Affiliate (`https://s.shopee.vn/1Lht9dxamT`).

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
