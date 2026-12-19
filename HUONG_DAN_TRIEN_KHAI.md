# Hướng dẫn nâng cấp Web App Dinh Dưỡng Khoa Học v4.0

## Bước 1: Cập nhật Backend Apps Script v4.0
1. Mở Google Sheet `DINH DƯỠNG KHOA HỌC` -> **Tiện ích mở rộng -> Apps Script**.
2. Thay toàn bộ mã bằng `Backend_DinhDuongKhoaHoc.gs` (v4.0).
3. Chọn **Triển khai -> Quản lý các bản triển khai -> biểu tượng Chỉnh sửa -> Phiên bản mới -> Triển khai** (giữ nguyên URL cũ).
4. Hệ thống sẽ tự động tạo thêm 4 tab mới: `HoSo_HocVien`, `TuongTac_HocVien`, `BinhLuan_HocVien`, `NhatKy_NhacNho` và thư mục `Avatar_HocVien` trên Drive khi có học viên tải ảnh.
5. (Tùy chọn) Để gửi thư nhắc nhở tự động hằng tuần cho học viên bận rộn: trong Apps Script vào biểu tượng **Trình kích hoạt (Triggers)** -> Thêm trình kích hoạt cho hàm `autoSendWeeklyReminders` chạy theo tuần.

## Bước 2: Cập nhật GitHub Pages
1. Giải nén `GEMS_LIMES_DinhDuongKhoaHoc_WebApp_v4.zip`, dán lại URL Web App của bạn vào `config.js`.
2. Đẩy toàn bộ tệp (bao gồm `index.html`, `giangvien.html`, `404.html`, `config.js`, thư mục `assets/` đã có thêm `logo_bot_dinh_duong.png`, và `data/`) lên repository GitHub.
3. Nhấn `Ctrl + F5` để trải nghiệm Bảng Thi Đua ánh sáng vàng kim, Hồ sơ cộng đồng và Trợ lý Bot mới.
