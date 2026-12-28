# Generative UI: kiểm tra schema trước khi vẽ có đáng không?

Nghiên cứu đo lường (CSC13114 · CQ2023/3 · Topic B3): trên tập cố định 300 response JSON đã ghi sẵn từ LLM, thêm bước kiểm tra từng component bằng Zod và thay bằng component dự phòng làm giảm bao nhiêu phần trăm response bị vỡ so với vẽ thẳng bằng React, và cái giá là bao nhiêu component dùng được bị thay nhầm (%), độ trễ p95 (ms/response) và dung lượng JS gzip (KB).

## Yêu cầu môi trường

- Node.js 26 (xem `.nvmrc`).
- Không cần API key, không cần Docker, không cần trình duyệt để chạy lại phép đo (phát lại toàn bộ 300 response trong `recordings/` trên React + jsdom).

## Chạy lại phép đo từ clone mới

```bash
git clone https://github.com/minhthang2k5/genui-validation.git
cd genui-validation
npm ci
npm run measure
```

Lệnh `npm run measure` sẽ:
1. Chạy **10 lượt độc lập** (mỗi lượt một process Node mới, chạy trọn cả hai bản một lần để làm nóng rồi bỏ kết quả, đảo thứ tự `baseline` và `validated`).
2. Build hai bundle JS (không có Zod và có Zod) để đo dung lượng gzip (KB, `1 KB = 1024 byte`).
3. In bảng tổng hợp ra terminal và lưu log thô từng lượt (`run-01.json`..`run-10.json`), `summary.json`, `breakdown.json` vào thư mục `results/runs/<timestamp>/` (không ghi đè log chính thức trong `results/`).

## Các lệnh khác

- `npm test` — chạy toàn bộ unit test (hợp đồng, parser, bộ chấm DOM, hàm thống kê).
- `npm run typecheck` — kiểm tra kiểu TypeScript (`tsc --noEmit`).
- `npm run demo` — mở trang so sánh hai bản trong trình duyệt (thêm `?label=1` vào địa chỉ để chấm tay, ẩn đáp án).
- `npm run check-numbers` — đối chiếu các con số trong `REPORT.md` với `results/summary.json`.

## Cấu trúc thư mục chính

- `CONTRACT.md`, `src/types.ts` — hợp đồng dữ liệu và giao diện giữa các module.
- `prompts/` — 100 prompt và prompt hệ thống.
- `recordings/` — 300 response thô đã ghi sẵn kèm `SHA256SUMS`.
- `src/parse.ts` — parser JSON dùng chung cho cả hai bản.
- `src/components/`, `src/render.tsx`, `src/schema.ts` — 8 component React, error boundary, Zod schema và component dự phòng.
- `src/oracle.ts` — bộ chấm độc lập chỉ đọc DOM (không import `schema.ts`).
- `scripts/measure.ts`, `scripts/measure-worker.ts` — pipeline đo đạc.
- `scripts/check-numbers.ts` — kiểm tra số liệu giữa `REPORT.md` và `results/summary.json`.
- `results/` — kết quả đo chính thức của nhóm (`summary.json`, `breakdown.json`, `run-01.json`..`run-10.json`).
- `REPORT.md`, `slides.pdf`, `TALK.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md` — báo cáo và tài liệu nộp.
