import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Spread, Summary } from "../src/types";

// Đối chiếu các con số trong REPORT.md với results/summary.json và results/breakdown.json.
// Kiểm tra theo đúng dòng bảng / ngữ cảnh để tránh khớp nhầm các số nhỏ như 0 hoặc 10,
// đồng thời kiểm tra cả min–max spread và bảng phân rã nguyên nhân lỗi.

const ROOT_DIR = path.resolve(import.meta.dirname, "..");

export type Breakdown = {
  baseline: {
    brokenFromParseError: number;
    brokenFromComponent: number;
  };
  validated: {
    brokenFromParseError: number;
    brokenFromComponent: number;
  };
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function numberVariants(value: number): string[] {
  const candidates = new Set<string>();
  candidates.add(String(value));
  candidates.add(value.toFixed(1));
  candidates.add(value.toFixed(2));
  if (Number.isInteger(value)) {
    candidates.add(String(Math.trunc(value)));
  }
  for (const s of [...candidates]) {
    candidates.add(s.replace(".", ","));
  }
  return [...candidates];
}

function textContainsNumber(text: string, value: number): boolean {
  for (const variant of numberVariants(value)) {
    const re = new RegExp(`(?<![\\d.,])${escapeRegex(variant)}(?![\\d.,])`);
    if (re.test(text)) return true;
  }
  return false;
}

/** Tìm dòng bảng markdown (bắt đầu bằng `|`) có ô đầu khớp `rowPattern`, trả về mảng các ô. */
function findTableRowCells(lines: readonly string[], rowPattern: RegExp): string[] | null {
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    const cells = trimmed
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.trim());
    if (cells[0] && rowPattern.test(cells[0])) {
      return cells;
    }
  }
  return null;
}

function checkSpreadInCell(
  cell: string | undefined,
  label: string,
  s: Spread,
  errors: string[],
  requireMinMax: boolean,
) {
  if (!cell) {
    errors.push(`Thiếu ô bảng cho ${label}`);
    return;
  }
  if (!textContainsNumber(cell, s.median)) {
    errors.push(`${label}: không thấy median ${s.median} trong ô "${cell}"`);
  }
  if (requireMinMax || s.min !== s.max) {
    if (!textContainsNumber(cell, s.min)) {
      errors.push(`${label}: không thấy min ${s.min} trong ô "${cell}"`);
    }
    if (!textContainsNumber(cell, s.max)) {
      errors.push(`${label}: không thấy max ${s.max} trong ô "${cell}"`);
    }
  }
}

