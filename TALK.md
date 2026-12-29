# Kịch bản video thuyết trình (TALK.md)

- **Chủ đề:** Generative UI: kiểm tra schema trước khi vẽ có đáng không?
- **Repository:** https://github.com/minhthang2k5/genui-validation
- **Slide đi kèm:** `slides.pdf` (9 trang)
- **Thời lượng mục tiêu:** ~7 phút (tối đa 8 phút)
- **Video:** https://www.youtube.com/watch?v=8aP8qVExkLg (7 phút 50 giây, YouTube không công khai, ai có link đều xem được)

---

## Bảng phân chia mốc thời gian

| Mốc thời gian | Người trình bày | Slide | Nội dung chính |
|---|---|---|---|
| `0:00 – 0:45` | Võ Hữu Thắng | Slide 1 – 2 | Câu hỏi nghiên cứu, ví dụ giao diện vỡ thật (`p082-1`) trên `npm run demo` |
| `0:45 – 2:15` | Võ Hữu Thắng | Slide 3 – 4 | Hai phiên bản đối chứng công bằng, định nghĩa "vỡ" độc lập & kiểm chứng 50 mẫu |
| `2:15 – 4:00` | Trần Vũ Quang | Slide 5 | Chạy trực tiếp `npm run measure`, mở log `results/summary.json` & `npm run check-numbers` |
| `4:00 – 5:30` | Trần Vũ Quang | Slide 6 – 7 | Kết quả chính (có đơn vị, min–max, 95% CI), cái giá & phân rã nguyên nhân lỗi |
| `5:30 – 7:00` | Trịnh Hồ Minh Thắng | Slide 8 – 9 | Các giới hạn của phép đo, rồi kết bằng khuyến nghị & khi nào không nên dùng Zod |

---

## Kịch bản chi tiết từng đoạn

### Phần 1: Câu hỏi, Demo thực tế & Thiết kế thí nghiệm (`0:00 – 2:15` — Võ Hữu Thắng)

#### `0:00 – 0:45` · Slide 1–2 + Demo trực tiếp (`npm run demo`)
- **Màn hình:** Slide 1 → Slide 2 → chuyển nhanh sang cửa sổ trình duyệt chạy `npm run demo` đang mở mẫu **`p082-1`** (có thể lướt thêm fixture `02-missing-rows` hoặc `03-number-as-string` trong 5 giây để minh họa khái niệm "bị thay nhầm").
- **Lời nói gợi ý:**
  > Chào thầy và các bạn. Khi làm Generative UI — để LLM trả giao diện dưới dạng JSON rồi vẽ bằng React — câu hỏi thực tế hay gặp nhất là: có nên thêm bước kiểm tra schema bằng Zod trước khi render không?
  >
  > Trên màn hình là một phản hồi thật từ mô hình (`p082-1`): chỉ vì thiếu đúng một tên trường `"value":` trong biểu đồ, bên trái (vẽ thẳng bằng React) trắng trơn không hiện gì, còn bên phải hiện khung dự phòng báo cho người dùng biết có lỗi.
  >
  > Câu hỏi đo lường của nhóm là: trên tập cố định 300 phản hồi LLM thật, thêm kiểm tra Zod và khung dự phòng giảm được bao nhiêu phần trăm response vỡ, và cái giá phải trả về tỉ lệ component dùng được bị thay nhầm (%), độ trễ p95 (ms/response) và dung lượng JS gzip (KB) là bao nhiêu?

#### `0:45 – 2:15` · Slide 3–4
- **Màn hình:** Slide 3 (đường ống & bảng Giống/Khác) → Slide 4 (4 dấu hiệu vỡ & kiểm chứng 50 mẫu).
- **Lời nói gợi ý:**
  > Để so sánh công bằng, cả hai phiên bản dùng chung 100% mã nguồn: cùng 300 phản hồi lưu sẵn, cùng một bộ phân tích JSON, cùng 8 loại component React (Text, Button, Card, Table, List, Form, Chart SVG, Alert), và **cả hai bản đều bọc Error Boundary quanh từng component** để một lỗi nhỏ không làm sập toàn trang. Điểm khác duy nhất là cờ `validate` bật hay tắt bước kiểm tra Zod và khung dự phòng.
  >
  > Một điểm quan trọng là nhóm **không dùng chính Zod để chấm lỗi**, vì như vậy bản có Zod sẽ luôn thắng theo định nghĩa. Bộ chấm độc lập chỉ quan sát DOM sau khi vẽ và tính là vỡ nếu xảy ra 1 trong 4 dấu hiệu: Error Boundary bắt lỗi, không vẽ ra gì, hiện chữ `undefined`/`NaN`/`[object Object]`, hoặc thiếu phần tử bắt buộc nhìn thấy được. Khung dự phòng không tính là vỡ nhưng được đếm riêng; đồng thời chúng tôi đo tỉ lệ **bị thay nhầm** — tức component bên Baseline vẽ ổn nhưng Zod lại từ chối.
  >
  > Để kiểm chứng bộ chấm đo đúng thực tế, hai thành viên đã chấm tay độc lập 50 mẫu ngẫu nhiên trên trình duyệt thật ở chế độ ẩn đáp án: cả hai khớp 50/50 với bộ chấm và khớp nhau 50/50 (dù mẫu chỉ có 1 ca vỡ nên bằng chứng chủ yếu khẳng định bộ chấm không đánh sai trên 49 mẫu hợp lệ).

---

### Phần 2: Chạy đo thực tế & Phân tích số liệu (`2:15 – 5:30` — Trần Vũ Quang)

