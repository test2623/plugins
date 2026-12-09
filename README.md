# VAX plugin snapshot

Snapshot ngày 09/12/2026: **194 plugin**, gồm **108** từ nguồn movie và **86** từ nguồn xfile.

## Cổng JSON

- Toàn bộ: https://raw.githubusercontent.com/taigametaiwan/vax-plugins/refs/heads/main/plugins.json
- Nhóm movie: https://raw.githubusercontent.com/taigametaiwan/vax-plugins/refs/heads/main/plugins.movie.json
- Nhóm xfile: https://raw.githubusercontent.com/taigametaiwan/vax-plugins/refs/heads/main/plugins.xfile.json

Trong VAX, mở quản lý nguồn plugin, thêm một trong các URL trên rồi tải lại Kho Plugin. Đây là định dạng danh mục plugin VAX, không phải manifest addon Stremio.

## Nội dung

Mỗi mục khai báo id, name, version và scriptUrl trỏ đến file trong chính kho GitHub này. Các file JavaScript nằm dưới plugins/movie và plugins/xfile. Không cần header riêng của kho nguồn để tải những file được công khai tại đây.

## Những bản đã loại bỏ thông tin xác thực

Có **18 plugin** được chỉnh ở bản công khai để bỏ cookie, token hoặc chuỗi ký/xác thực nhúng sẵn. Chúng có requiresConfiguration=true và thông báo trong trường info. Xem REDACTIONS.json để biết tên plugin và trường đã loại bỏ; không chứa giá trị gốc. Một số chức năng của các plugin này có thể cần tự cấu hình thông tin được cấp phép.

- plugins/movie/4kmovie.js
- plugins/movie/dexter.js
- plugins/movie/sieutamphim.js
- plugins/movie/hdvnn.js
- plugins/movie/hoathinh3.js
- plugins/movie/vaxtv.js
- plugins/movie/thieunhi.js
- plugins/movie/tvlive.js
- plugins/movie/film5.js
- plugins/movie/vaxlive.js
- plugins/movie/freereels.js
- plugins/movie/saigonphim.js
- plugins/movie/fluxtv.js
- plugins/movie/supermv.js
- plugins/movie/cityphim.js
- plugins/movie/novahd.js
- plugins/movie/4kav.js
- plugins/xfile/lovecutes.js

Không đưa cookie, tài khoản, token runtime, thông tin nhận diện engine VAX hay bản ZIP gốc vào kho. Những script không thuộc diện chỉnh sửa được giữ nguyên nội dung snapshot.

## Phạm vi

Đây là bản lưu mã plugin, không bao gồm phim, ảnh nội dung, model AI hoặc bộ âm thanh. Plugin còn phụ thuộc engine/bridge của VAX và các nguồn bên ngoài; chưa kiểm thử mọi chức năng. Việc tải được script không chứng minh tất cả nguồn đang hoạt động.

Nguồn snapshot: danh mục được cung cấp qua https://vkey.vn/movie và https://vkey.vn/xfile. Tên và tác giả trong manifest được giữ khi đọc được bằng phân tích tĩnh. Mã thuộc các tác giả tương ứng; kho này không tự gán một giấy phép mới cho mã bên thứ ba.

Các file JSON đã được kiểm tra số lượng, id duy nhất và đường dẫn; toàn bộ 194 script được phân tích cú pháp mà không thực thi. SHA256SUMS.txt và INVENTORY.json mô tả bản public sau xử lý.