export function verifyReport(
  report: string,
  summary: Summary,
  breakdown?: Breakdown,
): { ok: boolean; errors: string[]; checkedCount: number } {
  const errors: string[] = [];
  let checkedCount = 0;
  const lines = report.split(/\r?\n/);

  const placeholders = report.match(/\[(SỐ|CHỜ)[^\]]*\]/g);
  if (placeholders && placeholders.length > 0) {
    errors.push(
      `REPORT.md vẫn còn ${placeholders.length} chỗ trống chưa điền: ${placeholders.slice(0, 5).join(", ")}`,
    );
  }

  // 1. Kiểm tra bảng kết quả chính (cột 1: Baseline, cột 2: Validate)
  const brokenRow = findTableRowCells(lines, /^Response vỡ/i);
  if (!brokenRow) {
    errors.push('Không tìm thấy dòng bảng "Response vỡ (%)" trong REPORT.md');
  } else {
    checkedCount += 2;
    checkSpreadInCell(brokenRow[1], "baseline.brokenResponsesPct", summary.baseline.brokenResponsesPct, errors, false);
    checkSpreadInCell(brokenRow[2], "validated.brokenResponsesPct", summary.validated.brokenResponsesPct, errors, false);
  }

  const ciRow = findTableRowCells(lines, /^Khoảng tin cậy 95%/i);
  if (!ciRow) {
    errors.push('Không tìm thấy dòng bảng "Khoảng tin cậy 95% (%)" trong REPORT.md');
  } else {
    checkedCount += 4;
    if (!ciRow[1] || !textContainsNumber(ciRow[1], summary.baseline.brokenResponsesCi95[0]) || !textContainsNumber(ciRow[1], summary.baseline.brokenResponsesCi95[1])) {
      errors.push(`baseline.brokenResponsesCi95: kỳ vọng [${summary.baseline.brokenResponsesCi95.join(", ")}] trong ô "${ciRow[1] ?? ""}"`);
    }
    if (!ciRow[2] || !textContainsNumber(ciRow[2], summary.validated.brokenResponsesCi95[0]) || !textContainsNumber(ciRow[2], summary.validated.brokenResponsesCi95[1])) {
      errors.push(`validated.brokenResponsesCi95: kỳ vọng [${summary.validated.brokenResponsesCi95.join(", ")}] trong ô "${ciRow[2] ?? ""}"`);
    }
  }

  const fallbackRow = findTableRowCells(lines, /^Response có component dự phòng/i);
  if (!fallbackRow) {
    errors.push('Không tìm thấy dòng bảng "Response có component dự phòng (%)" trong REPORT.md');
  } else {
    checkedCount += 2;
    checkSpreadInCell(fallbackRow[1], "baseline.fallbackResponsesPct", summary.baseline.fallbackResponsesPct, errors, false);
    checkSpreadInCell(fallbackRow[2], "validated.fallbackResponsesPct", summary.validated.fallbackResponsesPct, errors, false);
  }

  const p50Row = findTableRowCells(lines, /^Độ trễ p50/i);
  if (!p50Row) {
    errors.push('Không tìm thấy dòng bảng "Độ trễ p50" trong REPORT.md');
  } else {
    checkedCount += 6;
    checkSpreadInCell(p50Row[1], "baseline.latencyP50Ms", summary.baseline.latencyP50Ms, errors, true);
    checkSpreadInCell(p50Row[2], "validated.latencyP50Ms", summary.validated.latencyP50Ms, errors, true);
  }

  const p95Row = findTableRowCells(lines, /^Độ trễ p95/i);
  if (!p95Row) {
    errors.push('Không tìm thấy dòng bảng "Độ trễ p95" trong REPORT.md');
  } else {
    checkedCount += 6;
    checkSpreadInCell(p95Row[1], "baseline.latencyP95Ms", summary.baseline.latencyP95Ms, errors, true);
    checkSpreadInCell(p95Row[2], "validated.latencyP95Ms", summary.validated.latencyP95Ms, errors, true);
  }

  const bundleRow = findTableRowCells(lines, /^JS gzip/i);
  if (!bundleRow) {
    errors.push('Không tìm thấy dòng bảng "JS gzip (KB)" trong REPORT.md');
  } else {
    checkedCount += 2;
    if (!bundleRow[1] || !textContainsNumber(bundleRow[1], summary.baseline.bundleGzipKb)) {
      errors.push(`baseline.bundleGzipKb: kỳ vọng ${summary.baseline.bundleGzipKb} trong ô "${bundleRow[1] ?? ""}"`);
    }
    if (!bundleRow[2] || !textContainsNumber(bundleRow[2], summary.validated.bundleGzipKb)) {
      errors.push(`validated.bundleGzipKb: kỳ vọng ${summary.validated.bundleGzipKb} trong ô "${bundleRow[2] ?? ""}"`);
    }
  }

  // 2. Kiểm tra dòng "Component dùng được bị thay nhầm"
  const replacedLine = lines.find((l) => /^Component dùng được bị thay nhầm:/i.test(l.trim()));
  if (!replacedLine) {
    errors.push('Không tìm thấy dòng "Component dùng được bị thay nhầm" trong REPORT.md');
  } else {
    checkedCount += 3;
    for (const [name, val] of [
      ["wronglyReplaced.count", summary.wronglyReplaced.count],
      ["wronglyReplaced.usableComponents", summary.wronglyReplaced.usableComponents],
      ["wronglyReplaced.pct", summary.wronglyReplaced.pct],
    ] as const) {
      if (!textContainsNumber(replacedLine, val)) {
        errors.push(`${name}: kỳ vọng ${val} trên dòng "${replacedLine.trim()}"`);
      }
    }
  }

  // 3. Kiểm tra tổng số lượt chạy trong mục Thiết lập
  const runsLine = lines.find((l) => /tổng\s+\d+\s+lần/i.test(l));
  checkedCount += 1;
  if (!runsLine || !textContainsNumber(runsLine, summary.runs)) {
    errors.push(`runs: không thấy "tổng ${summary.runs} lần" trong REPORT.md`);
  }

  // 4. Kiểm tra bảng phân rã nguyên nhân từ breakdown.json (nếu có)
  if (breakdown) {
    const parseErrRow = findTableRowCells(lines, /^JSON không đọc được/i);
    if (!parseErrRow) {
      errors.push('Không tìm thấy dòng bảng "JSON không đọc được" trong REPORT.md');
    } else {
      checkedCount += 2;
      if (!parseErrRow[1] || !textContainsNumber(parseErrRow[1], breakdown.baseline.brokenFromParseError)) {
        errors.push(`breakdown.baseline.brokenFromParseError: kỳ vọng ${breakdown.baseline.brokenFromParseError} trong ô "${parseErrRow[1] ?? ""}"`);
      }
      if (!parseErrRow[2] || !textContainsNumber(parseErrRow[2], breakdown.validated.brokenFromParseError)) {
        errors.push(`breakdown.validated.brokenFromParseError: kỳ vọng ${breakdown.validated.brokenFromParseError} trong ô "${parseErrRow[2] ?? ""}"`);
      }
    }

    const compErrRow = findTableRowCells(lines, /^JSON đọc được, component sai/i);
    if (!compErrRow) {
      errors.push('Không tìm thấy dòng bảng "JSON đọc được, component sai" trong REPORT.md');
    } else {
      checkedCount += 2;
      if (!compErrRow[1] || !textContainsNumber(compErrRow[1], breakdown.baseline.brokenFromComponent)) {
        errors.push(`breakdown.baseline.brokenFromComponent: kỳ vọng ${breakdown.baseline.brokenFromComponent} trong ô "${compErrRow[1] ?? ""}"`);
      }
      if (!compErrRow[2] || !textContainsNumber(compErrRow[2], breakdown.validated.brokenFromComponent)) {
        errors.push(`breakdown.validated.brokenFromComponent: kỳ vọng ${breakdown.validated.brokenFromComponent} trong ô "${compErrRow[2] ?? ""}"`);
      }
    }
  }

  return { ok: errors.length === 0, errors, checkedCount };
}

