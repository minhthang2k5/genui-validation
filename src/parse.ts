import type { Parse, ParseResult } from "./types";

// Luật ở CONTRACT.md mục 2. Hai bản dùng chung hàm này nên ở đây chỉ tách JSON
// ra khỏi phần chữ bao quanh và cứu phần đã nhận trọn, không sửa hay kiểm tra nội dung.

const NO_ARRAY = "no components array";
const INVALID = "invalid JSON";

/** Vị trí ngay sau dấu đóng khớp với dấu mở ở `start`, hoặc -1 nếu chưa đóng. */
function endOfValue(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') {
        inString = false;
        if (depth === 0) return i + 1;
      }
    } else if (c === '"') inString = true;
    else if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

/** Vị trí ngay sau dấu [ của mảng components ở cấp ngoài cùng, hoặc -1. */
function startOfArray(text: string, objectStart: number): number {
  let i = objectStart + 1;
  while (i < text.length) {
    const c = text[i]!;
    if (c === '"') {
      const end = endOfValue(text, i);
      if (end === -1) return -1;
      if (text.slice(i, end) === '"components"') {
        const m = /^\s*:\s*\[/.exec(text.slice(end));
        if (m) return end + m[0].length;
      }
      i = end;
    } else if (c === "{" || c === "[") {
      const end = endOfValue(text, i);
      if (end === -1) return -1;
      i = end;
    } else i++;
  }
  return -1;
}

/** JSON bị cắt: giữ các object đã đóng trong mảng components, bỏ phần dở. */
function salvage(text: string, objectStart: number): ParseResult {
  let i = startOfArray(text, objectStart);
  if (i === -1) return { components: [], truncated: true, error: NO_ARRAY };

  const components: unknown[] = [];
  while (i < text.length) {
    if (/[\s,]/.test(text[i]!)) {
      i++;
      continue;
    }
    if (text[i] !== "{") break;
    const end = endOfValue(text, i);
    if (end === -1) break;
    try {
      components.push(JSON.parse(text.slice(i, end)));
    } catch {
      return { components: [], truncated: true, error: INVALID };
    }
    i = end;
  }
  return { components, truncated: true, error: null };
}

export const parse: Parse = (chunks) => {
  const text = chunks.join("");
  const start = text.indexOf("{");
  if (start === -1) return { components: [], truncated: false, error: NO_ARRAY };

  const end = endOfValue(text, start);
  if (end === -1) return salvage(text, start);

  let body: unknown;
  try {
    body = JSON.parse(text.slice(start, end));
  } catch {
    return { components: [], truncated: false, error: INVALID };
  }
  const components = (body as { components?: unknown }).components;
  return Array.isArray(components)
    ? { components, truncated: false, error: null }
    : { components: [], truncated: false, error: NO_ARRAY };
};
