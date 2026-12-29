Repo: https://github.com/minhthang2k5/genui-validation

# Generative UI: kiểm tra schema trước khi vẽ có đáng không?

## 1. Câu hỏi

Khi LLM trả giao diện dưới dạng JSON, thêm bước kiểm tra từng component bằng Zod và thay cái sai bằng component dự phòng làm **tỉ lệ response bị vỡ (%)** giảm bao nhiêu so với vẽ thẳng bằng React? Cái giá là bao nhiêu **component dùng được bị thay nhầm (%)**, **độ trễ p95 (ms mỗi response)** và **dung lượng JS (KB, gzip)**?

**Trả lời ngắn:** tỉ lệ response vỡ giảm từ 1,67 % xuống 0 %, không component dùng được nào bị thay nhầm (0 trên 1585), p95 tăng 0,05 ms và JS tăng 25,27 KB. Nhưng cả 5 response được cứu đều do JSON hỏng và nhờ khung dự phòng. Bước kiểm tra bằng Zod không bắt được lỗi nào trong tập này.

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

**Kiểm tra bộ chấm.** Hai thành viên chấm tay riêng cùng 50 response, chọn bằng hàm băm của mã nên không nhìn nội dung, trên bản baseline ở trang demo ẩn đáp án. Cả hai khớp với bộ chấm 50/50 và khớp nhau 50/50 (`labels/`). Bằng chứng này yếu hơn vẻ ngoài: mẫu chỉ có 1 response vỡ (`p082-1`), nên người luôn trả lời "không vỡ" cũng khớp 49/50. Việc chấm làm sau khi đo, một người đã biết kết quả sơ bộ, người còn lại tự chấm xong thì dùng AI rà lại nhãn trước khi nộp. Bộ chấm không bị sửa sau đó.

**Môi trường.** Node 26.14.0, React 19.3.1 [4], Zod 4.6.7 [5], jsdom 31.3.0 [6]. Máy đo: Intel Core i5-11400H, 7,78 GB RAM, Windows 11 (10.0.26300), cắm sạc, vẫn có ứng dụng khác chạy nền. Giữ cố định giữa hai bản: response, parser, component, máy, phiên bản thư viện. Mỗi lần chạy là một process mới, chạy trọn cả hai bản một lần để làm nóng rồi bỏ kết quả, đảo thứ tự hai bản, tổng 10 lần. Số liệu đo bằng code ở commit `789a03f`, log thô ở `results/`.

## 3. Kết quả

Median trên các lần chạy, trong ngoặc là min đến max.

| Số đo | Baseline | Validate |
|---|---|---|
| Response vỡ (%) | 1,67 | 0 |
| Khoảng tin cậy 95% (%) | 0,33 đến 3,67 | 0 đến 0 |
| Response có component dự phòng (%) | 0 | 1,67 |
| Độ trễ p50 (ms mỗi response) | 0,34 (0,32 đến 0,37) | 0,36 (0,34 đến 0,36) |
| Độ trễ p95 (ms mỗi response) | 0,60 (0,59 đến 0,64) | 0,65 (0,60 đến 0,76) |
| JS gzip (KB) | 69,27 | 94,54 |

Component dùng được bị thay nhầm: 0 trên 1585 (0 %).

Tỉ lệ vỡ không đổi giữa các lần chạy vì dữ liệu phát lại là cố định. Độ không chắc chắn của nó đến từ việc chỉ có 300 response, nên chúng tôi báo khoảng tin cậy 95% bằng bootstrap theo prompt. Khoảng "0 đến 0" của bản validate **không** có nghĩa là chắc chắn không bao giờ vỡ: bootstrap không thể cho ra lỗi chưa từng xuất hiện trong mẫu.

p95 của bản validate cao hơn ở 9 trên 10 lần chạy, nhưng mức chênh chỉ khoảng 0,05 ms. JS nặng thêm khoảng 36,5 % so với baseline của chúng tôi, vốn chỉ có React và 8 component; trong ứng dụng lớn hơn thì tỉ lệ này nhỏ đi, còn 25,27 KB thì vẫn vậy.

**Lỗi đến từ đâu.** 5 trên 300 response (1,67 %) có JSON không đọc được: bốn cái thừa một dấu `}`, một cái thiếu tên trường `value` (`p026-2`, `p050-2`, `p065-1`, `p065-3`, `p082-1`). Với các response này, thứ giúp được là khung dự phòng khi không đọc được JSON, **không phải** schema. Vì vậy chúng tôi tách riêng:

| Nguyên nhân | Baseline vỡ | Validate vỡ |
|---|---|---|
| JSON không đọc được | 5 | 0 |
| JSON đọc được, component sai | 0 | 0 |

