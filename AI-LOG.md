# AI-LOG.md

Nhóm: 23120346 Trần Vũ Quang, 23120354 Trịnh Hồ Minh Thắng, 23120355 Võ Hữu Thắng. Chủ đề B3, Generative UI.

Nhóm dùng AI nhiều trong bài này. Mỗi mục ghi AI làm gì, sai ở đâu và cái gì phát hiện ra chỗ sai.

| Phần | Người phụ trách | Công cụ |
|---|---|---|
| Đo đạc: `oracle.ts`, `measure*.ts`, `stats.ts`, `check-numbers.ts` | A: Trần Vũ Quang (23120346) | Antigravity (Gemini) |
| Giao diện: component, `schema.ts`, `render*.tsx`, `demo/`, slide, video | B: Võ Hữu Thắng (23120355) | Antigravity (Gemini) |
| Dữ liệu và báo cáo: `prompts/`, `parse.ts`, `record.ts`, `recordings/`, `REPORT.md` | C: Trịnh Hồ Minh Thắng (23120354) | Claude Code |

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
Tool: nhãn của C không dùng AI. Claude Code chỉ chọn mẫu theo hàm băm, mở trang demo và tính tỉ lệ khớp. B tự chấm riêng rồi dùng AI rà lại, xem mục của B.
Kết quả: cả hai khớp bộ chấm 50/50, nhưng mẫu chỉ có 1 response vỡ. Mắt người thấy thứ bộ chấm không thấy: 7/50 response có nhãn biểu đồ dính hoặc chồng nhau. Đã ghi vào phần giới hạn của REPORT.

## 2026-12-29 — kiểm tra slide và kịch bản video
Tool: Claude Code.
Asked for: đối chiếu slide của B với REPORT, rồi sửa hai chỗ.
Kept: các số đo trên slide, vì khớp với REPORT.
Changed: đưa slide khuyến nghị xuống cuối, vì đề yêu cầu video kết thúc bằng khuyến nghị.
Rejected: câu "Bundle overhead và latency overhead gần như bằng 0" về component dự phòng. Nhóm không đo bản chỉ có dự phòng mà không có Zod, nên thay bằng "chưa đo".

---

## Phần của A

## 2026-12-27 — bộ chấm DOM, pipeline đo và đối chiếu số (nhánh `a-measure`)
Tool: Antigravity (Gemini).
Asked for: lập kế hoạch cho vai A, cài đặt `src/oracle.ts`, `test/oracle.test.ts`, `scripts/lib/stats.ts`, `scripts/measure-worker.ts`, `scripts/measure.ts`, `scripts/check-numbers.ts`, `test/stats.test.ts`, bản nháp `README.md` và `SELF_ASSESSMENT_REPORT.md` bám `CONTRACT.md` và `src/types.ts`.
Kept: `src/oracle.ts` độc lập hoàn toàn với `schema.ts`, 20 test khớp 6 fixture, module thống kê `median`/`min–max`/cluster bootstrap 95% CI, pipeline tách 10 process Node độc lập và bản nháp tài liệu (`e130080`).
Changed: AI viết `import("../src/render")` dạng chuỗi tĩnh trong `scripts/measure-worker.ts` khiến `npm run typecheck` báo lỗi `TS2307` khi `b-ui` chưa gộp vào `main` → đổi sang `pathToFileURL(...)` để `tsc --noEmit` chạy sạch ngay trên nhánh `a-measure`.
Rejected: không có.