#### `2:15 – 4:00` · Slide 5 + Terminal trực tiếp
- **Màn hình:** Slide 5 → chuyển sang terminal chạy `npm run measure` (hoặc chạy live / tua nhanh phần chờ giữa 10 lượt nếu cần giữ tổng thời lượng ≤ 7 phút), mở `results/summary.json`, `results/breakdown.json` và chạy `npm run check-numbers`.
- **Lời nói gợi ý:**
  > Toàn bộ 300 phản hồi thật của mô hình `gpt-6-luna` (100 yêu cầu tiếng Việt × 3 lượt độc lập, không bật ép JSON Schema) đã được lưu nguyên văn kèm mã băm SHA256. Người chấm chỉ cần `git clone`, `npm ci` và `npm run measure` mà không cần API key hay trình duyệt.
  >
  > Lệnh đo chạy 10 lượt trong 10 tiến trình Node độc lập ở chế độ production, làm nóng đầy đủ hai bản trước khi bấm giờ, đảo thứ tự Baseline và Validate qua từng lượt, sau đó đóng gói production bằng Vite để đo dung lượng JS gzip tách sạch Zod ở bản Baseline. Toàn bộ log thô được lưu ở `results/run-01.json` đến `run-10.json`, tổng hợp vào `results/summary.json`, và `npm run check-numbers` xác nhận 30/30 con số trong `REPORT.md` khớp hoàn toàn với log.

#### `4:00 – 5:30` · Slide 6–7
- **Màn hình:** Slide 6 (4 KPI + bảng tổng hợp) → Slide 7 (bảng phân rã nguyên nhân & biểu đồ bundle).
- **Lời nói gợi ý:**
  > Đây là kết quả chính trên 10 lượt chạy. Tỉ lệ response vỡ giảm từ **1,67%** (khoảng tin cậy 95% từ 0,33% đến 3,67%) xuống **0%**, đổi lại tỉ lệ response hiện khung dự phòng là **1,67%**. Không có component dùng được nào bị thay nhầm: **0 trên 1.585 component (0%)**.
  >
  > Về cái giá hiệu năng: độ trễ p50 tăng từ **0,34 ms** (0,32–0,37) lên **0,36 ms** (0,34–0,36), còn p95 tăng từ **0,60 ms** (0,59–0,64) lên **0,65 ms** (0,60–0,76) — mức chênh chỉ **+0,05 ms**, gần như không cảm nhận được. Ngược lại, dung lượng JS nén gzip tăng từ **69,27 KB** lên **94,54 KB**, tức nặng thêm **25,27 KB (+36,5%)**.
  >
  > Nhưng điểm đáng chú ý nhất nằm ở bảng phân rã nguyên nhân: toàn bộ **5/300 ca vỡ** đều là **lỗi cú pháp JSON không đọc được** (4 ca thừa dấu `}`, 1 ca thiếu `"value":` ở `p082-1`). Trong 295 phản hồi đọc được JSON, cả **1.585 component** đều hợp lệ và Zod không phải chặn bất kỳ lỗi nào. Nói cách khác, thứ cứu 5 phản hồi kia là **khung dự phòng khi parser báo lỗi**, không phải Zod.

---

### Phần 3: Giới hạn & Khuyến nghị (`5:30 – 7:00` — Trịnh Hồ Minh Thắng)

#### `5:30 – 7:00` · Slide 8–9
- **Màn hình:** Slide 8 (Giới hạn & Nguồn) → Slide 9 (Khuyến nghị & Khi nào không dùng), dừng ở slide 9 để kết thúc.
- **Lời nói gợi ý:**
  > Trước khi đưa ra khuyến nghị, nhóm muốn nói rõ các giới hạn: vì không có component nào sai nên kết quả chưa đánh giá được khả năng bắt lỗi của Zod trên các mô hình nhỏ hơn; dữ liệu chỉ gồm 1 mô hình, 1 prompt hệ thống, 8 component phẳng và 100 yêu cầu do AI soạn; gọi qua Codex CLI nên không đặt được seed và không đo được streaming từng chunk; `jsdom` không tính bố cục/tô màu (thực tế khi chấm tay có 7/50 mẫu bị nhãn trục biểu đồ chồng nhẹ trên trình duyệt thật); và giao diện vẽ đúng không có nghĩa là số liệu LLM sinh ra là đúng.
  >
  > Trong phạm vi đó, khuyến nghị của nhóm rất rõ ràng: **luôn nên có khung dự phòng cho trường hợp JSON hỏng và Error Boundary cho từng component**, vì khung dự phòng xử lý được cả 5/5 ca vỡ mà không cần thêm thư viện nào (chi phí riêng của nó nhóm chưa đo tách khỏi Zod). Ngược lại, **chưa cần thêm Zod ở tầng client chỉ để chống vỡ giao diện** với mô hình có độ tuân thủ tốt như trong thí nghiệm này — vì bạn phải trả thêm 25,27 KB JS mà không bắt được lỗi nào.
  >
  > Bạn đặc biệt không nên thêm Zod ở bước này khi mô hình hiếm khi sai cấu trúc component, khi ứng dụng đòi hỏi bundle thật nhỏ, hoặc khi đã bật Structured Outputs ở phía nhà cung cấp. Với dự án riêng, hãy chạy lại phép đo này trên chính mô hình và prompt của bạn; chỉ thêm Zod khi cột *"JSON đọc được, component sai"* thực sự lớn hơn 0. Cảm ơn thầy và các bạn đã lắng nghe.