function main() {
  const summaryPath = path.join(ROOT_DIR, "results", "summary.json");
  const breakdownPath = path.join(ROOT_DIR, "results", "breakdown.json");
  const reportPath = path.join(ROOT_DIR, "REPORT.md");

  if (!existsSync(summaryPath)) {
    console.error("Không tìm thấy results/summary.json. Hãy chạy `npm run measure -- --official` trước.");
    process.exit(1);
  }
  if (!existsSync(reportPath)) {
    console.error("Không tìm thấy REPORT.md.");
    process.exit(1);
  }

  const summary = JSON.parse(readFileSync(summaryPath, "utf8")) as Summary;
  const breakdown = existsSync(breakdownPath)
    ? (JSON.parse(readFileSync(breakdownPath, "utf8")) as Breakdown)
    : undefined;
  const report = readFileSync(reportPath, "utf8");

  const result = verifyReport(report, summary, breakdown);
  if (!result.ok) {
    console.error("check-numbers THẤT BẠI:");
    for (const e of result.errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(
    `check-numbers THÀNH CÔNG: tất cả ${result.checkedCount} giá trị trong REPORT.md khớp đúng ngữ cảnh với results/summary.json${breakdown ? " và results/breakdown.json" : ""}.`,
  );
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isEntrypoint) {
  main();
}
