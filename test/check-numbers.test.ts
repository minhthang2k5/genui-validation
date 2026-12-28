import { describe, expect, test } from "vitest";
import { verifyReport, type Breakdown } from "../scripts/check-numbers";
import type { Summary } from "../src/types";

const sampleSummary: Summary = {
  formatVersion: 1,
  createdAt: "2026-12-28T00:00:00.000Z",
  runs: 10,
  responses: 300,
  truncatedResponses: 0,
  environment: { node: "v26.13.1", os: "win32", cpu: "test", memoryGb: 16 },
  baseline: {
    brokenResponsesPct: { median: 1.67, min: 1.67, max: 1.67 },
    brokenResponsesCi95: [0.33, 3.33],
    fallbackResponsesPct: { median: 0, min: 0, max: 0 },
    latencyP50Ms: { median: 2.5, min: 2.3, max: 2.8 },
    latencyP95Ms: { median: 5.1, min: 4.8, max: 5.6 },
    bundleGzipKb: 67.62,
  },
  validated: {
    brokenResponsesPct: { median: 0, min: 0, max: 0 },
    brokenResponsesCi95: [0, 0],
    fallbackResponsesPct: { median: 1.67, min: 1.67, max: 1.67 },
    latencyP50Ms: { median: 2.7, min: 2.5, max: 3.0 },
    latencyP95Ms: { median: 5.4, min: 5.0, max: 5.9 },
    bundleGzipKb: 91.24,
  },
  wronglyReplaced: {
    count: 0,
    usableComponents: 1585,
    pct: 0,
  },
};

const sampleBreakdown: Breakdown = {
  baseline: { brokenFromParseError: 5, brokenFromComponent: 0 },
  validated: { brokenFromParseError: 0, brokenFromComponent: 0 },
};

const validReport = `
Repo: https://github.com/minhthang2k5/genui-validation

Mỗi lần chạy là một process mới, tổng 10 lần.

| Số đo | Baseline | Validate |
|---|---|---|
| Response vỡ (%) | 1,67 | 0 |
| Khoảng tin cậy 95% (%) | 0,33–3,33 | 0–0 |
| Response có component dự phòng (%) | 0 | 1,67 |
| Độ trễ p50 (ms mỗi response) | 2,5 (2,3–2,8) | 2,7 (2,5–3,0) |
| Độ trễ p95 (ms mỗi response) | 5,1 (4,8–5,6) | 5,4 (5,0–5,9) |
| JS gzip (KB) | 67,62 | 91,24 |

Component dùng được bị thay nhầm: 0 trên 1585 (0 %).

| Nguyên nhân | Baseline vỡ | Validate vỡ |
|---|---|---|
| JSON không đọc được | 5 | 0 |
| JSON đọc được, component sai | 0 | 0 |
`;

describe("check-numbers verifyReport", () => {
  test("khớp đầy đủ số, min-max và breakdown theo đúng dòng bảng", () => {
    const res = verifyReport(validReport, sampleSummary, sampleBreakdown);
    expect(res.ok).toBe(true);
    expect(res.errors).toEqual([]);
  });

  test("bắt lỗi khi thiếu min–max hoặc sai ô trong bảng breakdown", () => {
    const badReport = validReport
      .replace("2,5 (2,3–2,8)", "2,5")
      .replace("| JSON không đọc được | 5 | 0 |", "| JSON không đọc được | 4 | 0 |");
    const res = verifyReport(badReport, sampleSummary, sampleBreakdown);
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.includes("baseline.latencyP50Ms"))).toBe(true);
    expect(res.errors.some((e) => e.includes("brokenFromParseError"))).toBe(true);
  });
});