## 2026-12-28 — sửa lỗi từ review PR #2 (tỉ lệ vỡ giả 50%, React dev mode, oracle và `check-numbers`)
Tool: Antigravity (Gemini).
Asked for: xử lý 3 lỗi chính và 2 góp ý nhỏ mà C phát hiện khi gộp thử `a-measure` với `b-ui` và chạy `npm run measure` trên 300 response thật.
Kept: các bản sửa và 2 bộ test mới `test/measure-worker.test.ts`, `test/check-numbers.test.ts` (`9714bbd`), bổ sung `results/runs/` vào `.gitignore` sau khi chạy thử tích hợp với `main` (`077bbaf`).
Changed:
- AI xóa khung bằng `container.innerHTML = ""` giữa các response trong `scripts/measure-worker.ts`, xung đột với `createRoot` cache theo `container` ở `src/render-core.tsx`, gây `NotFoundError` ở mỗi response xen kẽ và đẩy tỉ lệ vỡ giả lên 50% thay vì 1,67% (C phát hiện khi review PR #2) → đổi sang tạo `container` mới trước khi bấm giờ và gọi `unmount?.(container)` + `container.remove()` sau khi chấm; thêm `test/measure-worker.test.ts` vẽ hai response tốt liên tiếp qua `runArm()`.
- AI dùng `build.lib` trong `scripts/measure.ts` (giữ nguyên `process.env.NODE_ENV`) và không truyền `NODE_ENV=production` vào `spawnSync`, làm cả bundle (~220 KB so với ~68 KB) lẫn độ trễ đều bị đo trên React bản development → bỏ `build.lib`, chuyển sang `rollupOptions.input` với `NODE_ENV=production` (dùng trực tiếp `renderBaseline` từ `src/render-core.tsx`) và truyền `NODE_ENV: "production"` vào `spawnSync`.
- AI đọc `frame.textContent` trong `src/oracle.ts` làm chữ các ô kề nhau bị dính (`<td>NaN</td><td>12</td>` thành `NaN12` nên không bắt được `NaN`) → đổi sang duyệt từng text node riêng biệt (`nodeType === 3`) kèm test.
- AI viết `scripts/check-numbers.ts` chỉ tìm số ở bất kỳ đâu trong `REPORT.md` (dễ khớp nhầm số `0` hoặc `10`, chưa kiểm tra `min–max` và `breakdown.json`) → nâng cấp sang đối chiếu theo đúng dòng/ô bảng, kiểm tra đủ `min–max` và `results/breakdown.json`.
Rejected: cách dùng lại cùng một `container` với `innerHTML = ""` và cách đóng gói bundle bằng `build.lib`.

## 2026-12-29 — chuẩn bị diễn tập và quay phần video của A
Tool: Antigravity (Gemini).
Asked for: giải thích ý nghĩa từng chỉ số trên Slide 5–7 và output `npm run measure`, soạn kịch bản diễn tập 4 cảnh (~3 phút 10 giây) cho phần quay video của A.
Kept: bản giải thích và trình tự thao tác quay màn hình Slide 5 → Terminal (`npm run measure`, `results/summary.json`, `results/breakdown.json`, `npm run check-numbers`) → Slide 6 → Slide 7.
Changed: rút gọn câu chữ từ `TALK.md` sang văn nói ngắn để giữ đúng thời lượng phần A (~3 phút 15 giây).
Rejected: không có.

---

## Phần của B

## 2026-12-25 — 8 component, `schema.ts`, `render*.tsx` và `test/render.test.ts`
Tool: Antigravity (Gemini).
Asked for: 8 component React, `ErrorBoundary`, `Fallback`, Zod v4 schema, pipeline render dùng chung có tách lõi `src/render-core.tsx` (không import Zod) và bộ test bám `CONTRACT.md`.
Kept: 8 component, `src/schema.ts`, `src/render-core.tsx`, `src/render.tsx` và 26 test trong `test/render.test.ts` (khớp đủ 6 fixture và các tình huống biên).
Changed: AI tạo `src/components/index.ts` nhưng chứa JSX nên `npm run typecheck` báo lỗi `TS1005`/`TS1109` → đổi sang `index.tsx`. AI tự tạo `new JSDOM()` rồi gỡ `window` trong `afterAll` gây 36 unhandled errors (`ReferenceError: window is not defined`) do callback passive effect của React 19 chạy qua `setImmediate` sau khi test kết thúc → đổi sang `// @vitest-environment jsdom`, thay `import.meta.url` bằng `join(import.meta.dirname, "fixtures")` để tránh `TypeError: The URL must be of scheme file`, và thêm `onCaughtError()` vào `createRoot`. Bổ sung `renderId` làm `key` của `ErrorBoundary` để reset lỗi khi dùng lại cùng `container`, đổi `key` trong `Form.tsx` sang `index`.
Rejected: không có.

## 2026-12-26 — trang `demo/` so sánh Baseline và Validate
Tool: Antigravity (Gemini).
Asked for: trang Vite hiện hai bản cạnh nhau để chụp ảnh chấm tay và quay video.
Kept: bố cục workbench hai kênh có thanh điều khiển, lọc mã mẫu, phím `←`/`→`, hỗ trợ nạp cả 6 fixture và 300 file `recordings/`.
Changed: sau khi AI thiết kế lại theo hướng dẫn `frontend-design` với nền tối (`#0c0e12`), B yêu cầu đổi về nền trắng (`#ffffff`) đạt tương phản WCAG AA để dễ đọc khi chấm tay và quay video.
Rejected: giao diện bản đầu AI tạo mang kiểu trang báo cáo mặc định (nền xám `#f6f8fa`, xanh `#0969da`, font hệ thống).

## 2026-12-28 — đồng bộ `main` và sửa theo review PR #1
Tool: Antigravity (Gemini).
Asked for: kéo `origin/main` vào `b-ui`, nối `demo/` với `src/parse.ts` thật, chạy thử trên 300 response và xử lý nhận xét trên PR #1.
Kept: nối `parse()` thật, thêm chế độ chấm tay ẩn đáp án `?label=1`, tách nhãn kết luận cho JSON hỏng.
Changed: AI gọi `render()` (có `flushSync`) trực tiếp trong `useEffect` của `demo/App.tsx`; pass 75/75 test jsdom nhưng mở trình duyệt thật thì báo cảnh báo `flushSync` và nhãn đếm luôn hiện `FRAMES 0`, `EMPTY` (C phát hiện khi review PR #1) → bọc `render()` và đếm stats trong `queueMicrotask` kèm cờ `cancelled` (`8826e21`). AI cũng ghi nhầm "Zod chặn lỗi" cho các mẫu JSON hỏng (`parsed.error !== null`) dù Zod chưa chạy → đổi sang "JSON hỏng, hiện khung dự phòng".
Rejected: đề xuất dùng `git merge` để cập nhật `b-ui` của AI; B yêu cầu dùng `git rebase origin/main` để giữ lịch sử commit tuyến tính.

## 2026-12-28 — đối chiếu 50 mẫu chấm tay (`labels/b.csv`)
Tool: Antigravity (subagent trình duyệt tách context).
Asked for: sau khi B tự xem và chấm tay trên trình duyệt thật (`?label=1`), chạy thêm subagent trình duyệt tách context (không có context của `oracle.ts`, `schema.ts` hay `results/`) mở 50 mẫu ở `http://localhost:5173/?label=1&item=<id>` để đối chiếu rà soát lại toàn bộ 50 dòng trước khi commit `labels/b.csv` (`4c14aad`).
Kept: kết quả khớp 49/50 không vỡ, 1/50 vỡ (`p082-1`).
Changed: sửa ghi chú của `p082-1` sang ngôn ngữ thường, bỏ tên class CSS nội bộ (`.pane__inner`) mà subagent ghi.
Rejected: không có.

## 2026-12-29 — soạn `slides.pdf` và `TALK.md`
Tool: Antigravity (Gemini).
Asked for: dựng 9 slide 16:9 và kịch bản 7 phút từ số liệu chính thức trong `REPORT.md` và `results/summary.json`.
Kept: cấu trúc 9 slide, bảng kết quả khớp `results/summary.json`, kịch bản 3 phần trong `TALK.md`.
Changed: bản slide đầu AI dịch nhiều thuật ngữ kỹ thuật tiếng Anh sang tiếng Việt ("phản hồi", "khung dự phòng", "độ trễ", "ép kiểu", "bố cục/tô màu") → B yêu cầu giữ nguyên thuật ngữ tiếng Anh chuyên ngành (`response`, `Fallback UI`, `latency`, `type coercion`, `layout / paint`, `JS bundle`, `Structured Outputs`) và cân chỉnh lại bố cục hai cột, biểu đồ so sánh. Sau đó C rà tiếp, đảo slide khuyến nghị xuống cuối và bỏ nhận định chưa đo về chi phí riêng của khung dự phòng (`ec3c841`).
Rejected: bản Việt hóa các thuật ngữ kỹ thuật web trên slide.
