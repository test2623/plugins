# plugins

Danh mục plugin JavaScript. Bản ban đầu ngày **09/12/2026**

## Danh mục JSON

| Phạm vi | Tệp |
|---|---|
| Toàn bộ plugin hiện có | [plugins.json](plugins.json) |
| Nhóm movie | [plugins.movie.json](plugins.movie.json) |
| Nhóm xfile | [plugins.xfile.json](plugins.xfile.json) |

Mỗi danh mục có cấu trúc:

```json
{
  "version": 1,
  "plugins": [
    {
      "id": "plugin_id",
      "name": "Plugin name",
      "version": "1.0.0",
      "scriptUrl": "https://example.com/plugin.js"
    }
  ]
}
```

Cổng JSON toàn bộ: https://raw.githubusercontent.com/test2623/plugins/refs/heads/main/plugins.json

Để lấy cổng JSON của từng nhóm, mở tệp danh mục trên GitHub và chọn **Raw**. Dùng URL raw đó trong ứng dụng hỗ trợ giao diện plugin tương ứng. Các tệp được công khai trong kho này có thể tải không cần đăng nhập GitHub.

## Cấu trúc kho

- `plugins/movie/`: các script thuộc nhóm movie.
- `plugins/xfile/`: các script thuộc nhóm xfile.
- `INVENTORY.json`: danh sách file, dung lượng và SHA-256 của bản công khai.
- `SHA256SUMS.txt`: mã kiểm tra từng file.
- `REDACTIONS.json`: thông tin về các bản đã bỏ chuỗi xác thực nhúng sẵn.

Tên file, định danh và phiên bản trong mã được giữ để nhận diện plugin. Mục `scriptUrl` trong danh mục trỏ đến file tương ứng trong kho này.

## Các bản cần cấu hình

Các bản được lọc chuỗi xác thực có `requiresConfiguration: true` và thông báo trong trường `info`. Số lượng hiện tại xem trong [REDACTIONS.json](REDACTIONS.json); không cố định theo bản khởi tạo kho.

Xem [REDACTIONS.json](REDACTIONS.json) để biết danh sách cụ thể. Tệp này không chứa giá trị xác thực gốc. Một số chức năng có thể cần người dùng tự cấu hình thông tin được cấp phép.

## Cập nhật danh mục ổn định

Tool Windows từ bản 1.3 và GitHub Actions dùng cùng mã `scripts/catalog-engine.cjs` để tạo danh mục. Metadata lấy tĩnh từ `getManifest` của JS, không thực thi plugin. Thông tin từ kho nguồn chỉ dùng bổ sung khi thêm plugin mới mà metadata trong JS chưa đọc tĩnh được.

- So SHA256 từng JS với `INVENTORY.json`; giữ nguyên mục danh mục của JS không đổi.
- Khi một JS đổi, cập nhật đúng mục đó. Nếu chỉ sửa code mà metadata không đổi, các danh mục plugin giữ nguyên.
- Thêm/xóa JS cập nhật danh mục của nhóm liên quan; nhóm còn lại giữ nguyên byte.
- Không thêm thời gian quét hiện tại vào các tệp quản lý. Chạy lại khi dữ liệu không đổi không tạo commit mới.
- Tool dùng danh mục tại HEAD GitHub làm bản đối chiếu trước khi xuất bản, để giữ các mục không liên quan.
- Actions vẫn chạy khi JS thay đổi nhưng chỉ commit khi còn khác biệt thực tế; tool đã tạo đúng danh mục thì Actions không ghi tiếp.

Kiểm thử bằng `npm test`; tạo danh mục bằng `npm run catalog`.

## Phạm vi sử dụng

Kho chỉ chứa mã plugin và metadata; không bao gồm phim, ảnh nội dung, model AI, bộ âm thanh hoặc dữ liệu tài khoản người dùng.

Plugin có thể phụ thuộc runtime, bridge, website hoặc API riêng. Việc tải được script không đồng nghĩa mọi chức năng đều hoạt động. Chưa kiểm thử toàn bộ nguồn nội dung.

## Tác giả và giấy phép

Mã thuộc các tác giả tương ứng. Kho này không tự gán giấy phép mới cho mã bên thứ ba; các thông tin tác giả còn trong mã nguồn được giữ nguyên.

