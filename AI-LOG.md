# AI-LOG.md

Nhóm: [CHỜ: MSSV1 - MSSV2 - MSSV3]. Chủ đề B3, Generative UI.

Nhóm dùng AI nhiều trong bài này. Mỗi mục ghi AI làm gì, sai ở đâu và cái gì phát hiện ra chỗ sai.

| Phần | Người phụ trách | Công cụ |
|---|---|---|
| Đo đạc: `oracle.ts`, `measure*.ts`, `stats.ts`, `check-numbers.ts` | A: [CHỜ: tên] | [CHỜ] |
| Giao diện: component, `schema.ts`, `render*.tsx`, `demo/`, slide, video | B: [CHỜ: tên] | [CHỜ] |
| Dữ liệu và báo cáo: `prompts/`, `parse.ts`, `record.ts`, `recordings/`, `REPORT.md` | C: [CHỜ: tên] | Claude Code |

**Dữ liệu gửi ra ngoài.** Thí nghiệm gọi GPT-6 Luna qua Codex CLI bằng tài khoản ChatGPT của C. Chỉ có `prompts/system.md` và 100 câu trong `prompts/prompts.json` được chúng tôi gửi đi. Đó là các yêu cầu giả định do AI soạn, không có dữ liệu người dùng thật hay API key. Lệnh đo chỉ phát lại file đã lưu, không gửi gì ra ngoài.

---

## Phần của C

## 2026-12-22 — câu hỏi và định nghĩa "vỡ"
Tool: Claude Code.
Asked for: kế hoạch đo xem Zod và component dự phòng có đáng thêm không.
Kept: hai bản dùng chung code, chỉ khác một cờ; phát lại response đã lưu; chạy 10 lần.
Changed: ban đầu AI gợi ý tính "vỡ" cả khi component thiếu trường bắt buộc. Làm vậy gần như lấy schema tự chấm chính nó, nên bản có Zod thắng theo định nghĩa. Chỗ này lộ ra khi AI rà lại lúc viết kế hoạch. Đã đổi sang bộ chấm riêng chỉ nhìn DOM, và thêm số đo "component dùng được bị thay nhầm".
Rejected: câu hỏi cũ chỉ đo tỉ lệ vỡ, vì có component dự phòng thì tỉ lệ này gần như chắc chắn giảm.

## 2026-12-22 — chọn model để tạo response
Tool: Claude Code.
Asked for: so sánh Qwen chạy local với GPT-6 Luna qua Codex.
Kept: chọn model trước khi ghi và không đổi theo tỉ lệ vỡ; không ép output theo JSON Schema.
Changed: model từ `qwen2.5:3b` sang `gpt-6-luna`.
Rejected: lời khuyên giữ Qwen của AI. AI cảnh báo Luna có thể sai rất ít nên kết quả sẽ mỏng, và điều đó đã xảy ra: 0 component sai trên 1585. Chúng tôi vẫn chọn Luna vì máy của cả nhóm yếu (máy C có 8 GB RAM), sợ không chạy nổi model local. AI tính là vẫn chạy được, nhưng nhóm chưa chạy thử Qwen để kiểm chứng.

## 2026-12-22 — contract, kiểu dữ liệu và fixture dùng chung
Tool: Claude Code.
Asked for: `CONTRACT.md`, `src/types.ts` và 6 fixture, để ba người làm song song.
Kept: toàn bộ. Đã chạy kiểm tra kiểu và 26 test, cả trên bản clone mới.
Changed: không có.
Rejected: không có.

## 2026-12-27 — prompt, parser và ghi 300 response
Tool: Claude Code viết code và prompt; GPT-6 Luna qua Codex CLI tạo response.
Asked for: 100 yêu cầu tiếng Việt, prompt hệ thống, `src/parse.ts`, `scripts/record.ts`, rồi ghi 300 response.
Kept: cả 100 câu và prompt hệ thống, commit (`dc22703`) trước khi ghi. 5 JSON hỏng được giữ nguyên, và đã đọc lại bằng `JSON.parse` có sẵn để chắc lỗi không phải do parser của nhóm.
Changed: không sửa prompt hay response nào sau khi thấy kết quả.
Rejected: ý ghi thêm Qwen làm nhóm thứ hai, do AI đề xuất rồi chính AI khuyên bỏ vì còn 3 ngày. Vì vậy "chỉ một model" được ghi vào phần giới hạn.

