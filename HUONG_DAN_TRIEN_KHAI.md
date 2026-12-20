# Hướng dẫn cập nhật Web App Dinh Dưỡng Khoa Học v5.4 (An toàn dữ liệu tuyệt đối)

## Cam kết bảo toàn dữ liệu khi cập nhật / bảo trì
- Toàn bộ danh sách học viên nằm riêng trên các tab Google Sheet (`DangKy_DinhDuongKhoaHoc`, `HoSo_HocVien`, `KetQua_Thi`, `TuongTac_HocVien`, `BinhLuan_HocVien`). Việc cập nhật mã nguồn Apps Script hoặc GitHub Pages **tuyệt đối không xóa dữ liệu cũ**.
- **Nên bấm sao lưu 1 chạm trước khi cập nhật:** Trên Google Sheet chọn menu **Trợ Lý Dinh Dưỡng → Sao lưu dữ liệu học viên ngay (Drive)**.
- **Hàng đợi chống mất dữ liệu (Offline/Maintenance Queue):** Trong thời gian bảo trì hoặc mạng chập chờn, mọi lượt đăng ký của học viên sẽ tự động lưu an toàn vào bộ nhớ trình duyệt (`localStorage`) và tự đồng bộ lên Google Sheet ngay khi hệ thống hoạt động trở lại.

## Bước 1: Cập nhật Backend Apps Script v5.4
1. Mở Google Sheet `DINH DƯỠNG KHOA HỌC` → **Tiện ích mở rộng → Apps Script**.
2. Thay toàn bộ mã trong `Mã.gs` bằng nội dung tệp `Backend_DinhDuongKhoaHoc_v5.4.gs` → nhấn `Ctrl + S`.
3. Chọn **Triển khai → Quản lý các bản triển khai → biểu tượng Cây bút → Phiên bản mới → Triển khai** (giữ nguyên URL cũ).
4. (Khuyên dùng) Vào mục **Trình kích hoạt (Triggers)** trong Apps Script → Thêm trình kích hoạt cho hàm `autoBackupDaily` chạy **Hằng ngày** để tự động sao lưu Google Sheet lên thư mục `SaoLuu_DuLieu_TuDong` trên Google Drive.

## Bước 2: Cập nhật GitHub Pages (Frontend v5.4)
1. Giải nén `GEMS_LIMES_DinhDuongKhoaHoc_WebApp_v5.4_GitHub_Public.zip`.
2. Tải đè các tệp (`index.html`, `config.js`, `HUONG_DAN_TRIEN_KHAI.md`) lên repository GitHub.
3. Nhấn `Ctrl + F5` để sử dụng ngay phiên bản v5.4.
