Repo: https://github.com/minhthang2k5/genui-validation

<!-- BẢN NHÁP. Chỗ ghi [SỐ: ...] chờ `npm run measure`, chỗ ghi [CHỜ: ...] chờ việc chưa làm. Xóa hết các dấu này trước khi nộp. Tối đa 3 trang. -->

# Generative UI: kiểm tra schema trước khi vẽ có đáng không?

## 1. Câu hỏi

Khi LLM trả giao diện dưới dạng JSON, thêm bước kiểm tra từng component bằng Zod và thay cái sai bằng component dự phòng làm **tỉ lệ response bị vỡ (%)** giảm bao nhiêu so với vẽ thẳng bằng React? Cái giá là bao nhiêu **component dùng được bị thay nhầm (%)**, **độ trễ p95 (ms mỗi response)** và **dung lượng JS (KB, gzip)**?

**Trả lời ngắn:** [SỐ: vỡ baseline] % xuống [SỐ: vỡ validate] %, đổi lại [SỐ: thay nhầm] % component dùng được bị thay, thêm [SỐ: chênh p95] ms và [SỐ: chênh bundle] KB.

## 2. Thiết lập

**Dữ liệu.** 300 response thật của GPT-6 Luna: 100 yêu cầu tiếng Việt (10 nhóm x 10 câu), mỗi câu gọi 3 lần độc lập. Prompt được commit trước khi ghi (`dc22703`), response commit sau (`ab105f2`) và không sửa. Lệnh đo chỉ phát lại `recordings/`, nên không cần tài khoản hay API key.

**Cách gọi model.** Codex CLI 0.180.0, `gpt-6-luna`, reasoning `medium`, chạy trong thư mục trống ngoài repo, tắt web search và shell. Prompt hệ thống của nhóm thay cho chỉ dẫn có sẵn [1]. Không dùng chế độ ép output theo JSON Schema [2], vì nó can thiệp đúng vào loại lỗi cần đo.

**Hai bản so sánh** dùng chung code, chỉ khác một cờ:

| | Baseline | Validate |
|---|---|---|
| Response, parser, 8 component React | giống nhau | giống nhau |
| Error boundary quanh từng component | có | có |
| Kiểm tra Zod và component dự phòng | **không** | **có** |

Baseline có error boundary vì không có nó thì một lỗi khi vẽ làm React gỡ cả giao diện [3], và so sánh sẽ không công bằng.

**Thế nào là "vỡ".** Bộ chấm (`src/oracle.ts`) chỉ nhìn DOM sau khi vẽ, không dùng schema, để bản có Zod không thắng theo định nghĩa. Một response vỡ khi có component ném lỗi, không vẽ ra gì, hiện `undefined`, `NaN` hay `[object Object]`, hoặc thiếu phần bắt buộc nhìn thấy được. Component dự phòng không tính là vỡ nhưng được đếm riêng. Luật đầy đủ ở `CONTRACT.md`.

**Kiểm tra bộ chấm.** [CHỜ: hai người chấm tay 50 response chọn ngẫu nhiên từ ảnh chụp trình duyệt; tỉ lệ khớp trước khi sửa bộ chấm là [SỐ: tỉ lệ khớp] %.]

**Môi trường.** Node 26.14.0, React 19.3.1 [4], Zod 4.6.7 [5], jsdom 31.3.0 [6]. Máy đo: [CHỜ: CPU, RAM, hệ điều hành của máy chạy chính thức]. Giữ cố định giữa hai bản: response, parser, component, máy, phiên bản thư viện. Mỗi lần chạy là một process mới, bỏ lượt làm nóng, đảo thứ tự hai bản, tổng [SỐ: số lần chạy] lần.

## 3. Kết quả

Median trên các lần chạy, trong ngoặc là min đến max.

| Số đo | Baseline | Validate |
|---|---|---|
| Response vỡ (%) | [SỐ] | [SỐ] |
| Khoảng tin cậy 95% (%) | [SỐ] | [SỐ] |
| Response có component dự phòng (%) | 0 | [SỐ] |
| Độ trễ p50 (ms mỗi response) | [SỐ] | [SỐ] |
| Độ trễ p95 (ms mỗi response) | [SỐ] | [SỐ] |
| JS gzip (KB) | [SỐ] | [SỐ] |

