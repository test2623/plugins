# plugins

Danh mục plugin JavaScript. Bản ban đầu ngày **09/12/2026** có **194 plugin**:

- **108** mục trong nhóm `movie`.
- **86** mục trong nhóm `xfile`.

## Danh mục JSON

| Phạm vi | Tệp |
|---|---|
| Toàn bộ 194 plugin | [plugins.json](plugins.json) |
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

**18 plugin** đã được loại bỏ giá trị cookie, token hoặc chuỗi ký/xác thực nhúng sẵn trước khi công khai. Các mục này có `requiresConfiguration: true` và thông báo trong trường `info`.

Xem [REDACTIONS.json](REDACTIONS.json) để biết danh sách cụ thể. Tệp này không chứa giá trị xác thực gốc. Một số chức năng có thể cần người dùng tự cấu hình thông tin được cấp phép.

## Phạm vi sử dụng

Kho chỉ chứa mã plugin và metadata; không bao gồm phim, ảnh nội dung, model AI, bộ âm thanh hoặc dữ liệu tài khoản người dùng.

Plugin có thể phụ thuộc runtime, bridge, website hoặc API riêng. Việc tải được script không đồng nghĩa mọi chức năng đều hoạt động. Chưa kiểm thử toàn bộ nguồn nội dung.

Toàn bộ 194 script đã qua kiểm tra cú pháp mà không thực thi mã tải về. Mã kiểm tra trong inventory áp dụng cho bản công khai sau xử lý; các file văn bản dùng xuống dòng LF.

## Tác giả và giấy phép

Mã thuộc các tác giả tương ứng. Kho này không tự gán giấy phép mới cho mã bên thứ ba; các thông tin tác giả còn trong mã nguồn được giữ nguyên.

## Tự động cập nhật

Thêm hoặc xoá file `.js` trong `plugins/movie/` hoặc `plugins/xfile/`, rồi commit lên nhánh `main`. GitHub Actions tự tạo lại `plugins.json`, `plugins.movie.json`, `plugins.xfile.json`, inventory và checksum; sau đó commit kết quả bằng tài khoản bot. Sửa metadata trong JS cũng được cập nhật.

Bộ tạo đọc `getManifest()` bằng phân tích tĩnh, không thực thi plugin. Các trường tĩnh như `id`, `name`, `version` được ưu tiên; trường không đọc được giữ giá trị hiện có. Plugin mới không có metadata tĩnh dùng tên file làm ID và tên, phiên bản `1.0.0`. Mỗi plugin phải có ID duy nhất. File sai cú pháp hoặc ID trùng sẽ làm workflow thất bại và giữ nguyên danh mục trước đó.

Xem tiến trình trong tab **Actions → Update plugin catalogs**. Có thể chọn **Run workflow** để cập nhật thủ công. Không cần nhập API key hay tạo token riêng. Danh mục phản ánh thay đổi sau khi workflow chạy thành công.

Chạy tại máy: `npm ci --ignore-scripts`, rồi `npm run catalog`. Trạng thái cần cấu hình của các plugin hiện có được giữ lại; không tự loại bỏ thông tin xác thực trong JS mới tải lên.
