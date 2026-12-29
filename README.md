# Promptspace

[Mở Promptspace](https://kunio2910.github.io/promptmanager/) để lưu, tìm và dùng lại prompt AI theo chủ đề bất kỳ.

## Lưu và dùng lại prompt

1. Chọn **Tạo prompt**, dán nội dung rồi nhấn **Lưu prompt** hoặc `Ctrl+Enter` (`⌘+Enter` trên Mac). Nếu bỏ trống tên, ứng dụng lấy dòng đầu làm tên.
2. Có thể thêm chủ đề mới, nhãn cách nhau bằng dấu phẩy, ghi chú và ảnh minh họa từ URL hoặc thiết bị (JPG, PNG, WebP). Bạn cũng có thể dán ảnh bằng `Ctrl+V` hoặc `⌘+V`. **Trình tạo prompt hình ảnh** là tùy chọn.
3. Ô **Negative Prompt** lưu riêng các chi tiết cần loại trừ khỏi kết quả. Mở prompt để xem hoặc sao chép riêng phần này.
4. Để dùng lại cùng một mẫu, thử viết `Giải thích {{khái niệm}} cho {{đối tượng}}`. Mở prompt, điền các ô rồi chọn **Sao chép**. Bản gốc vẫn giữ các biến.

Dùng `Ctrl+K` hoặc `⌘+K` để tìm kiếm tiếng Việt có hoặc không dấu. Bạn có thể lọc theo chủ đề, nhãn và mục yêu thích, chuyển giữa lưới và danh sách, nhân bản prompt, hoặc xóa trực tiếp từ thẻ. Đổi tên chủ đề thành tên đã có để gộp hai nhóm. Xóa chủ đề sẽ chuyển các prompt sang **Chưa phân loại**.

**Kho mẫu** tách biệt với thư viện cá nhân. Dùng dấu **+** cạnh danh sách chủ đề để thêm chủ đề mẫu, rồi chọn chủ đề đó và nhấn **Tạo prompt** để lưu mẫu vào đúng nhóm. Bạn có thể sửa, xóa prompt mẫu và xuất hoặc nhập danh mục mẫu qua tệp sao lưu JSON. Chọn **Lưu vào thư viện** để tạo bản riêng trong thư viện cá nhân.

## Sao lưu và đồng bộ

Thư viện được lưu trong trình duyệt trên thiết bị hiện tại (IndexedDB). Khi tải lại trang, ứng dụng mở lại bản nháp đã lưu. Chọn **Hủy** sẽ bỏ bản nháp.

Trong **Dữ liệu và đồng bộ** có hai cách chuyển dữ liệu.

- **Xuất thư viện** tạo tệp JSON gồm các prompt cá nhân, chủ đề, nhãn, ghi chú, ảnh và prompt mẫu tự tạo. **Nhập JSON** gộp các mục vào dữ liệu hiện có, bỏ qua các mục trùng. Nên xuất tệp trước khi xóa dữ liệu trình duyệt hoặc đổi thiết bị.
- **Google Sheets** dùng bảng tính chung. Với người đã kết nối ở phiên bản cũ, ứng dụng thử khôi phục cài đặt hình ảnh và chỉ tải thư viện khi chưa có prompt hoặc thay đổi cục bộ. Sau khi bạn xác nhận, **Tải từ Sheet** thay thế prompt và cài đặt hình ảnh trên thiết bị. **Lưu lên Sheet** gửi cả ảnh, ghi chú và cài đặt hình ảnh, thay thế dữ liệu trên bảng tính. Hãy sao lưu trước và chỉ gửi nội dung bạn muốn chia sẻ.

## Phát triển và triển khai

Dùng Node.js từ 22.13.0 trở lên.

```bash
npm ci
npm run dev
```

Chạy `GITHUB_PAGES=true npm run build:pages` để tạo bản tĩnh trong `dist-pages/` với đường dẫn gốc `/promptmanager/`. Khi đẩy thay đổi mã nguồn lên `main`, GitHub Actions tạo và cập nhật bản tĩnh ở thư mục gốc của repo cho GitHub Pages.
