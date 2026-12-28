import { readdirSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, test } from "vitest";
import { judge } from "../src/oracle";
import type { Verdict } from "../src/types";

const fixturesRoot = new URL("./fixtures/", import.meta.url);
const fixtureNames = readdirSync(fixturesRoot).sort();

function domFromHtml(html: string): Element {
  const dom = new JSDOM(`<div id="root">${html}</div>`);
  return dom.window.document.getElementById("root")!;
}

describe("oracle trên 6 bộ dữ liệu mẫu (CONTRACT.md)", () => {
  describe.each(fixtureNames)("%s", (name) => {
    const expected = JSON.parse(
      readFileSync(new URL(`${name}/expected.json`, fixturesRoot), "utf8"),
    ) as { baseline: Verdict; validated: Verdict };

    test.each(["baseline", "validated"] as const)("%s khớp expected.json", (arm) => {
      const html = readFileSync(new URL(`${name}/${arm}.html`, fixturesRoot), "utf8");
      const verdict = judge(domFromHtml(html));
      expect(verdict).toEqual(expected[arm]);
    });
  });
});

describe("oracle các trường hợp biên cho 8 component", () => {
  test("container trống hoàn toàn -> broken với lý do empty", () => {
    expect(judge(domFromHtml(""))).toEqual({
      broken: true,
      reasons: ["empty"],
      components: [],
    });
  });

  test("bad-text: phát hiện undefined, NaN, [object Object] nhưng không báo nhầm từ tiếng Việt", () => {
    const ok = judge(
      domFromHtml('<div data-component="Text" data-index="0"><p>Nạn nhân và finance</p></div>'),
    );
    expect(ok.broken).toBe(false);

    for (const bad of ["Giá: undefined", "Tổng: NaN đ", "[object Object]"]) {
      const v = judge(
        domFromHtml(`<div data-component="Text" data-index="0"><p>${bad}</p></div>`),
      );
      expect(v.broken).toBe(true);
      expect(v.components[0]?.reasons).toContain("bad-text");
    }

    // Kiểm tra từng text node riêng biệt để ô NaN cạnh ô 12 không bị dính thành "NaN12"
    const adjacentCells = judge(
      domFromHtml(
        '<div data-component="Table" data-index="0"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>NaN</td><td>12</td></tr></tbody></table></div>',
      ),
    );
    expect(adjacentCells.broken).toBe(true);
    expect(adjacentCells.components[0]?.reasons).toContain("bad-text");
  });

  test("Button không có chữ -> missing-part", () => {
    const v = judge(
      domFromHtml('<div data-component="Button" data-index="0"><button>   </button></div>'),
    );
    expect(v.broken).toBe(true);
    expect(v.components[0]?.reasons).toContain("missing-part");
  });

  test("Card thiếu p hoặc h3 rỗng -> missing-part", () => {
    const v = judge(
      domFromHtml('<div data-component="Card" data-index="0"><h3>Tiêu đề</h3><p></p></div>'),
    );
    expect(v.broken).toBe(true);
    expect(v.components[0]?.reasons).toContain("missing-part");
  });

  test("Table có dòng thiếu td -> missing-part", () => {
    const v = judge(
      domFromHtml(
        '<div data-component="Table" data-index="0"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table></div>',
      ),
    );
    expect(v.broken).toBe(true);
    expect(v.components[0]?.reasons).toContain("missing-part");
  });

  test("List có mục rỗng -> missing-part", () => {
    const v = judge(
      domFromHtml('<div data-component="List" data-index="0"><ul><li>Ổn</li><li> </li></ul></div>'),
    );
    expect(v.broken).toBe(true);
    expect(v.components[0]?.reasons).toContain("missing-part");
  });

  test("Form: label bằng thuộc tính for vẫn hợp lệ; select không có option -> missing-part", () => {
    const ok = judge(
      domFromHtml(
        '<div data-component="Form" data-index="0"><form><label for="f1">Tên</label><input id="f1" type="text"><button type="submit">Gửi</button></form></div>',
      ),
    );
    expect(ok.broken).toBe(false);

    const noOptions = judge(
      domFromHtml(
        '<div data-component="Form" data-index="0"><form><label>Cỡ<select name="s"></select></label><button type="submit">Gửi</button></form></div>',
      ),
    );
    expect(noOptions.broken).toBe(true);
    expect(noOptions.components[0]?.reasons).toContain("missing-part");

    const emptyLabelWithSelect = judge(
      domFromHtml(
        '<div data-component="Form" data-index="0"><form><label><select name="s"><option>Nhỏ</option></select></label><button type="submit">Gửi</button></form></div>',
      ),
    );
    expect(emptyLabelWithSelect.broken).toBe(true);
    expect(emptyLabelWithSelect.components[0]?.reasons).toContain("missing-part");
  });

  test("Chart: data-value không hữu hạn (NaN / Infinity / rỗng) -> missing-part", () => {
    for (const val of ["NaN", "Infinity", ""]) {
      const v = judge(
        domFromHtml(
          `<div data-component="Chart" data-index="0"><svg><rect data-point data-value="${val}"></rect></svg></div>`,
        ),
      );
      expect(v.broken).toBe(true);
      expect(v.components[0]?.reasons).toContain("missing-part");
    }
  });
});
