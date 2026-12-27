import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Summary } from "../src/types";

// Đối chiếu các con số trong REPORT.md với results/summary.json.
// Chấp nhận cả dấu chấm (.) và dấu phẩy (,) làm dấu thập phân trong văn bản tiếng Việt.

const ROOT_DIR = path.resolve(import.meta.dirname, "..");

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function numberVariants(value: number): string[] {
  const candidates = new Set<string>();
  const raw = String(value);
  candidates.add(raw);
  candidates.add(value.toFixed(1));
  candidates.add(value.toFixed(2));
  if (Number.isInteger(value)) {
    candidates.add(String(Math.trunc(value)));
  }
  const withComma = [...candidates].map((s) => s.replace(".", ","));
  for (const s of withComma) candidates.add(s);
  return [...candidates];
}

function reportContainsNumber(report: string, value: number): boolean {
  for (const variant of numberVariants(value)) {
    const re = new RegExp(`(?<![\\d.,])${escapeRegex(variant)}(?![\\d.,])`);
    if (re.test(report)) return true;
  }
  return false;
}

function main() {
  const summaryPath = path.join(ROOT_DIR, "results", "summary.json");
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
  const report = readFileSync(reportPath, "utf8");

  const errors: string[] = [];

  const placeholders = report.match(/\[(SỐ|CHỜ)[^\]]*\]/g);
  if (placeholders && placeholders.length > 0) {
    errors.push(`REPORT.md vẫn còn ${placeholders.length} chỗ trống chưa điền: ${placeholders.slice(0, 5).join(", ")}`);
  }

  const checks: Array<{ label: string; value: number }> = [
    { label: "runs", value: summary.runs },
    { label: "responses", value: summary.responses },
    { label: "baseline.brokenResponsesPct.median", value: summary.baseline.brokenResponsesPct.median },
    { label: "baseline.brokenResponsesCi95[0]", value: summary.baseline.brokenResponsesCi95[0] },
    { label: "baseline.brokenResponsesCi95[1]", value: summary.baseline.brokenResponsesCi95[1] },
    { label: "validated.brokenResponsesPct.median", value: summary.validated.brokenResponsesPct.median },
    { label: "validated.brokenResponsesCi95[0]", value: summary.validated.brokenResponsesCi95[0] },
    { label: "validated.brokenResponsesCi95[1]", value: summary.validated.brokenResponsesCi95[1] },
    { label: "validated.fallbackResponsesPct.median", value: summary.validated.fallbackResponsesPct.median },
    { label: "baseline.latencyP50Ms.median", value: summary.baseline.latencyP50Ms.median },
    { label: "baseline.latencyP95Ms.median", value: summary.baseline.latencyP95Ms.median },
    { label: "validated.latencyP50Ms.median", value: summary.validated.latencyP50Ms.median },
    { label: "validated.latencyP95Ms.median", value: summary.validated.latencyP95Ms.median },
    { label: "baseline.bundleGzipKb", value: summary.baseline.bundleGzipKb },
    { label: "validated.bundleGzipKb", value: summary.validated.bundleGzipKb },
    { label: "wronglyReplaced.count", value: summary.wronglyReplaced.count },
    { label: "wronglyReplaced.usableComponents", value: summary.wronglyReplaced.usableComponents },
    { label: "wronglyReplaced.pct", value: summary.wronglyReplaced.pct },
  ];

  for (const check of checks) {
    if (!reportContainsNumber(report, check.value)) {
      errors.push(`Thiếu hoặc lệch số ${check.label} = ${check.value} trong REPORT.md`);
    }
  }

  if (errors.length > 0) {
    console.error("check-numbers THẤT BẠI:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(`check-numbers THÀNH CÔNG: tất cả ${checks.length} số liệu trong REPORT.md khớp với results/summary.json.`);
}

main();
