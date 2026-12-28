import type { Spread, Verdict } from "../../src/types";

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Tính phân vị (p trong [0, 100]) theo nội suy tuyến tính chuẩn. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 1) return sorted[0]!;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const frac = idx - lo;
  return sorted[lo]! * (1 - frac) + sorted[hi]! * frac;
}

export function median(values: readonly number[]): number {
  return percentile(values, 50);
}

export function spread(values: readonly number[]): Spread {
  if (values.length === 0) return { median: 0, min: 0, max: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  return {
    median: round2(median(sorted)),
    min: round2(sorted[0]!),
    max: round2(sorted[sorted.length - 1]!),
  };
}

/** PRNG Mulberry32 cố định seed để kết quả bootstrap luôn tái lập y hệt. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type PromptOutcome = {
  promptId: string;
  broken: boolean;
};

/**
 * Khoảng tin cậy 95% bằng cluster bootstrap theo promptId.
 * Mỗi lượt lấy mẫu lại có hoàn lại N cụm prompt (N = số prompt duy nhất).
 */
export function clusterBootstrapCi95(
  outcomes: readonly PromptOutcome[],
  iterations = 2000,
  seed = 20261227,
): [number, number] {
  if (outcomes.length === 0) return [0, 0];

  const byPrompt = new Map<string, boolean[]>();
  for (const item of outcomes) {
    const arr = byPrompt.get(item.promptId);
    if (arr) arr.push(item.broken);
    else byPrompt.set(item.promptId, [item.broken]);
  }

  const clusters = [...byPrompt.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, items]) => items);
  const nClusters = clusters.length;
  const rand = mulberry32(seed);
  const rates: number[] = new Array(iterations);

  for (let i = 0; i < iterations; i++) {
    let broken = 0;
    let total = 0;
    for (let j = 0; j < nClusters; j++) {
      const cluster = clusters[Math.floor(rand() * nClusters)]!;
      total += cluster.length;
      for (const isBroken of cluster) {
        if (isBroken) broken++;
      }
    }
    rates[i] = total > 0 ? (broken / total) * 100 : 0;
  }

  rates.sort((a, b) => a - b);
  return [round2(percentile(rates, 2.5)), round2(percentile(rates, 97.5))];
}

export type PairedVerdicts = {
  baseline: Verdict;
  validated: Verdict;
};

/**
 * Đếm số component baseline vẽ ổn (!broken && !fallback) nhưng bản validate thay bằng fallback.
 * Ghép cặp theo data-index >= 0 (bỏ qua khung response index -1).
 */
export function computeWronglyReplaced(pairs: readonly PairedVerdicts[]): {
  count: number;
  usableComponents: number;
  pct: number;
} {
  let usableComponents = 0;
  let count = 0;

  for (const { baseline, validated } of pairs) {
    const valByIndex = new Map(validated.components.map((c) => [c.index, c]));
    for (const baseComp of baseline.components) {
      if (baseComp.index < 0) continue;
      if (!baseComp.broken && !baseComp.fallback) {
        usableComponents++;
        const valComp = valByIndex.get(baseComp.index);
        if (valComp?.fallback) {
          count++;
        }
      }
    }
  }

  const pct = usableComponents > 0 ? round2((count / usableComponents) * 100) : 0;
  return { count, usableComponents, pct };
}