## 2026-12-28 — review code của A và B trước khi merge
Tool: Claude Code.
Asked for: chạy thử và tìm lỗi trong hai nhánh `a-measure` và `b-ui`.
Kept: các lỗi AI tìm ra, gửi thành nhận xét trên PR 1 và PR 2 để A và B tự sửa. Ba lỗi lớn nhất: lệnh đo báo sai khoảng 50% response vỡ vì xóa DOM ngay dưới React root đang dùng lại; độ trễ và bundle đo trên bản React development; nhãn trên trang demo luôn báo trống vì đếm trước khi React vẽ xong.
Changed: không áp dụng ở bước này, A và B sửa trong commit `9714bbd` và `8826e21`.
Rejected: không có.

## 2026-12-28 — làm nóng trước khi đo và chạy chính thức
Tool: Claude Code.
Asked for: kiểm tra lại code đo sau khi merge, rồi chạy chính thức 10 lần trên máy của C.
Kept: kết quả của đúng một lần chạy chính thức (`dcdf181`), không chạy lại để chọn số.
Changed: bước làm nóng cũ chỉ chạy 30 response cho từng bản. Khi chạy thử, bản nào chạy trước cũng chậm hơn, tức là đang đo thứ tự chứ không đo Zod. Đã đổi sang chạy trọn cả hai bản một lần rồi mới bấm giờ (`789a03f`), trước lần chạy chính thức.
Rejected: không có.

## 2026-12-28 — REPORT.md và `check-numbers`
Tool: Claude Code.
Asked for: viết nháp REPORT, điền số từ `results/`.
Kept: phần lớn câu chữ, kể cả kết luận Zod không bắt được lỗi nào trong tập này.
Changed: `check-numbers` bắt nhầm dòng câu hỏi ở mục 1 thay vì dòng kết quả "bị thay nhầm". Lộ ra khi chạy trên REPORT đã điền số. Sau khi sửa, thử cố tình đổi sai một con số thì lệnh báo lỗi đúng.
Rejected: không có.

## 2026-12-28 — chấm tay 50 response
Tool: không dùng AI để chấm. C và B tự xem và chấm riêng; Claude Code chỉ chọn mẫu theo hàm băm, mở trang demo và tính tỉ lệ khớp.
Kết quả: cả hai khớp bộ chấm 50/50, nhưng mẫu chỉ có 1 response vỡ. Mắt người thấy thứ bộ chấm không thấy: 7/50 response có nhãn biểu đồ dính hoặc chồng nhau. Đã ghi vào phần giới hạn của REPORT.

## 2026-12-29 — kiểm tra slide và kịch bản video
Tool: Claude Code.
Asked for: đối chiếu slide của B với REPORT, rồi sửa hai chỗ.
Kept: các số đo trên slide, vì khớp với REPORT.
Changed: đưa slide khuyến nghị xuống cuối, vì đề yêu cầu video kết thúc bằng khuyến nghị.
Rejected: câu "Bundle overhead và latency overhead gần như bằng 0" về component dự phòng. Nhóm không đo bản chỉ có dự phòng mà không có Zod, nên thay bằng "chưa đo".

---

## Phần của A

<!-- A tự điền, mỗi việc có AI làm một mục. Chỉ ghi chuyện có thật. Gợi ý: lỗi báo sai khoảng 50% response vỡ, lỗi đo trên React development. -->

## [CHỜ: ngày] — [CHỜ: việc đang làm]
Tool: [CHỜ]
Asked for: [CHỜ]
Kept: [CHỜ]
Changed: [CHỜ]
Rejected: [CHỜ]

---

## Phần của B

<!-- B tự điền, mỗi việc có AI làm một mục. Chỉ ghi chuyện có thật. Gợi ý: component và schema, lỗi nhãn demo luôn báo trống, slide và TALK.md. -->

## [CHỜ: ngày] — [CHỜ: việc đang làm]
Tool: [CHỜ]
Asked for: [CHỜ]
Kept: [CHỜ]
Changed: [CHỜ]
Rejected: [CHỜ]
