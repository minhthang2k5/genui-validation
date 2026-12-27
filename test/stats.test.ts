import { describe, expect, test } from "vitest";
import {
  clusterBootstrapCi95,
  computeWronglyReplaced,
  median,
  percentile,
  spread,
} from "../scripts/lib/stats";
import type { Verdict } from "../src/types";

describe("stats helpers", () => {
  test("median, percentile và spread", () => {
    expect(median([1, 3, 5])).toBe(3);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(percentile([10, 20, 30, 40, 50], 95)).toBe(48);
    expect(spread([10.123, 2.5, 5.556])).toEqual({
      median: 5.56,
      min: 2.5,
      max: 10.12,
    });
  });

  test("clusterBootstrapCi95 cố định theo seed và nằm trong [0, 100]", () => {
    const outcomes = [
      { promptId: "p001", broken: true },
      { promptId: "p001", broken: true },
      { promptId: "p001", broken: false },
      { promptId: "p002", broken: false },
      { promptId: "p002", broken: false },
      { promptId: "p002", broken: false },
      { promptId: "p003", broken: true },
      { promptId: "p003", broken: false },
      { promptId: "p003", broken: false },
    ];
    const ci1 = clusterBootstrapCi95(outcomes, 1000, 12345);
    const ci2 = clusterBootstrapCi95(outcomes, 1000, 12345);
    expect(ci1).toEqual(ci2);
    expect(ci1[0]).toBeGreaterThanOrEqual(0);
    expect(ci1[1]).toBeLessThanOrEqual(100);
    expect(ci1[0]).toBeLessThanOrEqual(ci1[1]);
  });

  test("computeWronglyReplaced chỉ đếm component baseline ổn nhưng validate thay fallback", () => {
    const baseline: Verdict = {
      broken: true,
      reasons: [],
      components: [
        { index: 0, component: "Text", broken: false, reasons: [], fallback: false },
        { index: 1, component: "Chart", broken: false, reasons: [], fallback: false },
        { index: 2, component: "Table", broken: true, reasons: ["render-error"], fallback: false },
      ],
    };
    const validated: Verdict = {
      broken: false,
      reasons: [],
      components: [
        { index: 0, component: "Text", broken: false, reasons: [], fallback: false },
        { index: 1, component: "Chart", broken: false, reasons: [], fallback: true },
        { index: 2, component: "Table", broken: false, reasons: [], fallback: true },
      ],
    };

    expect(computeWronglyReplaced([{ baseline, validated }])).toEqual({
      count: 1,
      usableComponents: 2,
      pct: 50,
    });
  });
});
