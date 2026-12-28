# Chấm tay

Mục đích: xem bộ chấm tự động (`src/oracle.ts`) có đúng với mắt người không.

**Chọn mẫu:** xếp 300 mã response theo SHA-256 của `labels-v1:<mã>`, lấy 50 mã đầu. Quy tắc này không nhìn vào nội dung response.

**Cách chấm:** xem bản **baseline** trong trình duyệt thật (`npm run demo`, mở trang với `?label=1` để ẩn đáp án), điền cột `broken`:

- `1`: có phần bị lỗi, trống, hiện `undefined`, `NaN`, `[object Object]`, hoặc thiếu phần cần có (nút không chữ, bảng không dòng, ô nhập không nhãn, biểu đồ không điểm).
- `0`: mọi phần đều hiển thị được. Nội dung sai hay thiết kế xấu vẫn là `0`.

Lỗi chỉ nhìn bằng mắt mới thấy (chữ tràn, đè nhau) thì để `0` và ghi vào `note`.

B điền `b.csv`, C điền `c.csv`. Chấm riêng, không xem kết quả của nhau hay của máy cho tới khi cả hai xong.
