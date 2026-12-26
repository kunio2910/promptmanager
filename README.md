# Prompt Manager

Không gian lưu, tìm kiếm và tái sử dụng prompt AI theo cấu trúc. Giao diện thư viện ưu tiên hình minh hoạ, ghi chú và nhãn để mỗi ý tưởng dễ nhận ra khi cần dùng lại.

## Chức năng

- Nhập và tạo prompt theo 8 nhóm: Subject, Clothing, Weapon/Prop, Environment, Camera, Lighting, Style và Quality; thêm tên, nhãn và chú thích riêng cho mỗi prompt.
- Gắn ảnh minh hoạ bằng URL hoặc tải ảnh từ thiết bị (tối đa 750 KB), xem ảnh ngay trên thẻ thư viện và bảng chi tiết.
- Xem trước và chỉnh sửa nội dung prompt; sao chép prompt hoặc JSON, xuất/nhập JSON.
- Tìm kiếm theo tên, nội dung, phong cách, ghi chú và nhãn; lọc theo nhóm/yêu thích, sắp xếp, chỉnh sửa, nhân bản và xoá prompt.
- Lưu tạm thay đổi trong trình duyệt để không mất bản nháp khi tải lại trang. Nút **Lưu lên Sheet** đồng bộ thư viện lên Google Sheet; tải lại từ Sheet sẽ hỏi trước khi ghi đè thay đổi chưa đồng bộ.
- Bốn mẫu khởi đầu có minh hoạ giúp tạo prompt khi thư viện còn trống. Mẫu chưa được tính là prompt đã lưu.
- Quản lý tùy chọn và trường thông tin trong phần Cài đặt.

## Phát triển cục bộ

```bash
npm ci
npm run dev
```

## GitHub Pages

Mỗi lần push lên nhánh `main`, GitHub Actions sẽ build bản static và deploy tại:

<https://kunio2910.github.io/promptmanager/>
