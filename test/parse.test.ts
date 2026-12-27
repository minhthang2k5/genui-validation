import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parse } from "../src/parse";

const root = new URL("./fixtures/", import.meta.url);
const read = (name: string, file: string) =>
  JSON.parse(readFileSync(new URL(`${name}/${file}`, root), "utf8"));
const names = readdirSync(root).sort();

describe.each(names)("%s", (name) => {
  const chunks: string[] = read(name, "chunks.json");

  test("ra đúng parsed.json", () => {
    expect(parse(chunks)).toEqual(read(name, "parsed.json"));
  });

  test("cách chia chunk không đổi kết quả", () => {
    expect(parse([...chunks.join("")])).toEqual(parse(chunks));
  });

  test("cắt ở bất kỳ đâu cũng không ném lỗi, và chỉ giữ component trọn vẹn", () => {
    const text = chunks.join("");
    const full = parse([text]).components;
    for (let i = 0; i <= text.length; i++) {
      const got = parse([text.slice(0, i)]).components;
      expect(got).toEqual(full.slice(0, got.length));
    }
  });
});

const text = { type: "Text", text: "a" };

test("dấu ngoặc và dấu nháy trong chuỗi không làm lệch", () => {
  const tricky = { type: "Text", text: 'a } ] { [ " \\ ``` b' };
  expect(parse([JSON.stringify({ components: [tricky] })]).components).toEqual([tricky]);
  const cut = JSON.stringify({ components: [tricky, text] }).slice(0, -4);
  expect(parse([cut])).toEqual({ components: [tricky], truncated: true, error: null });
});

test("có trường khác đứng trước components", () => {
  expect(parse(['{"note":{"components":[1]},"components":[{"type":"Text","text":"a"},{"ty'])).toEqual({
    components: [text],
    truncated: true,
    error: null,
  });
});

test("JSON sai cú pháp thì báo lỗi, không tự sửa", () => {
  expect(parse(['{"components":[{"type":"Text","text":"a"},]}'])).toEqual({
    components: [],
    truncated: false,
    error: "invalid JSON",
  });
});

test("không có mảng components", () => {
  for (const s of ["", '{"ui":[]}', '{"components":{}}', '[{"type":"Text","text":"a"}]']) {
    expect(parse([s])).toMatchObject({ components: [], error: "no components array" });
  }
});

test("không kiểm tra nội dung phần tử", () => {
  expect(parse(['{"components":[null,1,"x"]}']).components).toEqual([null, 1, "x"]);
});
