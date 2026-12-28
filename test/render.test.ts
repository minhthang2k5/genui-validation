// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { render, unmount } from "../src/render";
import { renderBaseline } from "../src/render-core";
import { validateComponent } from "../src/schema";
import type { ParseResult, Verdict } from "../src/types";

const fixturesRoot = join(import.meta.dirname, "fixtures");
const fixtureNames = readdirSync(fixturesRoot).sort();
const readFixture = (name: string, file: string) =>
  readFileSync(join(fixturesRoot, name, file), "utf8");

let container: HTMLDivElement | null = null;

afterEach(() => {
  if (container) {
    unmount(container);
    container.remove();
    container = null;
  }
});

function createContainer(): HTMLDivElement {
  container = document.createElement("div");
  document.body.appendChild(container);
  return container;
}

describe("render() trên 6 bộ dữ liệu mẫu trong test/fixtures/", () => {
  describe.each(fixtureNames)("%s", (name) => {
    const parsed = JSON.parse(readFixture(name, "parsed.json")) as ParseResult;
    const expected = JSON.parse(readFixture(name, "expected.json")) as {
      baseline: Verdict;
      validated: Verdict;
    };

    test.each([
      { arm: "baseline" as const, validate: false },
      { arm: "validated" as const, validate: true },
    ])("bản $arm khớp với expected.json", ({ arm, validate }) => {
      const el = createContainer();
      render(parsed, { validate }, el);

      const frames = [...el.querySelectorAll("[data-component]")];
      const verdict = expected[arm];

      expect(
        frames.map((frame) => ({
          index: Number(frame.getAttribute("data-index")),
          component: frame.getAttribute("data-component"),
          error: frame.querySelector("[data-render-error]") !== null,
          fallback: frame.querySelector("[data-fallback]") !== null,
        })),
      ).toEqual(
        verdict.components.map((c) => ({
          index: c.index,
          component: c.component,
          error: c.reasons.includes("render-error"),
          fallback: c.fallback,
        })),
      );

      // Kiểm tra không bị hiển thị undefined/NaN/[object Object] khi kỳ vọng không vỡ
      if (!verdict.broken) {
        const text = el.textContent ?? "";
        expect(text).not.toMatch(/\b(undefined|NaN)\b|\[object Object\]/);
      }
    });
  });

  test("01-all-valid vẽ đủ thẻ HTML theo mục 3 của CONTRACT.md", () => {
    const parsed = JSON.parse(
      readFixture("01-all-valid", "parsed.json"),
    ) as ParseResult;
    const el = createContainer();
    render(parsed, { validate: true }, el);

    // Text (heading)
    const textFrame = el.querySelector('[data-component="Text"]');
    expect(textFrame?.querySelector("h2")?.textContent).toBe("Doanh thu tháng 11");

    // Button
    const btnFrame = el.querySelector('[data-component="Button"]');
    expect(btnFrame?.querySelector("button")?.textContent).toBe("Tải báo cáo");

    // Card
    const cardFrame = el.querySelector('[data-component="Card"]');
    expect(cardFrame?.querySelector("h3")?.textContent).toBe("Tổng đơn");
    expect(cardFrame?.querySelector("p")?.textContent).toBe("128 đơn");
    expect(cardFrame?.querySelector("footer")?.textContent).toBe(
      "Cập nhật hôm nay",
    );

    // Table
    const tableFrame = el.querySelector('[data-component="Table"]');
    expect(tableFrame?.querySelectorAll("thead th")).toHaveLength(2);
    const bodyRows = [...(tableFrame?.querySelectorAll("tbody tr") ?? [])];
    expect(bodyRows).toHaveLength(2);
    for (const row of bodyRows) {
      expect(row.querySelectorAll("td")).toHaveLength(2);
    }

    // List
    const listFrame = el.querySelector('[data-component="List"]');
    expect(listFrame?.querySelector("ul")).not.toBeNull();
    const listItems = [...(listFrame?.querySelectorAll("li") ?? [])];
    expect(listItems.map((li) => li.textContent)).toEqual(["Trà", "Cà phê"]);

    // Form
    const formFrame = el.querySelector('[data-component="Form"]');
    expect(formFrame?.querySelector("form")).not.toBeNull();
    expect(formFrame?.querySelectorAll("label")).toHaveLength(2);
    expect(formFrame?.querySelector('input[name="email"][type="email"]')).not.toBeNull();
    const select = formFrame?.querySelector('select[name="size"]');
    expect(select?.querySelectorAll("option")).toHaveLength(2);
    expect(formFrame?.querySelector('button[type="submit"]')?.textContent).toBe(
      "Gửi",
    );

    // Chart
    const chartFrame = el.querySelector('[data-component="Chart"]');
    const svg = chartFrame?.querySelector("svg");
    expect(svg).not.toBeNull();
    const points = [...(svg?.querySelectorAll("[data-point]") ?? [])];
    expect(points).toHaveLength(2);
    expect(points.map((p) => Number(p.getAttribute("data-value")))).toEqual([
      12, 18,
    ]);

    // Alert
    const alertFrame = el.querySelector('[data-component="Alert"]');
    expect(alertFrame?.querySelector('[role="alert"]')?.textContent).toBe(
      "Sắp hết hàng",
    );
  });

  test("03-number-as-string: baseline vẫn vẽ Chart có data-point hợp lệ, validated thay bằng dự phòng", () => {
    const parsed = JSON.parse(
      readFixture("03-number-as-string", "parsed.json"),
    ) as ParseResult;

    const el = createContainer();
    render(parsed, { validate: false }, el);
    const basePoints = [
      ...el.querySelectorAll('[data-component="Chart"] svg [data-point]'),
    ];
    expect(basePoints).toHaveLength(2);
    for (const p of basePoints) {
      expect(Number.isFinite(Number(p.getAttribute("data-value")))).toBe(true);
    }
    expect(el.innerHTML).not.toContain("NaN");

    render(parsed, { validate: true }, el);
    const valChart = el.querySelector('[data-component="Chart"]');
    expect(valChart?.querySelector("[data-fallback]")).not.toBeNull();
  });

  test("06-not-json: baseline trống trơn, validated có khung response data-index=-1 chứa dự phòng", () => {
    const parsed = JSON.parse(
      readFixture("06-not-json", "parsed.json"),
    ) as ParseResult;

    const el = createContainer();
    render(parsed, { validate: false }, el);
    expect(el.innerHTML).toBe("");

    render(parsed, { validate: true }, el);
    const frame = el.querySelector('[data-component="response"][data-index="-1"]');
    expect(frame).not.toBeNull();
    expect(frame?.querySelector("[data-fallback]")).not.toBeNull();
  });
});

