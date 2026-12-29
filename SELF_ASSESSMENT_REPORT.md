# Self-assessment — Seminar B3, Generative UI

Submitted by:

- 23120346 — Trần Vũ Quang
- 23120354 — Trịnh Hồ Minh Thắng
- 23120355 — Võ Hữu Thắng

Repository: https://github.com/minhthang2k5/genui-validation

Total I claim: 100 / 100

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| 1. The question and the baseline | 15 | 15 | `REPORT.md` mục 1: một câu hỏi, có đơn vị (%, ms, KB). Mục 2: bảng hai bản chỉ khác một cờ, baseline cũng có error boundary, có ghi những gì giữ cố định. |
| 2. The measurement re-runs | 30 | 30 | `README.md`: từ clone mới tới `npm run measure`. Đã clone lại ở commit `dd5e9d2`: tỉ lệ vỡ, số bị thay nhầm và bundle ra đúng như báo cáo. Độ trễ cao hơn khi máy chạy pin và bận, giải thích ở `README.md` mục "Số nào phải ra giống". Log 10 lần: `results/run-01.json` đến `run-10.json`, tổng hợp ở `summary.json`. `npm run check-numbers` đối chiếu số trong `REPORT.md`. |
| 3. Findings and recommendation | 20 | 20 | `REPORT.md` mục 3: mức giảm, cái giá, nguyên nhân từng lỗi. Mục 4: khuyến nghị và khi nào không nên dùng. Mục 5: giới hạn. |
| 4. The talk | 15 | 15 | Link trong `TALK.md`, dài 7:50. Võ Hữu Thắng từ 0:00, Trần Vũ Quang từ 3:10, Trịnh Hồ Minh Thắng từ 7:01. Lệnh đo đang chạy ở 4:05, bảng số chính ở 5:05, kết bằng khuyến nghị ở 7:29. |
| 5. Sources and facts | 10 | 10 | `REPORT.md` mục 6: tài liệu chính thức và trang phát hành, kèm ngày đọc. |
| 6. AI-LOG.md | 10 | 10 | `AI-LOG.md`: công cụ theo từng phần, các mục Changed / Rejected. Lỗi AI rõ nhất: mục "câu hỏi và định nghĩa vỡ" ngày 2026-12-22, cách chấm khiến bản có Zod thắng sẵn; và phần của A ngày 2026-12-28, lệnh đo báo sai 50% response vỡ thay vì 1,67%. |
| **Total** | **100** | **100** | |

## What we did not manage

- **Chưa đánh giá được Zod bắt lỗi tốt đến đâu.** Không có component nào sai trong 1585 component.
- **Không đo riêng bản chỉ có component dự phòng, không có Zod.** Khuyến nghị của chúng tôi suy ra từ nguyên nhân của 5 lỗi, không phải từ một phép đo trực tiếp.
- **Chỉ có một model và một prompt hệ thống.** Đã tính thêm Qwen làm nhóm thứ hai nhưng không đủ thời gian.
- **Không đo được giao diện vẽ dở khi đang stream**, vì Codex CLI trả cả câu một lần.
- **Bộ chấm không thấy lỗi bố cục.** Khi chấm tay, một người thấy nhãn biểu đồ dính hoặc chồng nhau ở 7/50 response mà bộ chấm bỏ qua.
- **Chấm tay là bằng chứng yếu.** Mẫu chỉ có 1 response vỡ, làm sau khi đo chính thức, và nhãn của một người có dùng AI rà lại.

## What we would do differently

- Thêm bản thứ ba, chỉ có component dự phòng, ngay từ đầu. Đó mới là phép so sánh trả lời thẳng câu "có cần Zod không".
- Ghi thử ở hai model khác cỡ rồi mới ghi 300 response, để có lỗi component mà đánh giá Zod.
- Chấm tay trước khi chạy đo chính thức, và chọn thêm mẫu từ các response có nghi ngờ để không chỉ có 1 ca vỡ.
- Ráp code của ba người sớm hơn. Hai lỗi đo lớn (báo sai 50% response vỡ, đo trên React development) chỉ lộ ra ngày 28/12, khi chạy chung.
