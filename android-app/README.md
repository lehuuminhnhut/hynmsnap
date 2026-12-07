# hynmsnap Android App (`hynmsnap.apk`)

Ứng dụng Android nhẹ (~200 KB, 0 thư viện ngoài) bọc `hynmsnap` dưới dạng App gốc toàn màn hình:

- **Tự đồng bộ phiên bản mới nhất:** Luôn tải trực tiếp từ `https://lehuuminhnhut.github.io/hynmsnap/` — thêm Frame hay bố cục mới là người dùng nhận ngay không cần cài lại APK.
- **Cầu nối lưu thẳng Thư viện ảnh (`HynmNative`):** Lưu ảnh PNG vào `Pictures/hynmsnap` và Video Recap vào `Movies/hynmsnap` qua `MediaStore` (không cần cấp quyền bộ nhớ trên Android 10–15).
- **Hỗ trợ đầy đủ Camera & chọn nhiều ảnh từ Thư viện** qua `WebChromeClient`.
- **Tự động build & phát hành APK:** GitHub Actions workflow `.github/workflows/build-android-apk.yml` tự build, ký phát hành và đăng `hynmsnap.apk` lên GitHub Releases (`latest-apk`).