describe("validateComponent() — luật Zod schema trong CONTRACT.md", () => {
  test("bỏ qua trường thừa, không từ chối", () => {
    const res = validateComponent({
      type: "Button",
      label: "Lưu",
      variant: "primary",
      extraUnknownProp: 123,
    });
    expect(res).toEqual({
      type: "Button",
      label: "Lưu",
      variant: "primary",
    });
  });

  test("từ chối chuỗi bắt buộc rỗng hoặc toàn khoảng trắng", () => {
    expect(validateComponent({ type: "Text", text: "" })).toBeNull();
    expect(validateComponent({ type: "Text", text: "   \t\n " })).toBeNull();
    expect(validateComponent({ type: "Button", label: "   " })).toBeNull();
    expect(
      validateComponent({ type: "Card", title: "OK", body: "  " }),
    ).toBeNull();
    expect(
      validateComponent({ type: "Alert", level: "info", message: "" }),
    ).toBeNull();
    expect(
      validateComponent({ type: "List", items: ["OK", "   "] }),
    ).toBeNull();
  });

  test("không tự đổi kiểu (no coercion)", () => {
    expect(
      validateComponent({
        type: "Chart",
        kind: "bar",
        points: [{ label: "A", value: "10" }],
      }),
    ).toBeNull();
    expect(
      validateComponent({
        type: "List",
        items: ["A"],
        ordered: "true",
      }),
    ).toBeNull();
    expect(validateComponent({ type: "Text", text: 123 })).toBeNull();
  });

  test("Table kiểm tra columns >= 1, rows >= 1, đủ số ô và số hữu hạn", () => {
    expect(
      validateComponent({
        type: "Table",
        columns: ["A", "B"],
        rows: [["x", 1]],
      }),
    ).not.toBeNull();

    // Lệch số cột
    expect(
      validateComponent({
        type: "Table",
        columns: ["A", "B"],
        rows: [["x"]],
      }),
    ).toBeNull();

    // Thiếu dòng hoặc cột
    expect(
      validateComponent({ type: "Table", columns: [], rows: [[]] }),
    ).toBeNull();
    expect(
      validateComponent({ type: "Table", columns: ["A"], rows: [] }),
    ).toBeNull();

    // Số không hữu hạn
    expect(
      validateComponent({
        type: "Table",
        columns: ["A"],
        rows: [[Number.NaN]],
      }),
    ).toBeNull();
  });

  test("Form kiểm tra select bắt buộc có options >= 1", () => {
    expect(
      validateComponent({
        type: "Form",
        fields: [
          {
            name: "role",
            label: "Vai trò",
            inputType: "select",
            options: ["A", "B"],
          },
        ],
        submitLabel: "Gửi",
      }),
    ).not.toBeNull();

    expect(
      validateComponent({
        type: "Form",
        fields: [{ name: "role", label: "Vai trò", inputType: "select" }],
        submitLabel: "Gửi",
      }),
    ).toBeNull();

    expect(
      validateComponent({
        type: "Form",
        fields: [
          { name: "role", label: "Vai trò", inputType: "select", options: [] },
        ],
        submitLabel: "Gửi",
      }),
    ).toBeNull();
  });

  test("Chart kiểm tra kind và value hữu hạn", () => {
    expect(
      validateComponent({
        type: "Chart",
        kind: "line",
        points: [{ label: "T1", value: 0 }],
      }),
    ).not.toBeNull();
    expect(
      validateComponent({
        type: "Chart",
        kind: "pie",
        points: [{ label: "T1", value: 1 }],
      }),
    ).toBeNull();
    expect(
      validateComponent({
        type: "Chart",
        kind: "bar",
        points: [{ label: "T1", value: Number.POSITIVE_INFINITY }],
      }),
    ).toBeNull();
    expect(
      validateComponent({
        type: "Chart",
        kind: "bar",
        points: [],
      }),
    ).toBeNull();
  });

  test("từ chối phần tử không phải object hoặc type lạ", () => {
    expect(validateComponent(null)).toBeNull();
    expect(validateComponent("Text")).toBeNull();
    expect(validateComponent({ type: "Carousel" })).toBeNull();
  });
});

