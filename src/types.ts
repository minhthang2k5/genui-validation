// Hợp đồng chung của A, B, C. Giải thích ở CONTRACT.md.
// Đổi file này phải được cả ba đồng ý.

// ---------------------------------------------------------------------------
// 1. JSON mà LLM được yêu cầu trả về: { "components": UIComponent[] }
// ---------------------------------------------------------------------------

export type TextComponent = {
  type: "Text";
  text: string;
  variant?: "heading" | "body";
};

export type ButtonComponent = {
  type: "Button";
  label: string;
  variant?: "primary" | "secondary";
};

export type CardComponent = {
  type: "Card";
  title: string;
  body: string;
  footer?: string;
};

export type TableComponent = {
  type: "Table";
  /** Ít nhất 1 cột. */
  columns: string[];
  /** Ít nhất 1 dòng, mỗi dòng có đúng số ô bằng số cột. */
  rows: (string | number)[][];
};

export type ListComponent = {
  type: "List";
  /** Ít nhất 1 mục. */
  items: string[];
  ordered?: boolean;
};

export type FormField = {
  name: string;
  label: string;
  inputType: "text" | "number" | "email" | "date" | "select";
  /** Bắt buộc, ít nhất 1 lựa chọn, khi inputType là "select". */
  options?: string[];
};

export type FormComponent = {
  type: "Form";
  /** Ít nhất 1 trường. */
  fields: FormField[];
  submitLabel: string;
};

export type ChartComponent = {
  type: "Chart";
  kind: "bar" | "line";
  title?: string;
  /** Ít nhất 1 điểm, value là số hữu hạn. */
  points: { label: string; value: number }[];
};

export type AlertComponent = {
  type: "Alert";
  level: "info" | "success" | "warning" | "error";
  message: string;
};

export type UIComponent =
  | TextComponent
  | ButtonComponent
  | CardComponent
  | TableComponent
  | ListComponent
  | FormComponent
  | ChartComponent
  | AlertComponent;

export type ComponentType = UIComponent["type"];

// ---------------------------------------------------------------------------
// 2. Một file trong recordings/, tên là <id>.json (C ghi, A đọc)
// ---------------------------------------------------------------------------

export type Recording = {
  formatVersion: 1;
  /** "<promptId>-<sample>", ví dụ "p001-1". */
  id: string;
  promptId: string;
  /** 1, 2 hoặc 3. */
  sample: number;
  userPrompt: string;
  systemPromptSha256: string;
  provider: string;
  model: string;
  /** Mã phiên bản chính xác của model, null nếu nhà cung cấp không cho biết. */
  modelVersion: string | null;
  params: Record<string, string | number | boolean>;
  /** ISO 8601, giờ UTC. */
  recordedAt: string;
  finishReason: string | null;
  /** Nguyên văn, đúng thứ tự nhận được, không sửa gì. */
  chunks: string[];
};

// ---------------------------------------------------------------------------
// 3. Ba hàm nối ba phần với nhau
// ---------------------------------------------------------------------------

export type ParseResult = {
  /** Các phần tử đã nhận trọn vẹn. CHƯA kiểm tra nên kiểu là unknown. */
  components: unknown[];
  /** true nếu JSON bị cắt trước khi kết thúc. */
  truncated: boolean;
  /** Lý do không lấy được mảng components, null nếu lấy được. */
  error: string | null;
};

/** src/parse.ts (C). Không bao giờ ném lỗi. */
export type Parse = (chunks: readonly string[]) => ParseResult;

export type RenderOptions = {
  /** Điểm khác DUY NHẤT giữa baseline (false) và bản thay đổi (true). */
  validate: boolean;
};

/** src/render.tsx (B). Khi hàm trả về thì DOM trong container đã vẽ xong. */
export type Render = (
  parsed: ParseResult,
  options: RenderOptions,
  container: Element,
) => void;

export type BreakReason =
  | "render-error" // error boundary bắt được lỗi
  | "empty" // không vẽ ra gì
  | "bad-text" // hiện undefined, NaN hoặc [object Object]
  | "missing-part"; // thiếu phần bắt buộc nhìn thấy được

export type ComponentVerdict = {
  /** Giá trị data-index. */
  index: number;
  /** Giá trị data-component. */
  component: string;
  broken: boolean;
  reasons: BreakReason[];
  fallback: boolean;
};

export type Verdict = {
  /** true nếu có ít nhất một component vỡ, hoặc không có component nào. */
  broken: boolean;
  /** Lý do ở mức cả response, chỉ dùng "empty" khi không có component nào. */
  reasons: BreakReason[];
  components: ComponentVerdict[];
};

/** src/oracle.ts (A). Chỉ nhìn DOM, không import schema hay JSON gốc. */
export type Judge = (container: Element) => Verdict;

// ---------------------------------------------------------------------------
// 4. results/summary.json (A ghi; B và C đọc cho slide và REPORT)
// ---------------------------------------------------------------------------

/** Tổng hợp trên các lần chạy. */
export type Spread = { median: number; min: number; max: number };

export type ArmSummary = {
  /** Phần trăm từ 0 đến 100, trên tổng số response. */
  brokenResponsesPct: Spread;
  /** Khoảng tin cậy 95%, bootstrap theo prompt. */
  brokenResponsesCi95: [number, number];
  /** Response có ít nhất một component dự phòng. */
  fallbackResponsesPct: Spread;
  /** Thời gian parse + (kiểm tra) + render cho một response. */
  latencyP50Ms: Spread;
  latencyP95Ms: Spread;
  /** JS đã minify và gzip, 1 KB = 1024 byte. */
  bundleGzipKb: number;
};

export type Summary = {
  formatVersion: 1;
  createdAt: string;
  runs: number;
  responses: number;
  truncatedResponses: number;
  environment: { node: string; os: string; cpu: string; memoryGb: number };
  baseline: ArmSummary;
  validated: ArmSummary;
  /** Component baseline vẽ ổn nhưng bản validate thay bằng dự phòng. */
  wronglyReplaced: {
    count: number;
    /** Mẫu số: số component baseline vẽ ổn. */
    usableComponents: number;
    pct: number;
  };
};