Ví dụ ở `p082-1`, một điểm của biểu đồ là `{"label":"Dưới 10 giờ",30}`, thiếu `"value":`. Một chỗ sai này làm cả response không đọc được: baseline trống trơn, bản validate hiện một dòng "Không hiển thị được phần này". Người dùng biết là có lỗi, nhưng vẫn không nhận được nội dung đã hỏi.

Ở 295 response còn lại, cả 1585 component đều vẽ ổn và đều qua được Zod. Vì vậy chúng tôi **không có ví dụ thật** nào về component sai hay bị thay nhầm. Hai trường hợp đó chỉ có trong dữ liệu tự soạn để test (`test/fixtures/02-missing-rows`, `03-number-as-string`) và không tính vào kết quả.

## 4. Khuyến nghị

**Nên có khung dự phòng cho JSON không đọc được. Chưa nên thêm Zod chỉ để tránh giao diện vỡ**, nếu dùng model và bộ component như ở đây.

- **Khung dự phòng** xử lý toàn bộ 5 response vỡ. Nó chỉ cần biết parser báo lỗi, không cần schema.
- **Zod** không chặn được lỗi nào trong 1585 component, đổi lại là 25,27 KB JS. Độ trễ không phải lý do để tránh nó.
- **Trước khi quyết định cho dự án của mình**, hãy ghi lại response của chính model và prompt đang dùng rồi chạy phép đo này. Nếu dòng "JSON đọc được, component sai" lớn hơn 0 thì Zod bắt đầu có việc để làm.

Đây là suy luận từ bảng nguyên nhân: chúng tôi không đo riêng một bản thứ ba chỉ có khung dự phòng mà không có Zod.

**Khi nào không nên dùng Zod ở bước này.** Khi model hiếm khi sai cấu trúc component, như trong tập này, và khi dung lượng JS phải thật nhỏ. Nếu nhà cung cấp đã ép output theo schema [2] thì có thể càng ít cần hơn, nhưng chúng tôi chưa đo trường hợp đó.

## 5. Giới hạn

- **Quá ít lỗi để đánh giá Zod.** Không có component nào sai, nên kết quả chỉ nói Zod không cần thiết ở đây, không nói được nó bắt lỗi tốt đến đâu.
- **Một model, một prompt hệ thống.** Kết quả không nói gì về model nhỏ hơn hay prompt mô tả kém hơn. Model khác có thể cho tỉ lệ vỡ khác hẳn.
- **Gọi qua Codex CLI, không phải API trần.** Mỗi lần gọi có 3.128 đến 3.149 token đầu vào, nhiều hơn hẳn prompt của nhóm, nên Codex vẫn chèn thêm nội dung mà chúng tôi không thấy hết.
- **Không ghi lại được y hệt.** Chúng tôi không tìm thấy cách đặt seed trong tài liệu đã đọc. Phát lại thì luôn ra cùng tỉ lệ vỡ.
- **Không đo stream.** Codex CLI trả mỗi câu thành một khối, nên chúng tôi không đo được giao diện vẽ dở trong lúc chữ đang về.
- **100 yêu cầu do trợ lý AI soạn**, không lấy từ người dùng thật, và không câu nào cố tình đòi thứ ngoài 8 component.
- **jsdom không tính bố cục, không vẽ hình** [6], nên bộ chấm không thấy chữ tràn khung hay phần tử đè nhau. Khi chấm tay, một người ghi nhận nhãn biểu đồ dính hoặc chồng nhau ở 7/50 response, theo quy ước vẫn tính là không vỡ. Độ trễ cũng không gồm thời gian trình duyệt bố trí và tô màu.
- **Vẽ đúng không có nghĩa là nội dung đúng.** Số liệu trong giao diện do model tự nghĩ ra.

## 6. Nguồn

Đọc ngày 27/12/2026, trừ trang tham số cấu hình ở mục 1 đọc ngày 22/12/2026.

1. OpenAI, Codex: mô hình https://learn.chatgpt.com/docs/models, tham số cấu hình https://learn.chatgpt.com/docs/config-file/config-reference
2. OpenAI, Structured Outputs: https://developers.openai.com/api/docs/guides/structured-outputs
3. React, Error boundary: https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
4. React 19.3.1, phát hành 14/10/2026: https://github.com/facebook/react/releases
5. Zod 4.6.7: https://github.com/colinhacks/zod/releases. Trường thừa bị bỏ, không gây lỗi: https://zod.dev/api
6. jsdom 31.3.0: https://github.com/jsdom/jsdom/releases. Không tính bố cục, không vẽ: https://github.com/jsdom/jsdom
