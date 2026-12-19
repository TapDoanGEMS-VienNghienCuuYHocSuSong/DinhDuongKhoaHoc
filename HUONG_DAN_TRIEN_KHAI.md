# Hướng dẫn triển khai Web App Dinh Dưỡng Khoa Học (LIMES - GEMS)

## Bước 1: Thiết lập Backend Google Apps Script
1. Tạo một Google Sheet mới để lưu danh sách đăng ký chương trình **Dinh Dưỡng Khoa Học 2027**.
2. Vào **Tiện ích mở rộng (Extensions) -> Apps Script**, dán toàn bộ nội dung file `Backend_DinhDuongKhoaHoc.gs`.
3. Kiểm tra `MASTER_AMB_SHEET_ID = '1rfIixzXblB0ymQTxMtnUUJtQZg2dA5DES_rSsods8pM'` (đảm bảo tài khoản triển khai có quyền xem Sheet Đại sứ gốc).
4. Chọn **Triển khai (Deploy) -> Tùy chọn triển khai mới -> Ứng dụng web (Web app)**:
   - Thực thi dưới dạng: **Tôi (Me)**
   - Ai có quyền truy cập: **Bất kỳ ai (Anyone)**
5. Sao chép **Web App URL** sau khi triển khai.

## Bước 2: Cập nhật `config.js` & Đưa lên GitHub Pages
1. Mở `config.js` và dán Web App URL vừa sao chép vào biến `window.GEMS_YEP_API_URL`.
2. Đẩy toàn bộ thư mục (bao gồm `index.html`, `404.html`, `config.js`, `assets/`, `data/`, `.github/workflows/sync-gems-data.yml`) lên repository GitHub.
3. Trong GitHub Repo -> **Settings -> Secrets and variables -> Actions**, thêm Secret tên `GEMS_DDKH_API_URL` chứa Web App URL để GitHub Actions tự động đồng bộ `data/public_snapshot.json` mỗi 15 phút.
4. Bật **GitHub Pages** cho nhánh `main`.

## Bước 3: Kiểm tra Link Mời Đại Sứ (`01GEMS/0102DS/ref=...`)
- Mở công cụ **Tạo link mời Đại sứ** trên góc phải trang web, nhập mã (ví dụ `0102DS`) để nhận link dạng `https://<domain>/<repo>/01GEMS/0102DS/ref=invite`.
- `404.html` sẽ tự động chuyển hướng mượt mà và giữ nguyên thông tin người mời trong suốt phiên đăng ký.
