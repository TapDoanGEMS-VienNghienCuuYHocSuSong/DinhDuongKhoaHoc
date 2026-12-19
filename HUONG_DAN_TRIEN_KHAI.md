# Hướng dẫn cập nhật Web App Dinh Dưỡng Khoa Học (v2.0)

## Bước 1: Kiểm tra quyền chia sẻ thư mục ảnh trên Google Drive
- Mở thư mục dự án trên Google Drive (chứa 3 file: `banner_chuong_trinh.jpg`, `avatar_giang_vien.jpg`, `logo_vien_limes.png`).
- Nhấn chuột phải vào thư mục -> **Chia sẻ (Share)** -> đổi Quyền truy cập chung sang **Bất kỳ ai có đường liên kết (Anyone with the link) -> Người xem (Viewer)** để trình duyệt hiển thị hình ảnh mượt mà.

## Bước 2: Cập nhật Backend Apps Script v2.0
1. Mở Google Sheet `DINH DƯỠNG KHOA HỌC` -> **Tiện ích mở rộng -> Apps Script**.
2. Thay toàn bộ mã nguồn bằng file `Backend_DinhDuongKhoaHoc.gs` (v2.0).
3. Chọn **Triển khai -> Quản lý các bản triển khai -> biểu tượng Cây bút -> Phiên bản mới -> Triển khai** (giữ nguyên URL cũ, không cần đổi lại nếu đã điền vào `config.js`).

## Bước 3: Cập nhật `config.js` & Đẩy lên GitHub Pages
1. Đảm bảo `window.GEMS_YEP_API_URL` trong `config.js` đang trỏ tới Web App URL của bạn.
2. Ghi đè các file (`index.html`, `404.html`, `config.js`, `data/public_snapshot.json`, `.github/workflows/sync-gems-data.yml`) lên repository GitHub.
3. Chờ 1–2 phút và nhấn `Ctrl + F5` để xem giao diện mới.
