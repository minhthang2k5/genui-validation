# Self-Assessment Report

<!-- BẢN NHÁP: Điền MSSV, điểm tự chấm trung thực và cập nhật đầy đủ bằng chứng (file, mục trong REPORT.md, log trong results/, mốc thời gian trong video) sau khi chốt số và quay xong video. Tổng điểm ở bảng này phải khớp với số trong tên file zip. -->

- **Team:** 23120346 Trần Vũ Quang - 23120354 Trịnh Hồ Minh Thắng - 23120355 Võ Hữu Thắng
- **Repository:** https://github.com/minhthang2k5/genui-validation

| # | Criterion | Max | Claimed | Evidence |
|---|---|---:|---:|---|
| 1 | The question and the baseline | 15 | [CHỜ] | Câu hỏi có đủ đơn vị (`%`, `ms`, `KB`) ở `REPORT.md` mục 1; bảng so sánh baseline vs validate (cùng có error boundary, chỉ khác cờ `validate`) và danh sách yếu tố giữ cố định ở `REPORT.md` mục 2 & `CONTRACT.md`. |
| 2 | The measurement re-runs | 30 | [CHỜ] | Hướng dẫn từng bước ở `README.md`; lệnh `npm run measure` chạy 10 process độc lập trên 300 file `recordings/`; log thô ở `results/run-01.json`..`run-10.json` và `results/summary.json`; `npm run check-numbers` xác nhận khớp 100% với `REPORT.md`. |
| 3 | Findings and recommendation | 20 | [CHỜ] | Kết quả kèm median, min–max, 95% CI và phân rã nguyên nhân ở `REPORT.md` mục 3; khuyến nghị & khi nào không nên dùng ở mục 4; giới hạn phép đo ở mục 5. |
| 4 | The talk | 15 | [CHỜ] | Link video trong `TALK.md` (thời lượng [CHỜ: MM:SS] ≤ 8 phút); cả 3 thành viên cùng trình bày: mở đầu câu hỏi (`0:00`), chạy `npm run measure` & log (`[CHỜ]`), số chính & cái giá (`[CHỜ]`), khuyến nghị (`[CHỜ]`); `slides.pdf`. |
| 5 | Sources and facts | 10 | [CHỜ] | Mọi phiên bản thư viện, ngày phát hành và tính năng trích dẫn tài liệu chính thức kèm ngày đọc ở `REPORT.md` mục 6. |
| 6 | AI-LOG.md | 10 | [CHỜ] | `AI-LOG.md` liệt kê công cụ theo từng phần và các mục `Changed` / `Rejected` thực tế, kèm lỗi AI cụ thể và cách nhóm phát hiện. |
| | **Total** | **100** | **[CHỜ]** | |

## What we did not manage

- [CHỜ: Liệt kê trung thực những phần nhóm chưa làm được, ví dụ: không đo được streaming theo từng chunk thật do Codex CLI trả về theo khối; chưa đo thêm model thứ hai; jsdom không đo được layout/paint trong trình duyệt thật.]
