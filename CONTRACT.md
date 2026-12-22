# Hợp đồng chung A, B, C

Kiểu dữ liệu chính xác nằm ở [src/types.ts](src/types.ts). Nếu hai file lệch nhau thì `types.ts` đúng. Đổi hợp đồng phải được cả ba đồng ý, và phải đổi **trước khi** ghi 300 response.

```
recordings/*.json --chunks--> parse (C) --ParseResult--> render (B) --DOM--> judge (A) --> results/
```

## 1. JSON của 8 component

LLM trả về đúng một object: `{ "components": [ ... ] }`. Danh sách phẳng, component không lồng nhau. C viết prompt và B viết schema đều từ bảng này.

| type | Bắt buộc | Tùy chọn |
|---|---|---|
| `Text` | `text` | `variant`: heading, body |
| `Button` | `label` | `variant`: primary, secondary |
| `Card` | `title`, `body` | `footer` |
| `Table` | `columns` (từ 1), `rows` (từ 1, số ô bằng số cột, ô là chuỗi hoặc số) | |
| `List` | `items` (từ 1) | `ordered`: true, false |
| `Form` | `fields` (từ 1), `submitLabel` | |
| `Chart` | `kind`: bar, line; `points` (từ 1): `label`, `value` là số | `title` |
| `Alert` | `level`: info, success, warning, error; `message` | |

Mỗi phần tử của `fields` có `name`, `label`, `inputType` (text, number, email, date, select). Nếu là `select` thì cần thêm `options` (từ 1).

**Luật cho schema (B):**

- Chuỗi bắt buộc không được rỗng hoặc toàn khoảng trắng.
- Không tự đổi kiểu: `"12"` không phải số `12`, nên bị từ chối. Trường hợp này có thể tạo ra "bị thay nhầm"; nhiều hay ít thì để số liệu trả lời.
- Trường thừa thì bỏ qua, không từ chối.

**Luật cho component (B):** viết bình thường theo kiểu trong `types.ts`. Không thêm kiểm tra phòng thủ, cũng không cố tình làm cho dễ vỡ.

## 2. Parser (C)

Hai bản dùng chung một parser, nên mọi luật ở đây áp dụng cho cả hai.

- Bỏ phần chữ và dấu ```` ``` ```` bao quanh JSON.
- JSON bị cắt giữa chừng: giữ các phần tử đã trọn vẹn, bỏ phần dở, `truncated: true`.
- Không lấy được mảng `components`: trả `components: []` và ghi `error`.
- Không sửa lỗi JSON khác, không kiểm tra nội dung phần tử.

## 3. Đánh dấu trong HTML (B vẽ, A đọc)

```html
<div data-component="Table" data-index="0">...</div>
```

| Trường hợp | HTML |
|---|---|
| Mỗi component | Khung `data-component`, `data-index` nằm **ngoài** error boundary, nên vẫn còn khi component lỗi |
| `type` lạ hoặc không có | `data-component="unknown"` |
| Component ném lỗi | Trong khung chỉ có `<div data-render-error></div>` |
| Zod từ chối | Trong khung chỉ có `<div data-fallback>...</div>` |
| Không có component nào, bản validate | Một khung `data-component="response" data-index="-1"` chứa `data-fallback` |
| Không có component nào, baseline | Không vẽ gì |

Thẻ mà bộ chấm dựa vào:

| Component | Phải nhìn thấy |
|---|---|
| `Text`, `Alert` | Có chữ |
| `Button` | `<button>` có chữ |
| `Card` | `<h3>` và `<p>` có chữ |
| `Table` | Có `<th>`, có `<tr>` trong `<tbody>`, mỗi dòng đủ số `<td>` |
| `List` | Có `<li>`, mỗi mục có chữ |
| `Form` | Có `<input>` hoặc `<select>`, mỗi cái có `<label>` có chữ; `<select>` có `<option>`; nút gửi có chữ |
| `Chart` | `<svg>` có ít nhất một `[data-point]`, `data-value` là số hữu hạn |

## 4. Cách đếm (A)

- **Component vỡ:** có ít nhất một lý do trong `BreakReason`. Component dự phòng không vỡ, nhưng đếm riêng.
- **Response vỡ:** có component vỡ, hoặc không vẽ ra component nào.
- **Bị thay nhầm:** cùng `data-index`, baseline không vỡ nhưng bản validate là dự phòng. Mẫu số là số component baseline vẽ ổn.
- **Response bị cắt:** cả hai bản đều chỉ vẽ phần đã nhận trọn. Đếm riêng ở `truncatedResponses`, không tự động tính là vỡ.

## 5. Dữ liệu mẫu

`test/fixtures/<tên>/`, cùng một tình huống cho cả ba người. **Tự soạn, chỉ để test, không bao giờ tính vào kết quả.**

| File | Ai dùng | Là gì |
|---|---|---|
| `chunks.json` | C | Đầu vào của `parse` |
| `parsed.json` | C, B | Kết quả đúng của `parse`, đầu vào của `render` |
| `baseline.html`, `validated.html` | B, A | Ví dụ DOM, đầu vào của `judge` |
| `expected.json` | A | Kết quả đúng của `judge` cho hai bản |

HTML mẫu chỉ ràng buộc các thẻ và thuộc tính ở mục 3. B được thêm class và style.

| Tình huống | Baseline | Validate |
|---|---|---|
| `01-all-valid` | Ổn | Ổn, không có dự phòng |
| `02-missing-rows` | Vỡ: Table ném lỗi | Dự phòng |
| `03-number-as-string` | Ổn | Dự phòng: **bị thay nhầm** |
| `04-unknown-type` | Vỡ | Dự phòng |
| `05-truncated` | Ổn, chỉ còn phần đầu | Ổn, chỉ còn phần đầu |
| `06-not-json` | Vỡ: trống trơn | Dự phòng cho cả response |

Chạy `npm test` để kiểm tra dữ liệu mẫu khớp với hợp đồng.