Component dùng được bị thay nhầm: [SỐ] trên [SỐ] ([SỐ] %).

Tỉ lệ vỡ không đổi giữa các lần chạy vì dữ liệu phát lại là cố định. Độ không chắc chắn của nó đến từ việc chỉ có 300 response, nên chúng tôi báo khoảng tin cậy 95% bằng bootstrap theo prompt.

**Lỗi đến từ đâu.** 5 trên 300 response (1,7%) có JSON không đọc được: bốn cái thừa một dấu `}`, một cái thiếu tên trường `value` (`p026-2`, `p050-2`, `p065-1`, `p065-3`, `p082-1`). Với các response này, thứ giúp được là khung dự phòng khi không đọc được JSON, **không phải** schema. Vì vậy chúng tôi tách riêng:

| Nguyên nhân | Baseline vỡ | Validate vỡ |
|---|---|---|
| JSON không đọc được | [SỐ] | [SỐ] |
| JSON đọc được, component sai | [SỐ] | [SỐ] |

[CHỜ: 1-2 ví dụ thật về component sai và component bị thay nhầm, kèm mã response.]

## 4. Khuyến nghị

[CHỜ: viết sau khi có số. Phải nói rõ: nên dùng hay không với model cỡ này, lợi ích đến từ schema hay từ khung dự phòng, và cái giá có đáng không.]

**Khi nào không nên dùng.** [CHỜ: giữ lại những ý mà số liệu ủng hộ. Các ý cần kiểm tra: model hiếm khi sai cấu trúc; đã ép output theo schema từ phía nhà cung cấp [2]; giao diện chỉ có chữ; dung lượng JS phải thật nhỏ.]

## 5. Giới hạn

- **Một model, một prompt hệ thống.** Kết quả không nói gì về model nhỏ hơn hay prompt mô tả kém hơn. Model khác có thể cho tỉ lệ vỡ khác hẳn.
- **Gọi qua Codex CLI, không phải API trần.** Mỗi lần gọi có 3.128 đến 3.149 token đầu vào, nhiều hơn hẳn prompt của nhóm, nên Codex vẫn chèn thêm nội dung mà chúng tôi không thấy hết.
- **Không ghi lại được y hệt.** Chúng tôi không tìm thấy cách đặt seed trong tài liệu đã đọc. Phát lại thì luôn ra cùng tỉ lệ vỡ.
- **Không đo stream.** Codex CLI trả mỗi câu thành một khối, nên chúng tôi không đo được giao diện vẽ dở trong lúc chữ đang về.
- **100 yêu cầu do trợ lý AI soạn**, không lấy từ người dùng thật, và không câu nào cố tình đòi thứ ngoài 8 component.
- **jsdom không tính bố cục, không vẽ hình** [6], nên bộ chấm không thấy chữ tràn khung hay phần tử đè nhau. Độ trễ cũng không gồm thời gian trình duyệt bố trí và tô màu.
- **Vẽ đúng không có nghĩa là nội dung đúng.** Số liệu trong giao diện do model tự nghĩ ra.

## 6. Nguồn

Đọc ngày 27/12/2026, trừ trang tham số cấu hình ở mục 1 đọc ngày 22/12/2026.

1. OpenAI, Codex: mô hình https://learn.chatgpt.com/docs/models, tham số cấu hình https://learn.chatgpt.com/docs/config-file/config-reference
2. OpenAI, Structured Outputs: https://developers.openai.com/api/docs/guides/structured-outputs
3. React, Error boundary: https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
4. React 19.3.1, phát hành 14/10/2026: https://github.com/facebook/react/releases
5. Zod 4.6.7: https://github.com/colinhacks/zod/releases. Trường thừa bị bỏ, không gây lỗi: https://zod.dev/api
6. jsdom 31.3.0: https://github.com/jsdom/jsdom/releases. Không tính bố cục, không vẽ: https://github.com/jsdom/jsdom