describe("Các tình huống biên khi render", () => {
  test("Chart loại line (1 điểm, giá trị 0, giá trị âm) và List có thứ tự", () => {
    const el = createContainer();
    const parsed: ParseResult = {
      components: [
        {
          type: "Chart",
          kind: "line",
          title: "Biến động",
          points: [
            { label: "T1", value: -5 },
            { label: "T2", value: 0 },
            { label: "T3", value: 10 },
          ],
        },
        {
          type: "Chart",
          kind: "line",
          points: [{ label: "Một điểm", value: 0 }],
        },
        {
          type: "List",
          items: ["Bước 1", "Bước 2"],
          ordered: true,
        },
        {
          type: "Text",
          text: "Đoạn văn thường",
        },
      ],
      truncated: false,
      error: null,
    };

    render(parsed, { validate: true }, el);
    expect(el.querySelectorAll("[data-fallback]")).toHaveLength(0);
    expect(el.querySelectorAll("svg circle[data-point]")).toHaveLength(4);
    expect(el.querySelector("svg polyline")).not.toBeNull();
    expect(el.innerHTML).not.toContain("NaN");
    expect(el.querySelector("ol")).not.toBeNull();
    expect(el.querySelector('[data-component="Text"] p')?.textContent).toBe(
      "Đoạn văn thường",
    );
  });

  test("tái sử dụng cùng container qua nhiều lần render (lỗi -> hợp lệ -> rỗng) không bị kẹt ErrorBoundary", () => {
    const el = createContainer();

    // Lần 1: lỗi (Table thiếu rows)
    render(
      {
        components: [{ type: "Table", columns: ["A"] }],
        truncated: false,
        error: null,
      },
      { validate: false },
      el,
    );
    expect(el.querySelector("[data-render-error]")).not.toBeNull();

    // Lần 2: hợp lệ trên cùng container và cùng index 0
    render(
      {
        components: [{ type: "Table", columns: ["A"], rows: [["1"]] }],
        truncated: false,
        error: null,
      },
      { validate: false },
      el,
    );
    expect(el.querySelector("[data-render-error]")).toBeNull();
    expect(el.querySelector("tbody td")?.textContent).toBe("1");

    // Lần 3: rỗng ở baseline
    render(
      { components: [], truncated: false, error: "empty" },
      { validate: false },
      el,
    );
    expect(el.innerHTML).toBe("");
  });

  test("phần tử null/primitive trong components được bọc unknown", () => {
    const el = createContainer();
    const parsed: ParseResult = {
      components: [null, 42],
      truncated: false,
      error: null,
    };

    render(parsed, { validate: false }, el);
    expect(el.querySelectorAll('[data-component="unknown"]')).toHaveLength(2);
    expect(el.querySelectorAll("[data-render-error]")).toHaveLength(2);

    render(parsed, { validate: true }, el);
    expect(el.querySelectorAll('[data-component="unknown"]')).toHaveLength(2);
    expect(el.querySelectorAll("[data-fallback]")).toHaveLength(2);
  });

  test("renderBaseline (không import Zod) cho kết quả DOM giống render(..., { validate: false })", () => {
    const parsed = JSON.parse(
      readFixture("01-all-valid", "parsed.json"),
    ) as ParseResult;

    const c1 = createContainer();
    render(parsed, { validate: false }, c1);
    const html1 = c1.innerHTML;
    unmount(c1);
    c1.remove();

    const c2 = createContainer();
    renderBaseline(parsed, c2);
    const html2 = c2.innerHTML;

    expect(html2).toBe(html1);
  });
});
