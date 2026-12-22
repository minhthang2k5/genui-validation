// Kiểm tra dữ liệu mẫu tự khớp với nhau và với CONTRACT.md.
// Không test code của A, B, C: mỗi người viết test riêng dựa trên cùng dữ liệu này.
import { readdirSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, test } from "vitest";
import type { ParseResult, UIComponent, Verdict } from "../src/types";

const root = new URL("./fixtures/", import.meta.url);
const names = readdirSync(root).sort();
const read = (name: string, file: string) =>
  readFileSync(new URL(`${name}/${file}`, root), "utf8");

const TYPES: Record<UIComponent["type"], true> = {
  Text: true, Button: true, Card: true, Table: true,
  List: true, Form: true, Chart: true, Alert: true,
};

test("có đủ 6 tình huống", () => {
  expect(names).toHaveLength(6);
});

test("01-all-valid có đủ 8 loại component", () => {
  const parsed = JSON.parse(read("01-all-valid", "parsed.json")) as ParseResult;
  const seen = parsed.components.map((c) => (c as UIComponent).type);
  expect([...seen].sort()).toEqual(Object.keys(TYPES).sort());
});

describe.each(names)("%s", (name) => {
  const text = (JSON.parse(read(name, "chunks.json")) as string[]).join("");
  const parsed = JSON.parse(read(name, "parsed.json")) as ParseResult;
  const expected = JSON.parse(read(name, "expected.json")) as {
    baseline: Verdict;
    validated: Verdict;
  };

  test("chunks khớp với parsed", () => {
    const start = text.indexOf("{");
    if (parsed.error !== null) {
      expect(start).toBe(-1);
      expect(parsed.components).toEqual([]);
    } else if (parsed.truncated) {
      expect(() => JSON.parse(text.slice(start))).toThrow();
      for (const c of parsed.components) expect(text).toContain(JSON.stringify(c));
    } else {
      const body = JSON.parse(text.slice(start, text.lastIndexOf("}") + 1));
      expect(body.components).toEqual(parsed.components);
    }
  });

  test.each(["baseline", "validated"] as const)("HTML %s khớp với expected", (arm) => {
    const { document } = new JSDOM(read(name, `${arm}.html`)).window;
    const frames = [...document.querySelectorAll("[data-component]")];
    const verdict = expected[arm];

    expect(
      frames.map((f) => ({
        index: Number(f.getAttribute("data-index")),
        component: f.getAttribute("data-component"),
        error: f.querySelector("[data-render-error]") !== null,
        fallback: f.querySelector("[data-fallback]") !== null,
      })),
    ).toEqual(
      verdict.components.map((c) => ({
        index: c.index,
        component: c.component,
        error: c.reasons.includes("render-error"),
        fallback: c.fallback,
      })),
    );
    expect(verdict.broken).toBe(
      verdict.components.length === 0 || verdict.components.some((c) => c.broken),
    );
  });

  test("số khung khớp với số component đã parse", () => {
    const n = parsed.components.length;
    expect(expected.baseline.components).toHaveLength(n);
    expect(expected.validated.components).toHaveLength(Math.max(n, 1));
    parsed.components.forEach((c, i) => {
      const type = (c as { type: string }).type;
      expect(expected.baseline.components[i]?.component).toBe(type in TYPES ? type : "unknown");
    });
  });
});
