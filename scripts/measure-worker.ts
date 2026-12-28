import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { judge } from "../src/oracle";
import { parse } from "../src/parse";
import type { Recording, Render, Verdict } from "../src/types";
import { percentile, round2 } from "./lib/stats";

// Worker chạy ĐỘC LẬP trong 1 process mới cho mỗi lượt đo (run).
// Nhận tham số: --run <1..N> --order <baseline-first|validated-first> --out <file.json>

type ArmName = "baseline" | "validated";
export type Unmount = (container: Element) => void;

export type ResponseRunRecord = {
  id: string;
  promptId: string;
  parseError: string | null;
  truncated: boolean;
  latencyMs: number;
  verdict: Verdict;
};

export type ArmRunResult = {
  brokenResponses: number;
  brokenResponsesPct: number;
  fallbackResponses: number;
  fallbackResponsesPct: number;
  brokenFromParseError: number;
  brokenFromComponent: number;
  latencyP50Ms: number;
  latencyP95Ms: number;
  responses: ResponseRunRecord[];
};

export type SingleRunOutput = {
  runIndex: number;
  order: [ArmName, ArmName];
  startedAt: string;
  finishedAt: string;
  responses: number;
  truncatedResponses: number;
  baseline: ArmRunResult;
  validated: ArmRunResult;
};

function parseArgs(argv: string[]) {
  const get = (flag: string): string | undefined => {
    const idx = argv.indexOf(flag);
    return idx >= 0 ? argv[idx + 1] : undefined;
  };
  const runIndex = Number(get("--run") ?? "1");
  const orderFlag = get("--order") ?? "baseline-first";
  const outPath = get("--out");
  if (!outPath) throw new Error("Thiếu tham số --out <file>");
  const order: [ArmName, ArmName] =
    orderFlag === "validated-first"
      ? ["validated", "baseline"]
      : ["baseline", "validated"];
  return { runIndex, order, outPath };
}

export function setupJsdomGlobals(): { document: Document } {
  const dom = new JSDOM("<!doctype html><html><body></body></html>");
  const g = globalThis as Record<string, unknown>;
  g.window = dom.window;
  g.document = dom.window.document;
  g.Node = dom.window.Node;
  g.Element = dom.window.Element;
  g.HTMLElement = dom.window.HTMLElement;
  g.SVGElement = dom.window.SVGElement;
  g.DocumentFragment = dom.window.DocumentFragment;
  if (!("navigator" in g)) {
    Object.defineProperty(g, "navigator", { value: dom.window.navigator, configurable: true });
  }
  return { document: dom.window.document };
}

function loadRecordings(recordingsDir: string): Recording[] {
  const files = readdirSync(recordingsDir)
    .filter((f) => /^p\d+-\d+\.json$/.test(f))
    .sort();
  return files.map(
    (f) => JSON.parse(readFileSync(path.join(recordingsDir, f), "utf8")) as Recording,
  );
}

async function loadRenderer(rootDir: string): Promise<{ render: Render; unmount?: Unmount }> {
  try {
    const renderUrl = pathToFileURL(path.join(rootDir, "src", "render.tsx")).href;
    const mod = (await import(renderUrl)) as { render?: Render; unmount?: Unmount };
    if (typeof mod.render !== "function") {
      throw new Error("src/render.tsx không export hàm `render`.");
    }
    return {
      render: mod.render,
      unmount: typeof mod.unmount === "function" ? mod.unmount : undefined,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Không tải được src/render.tsx (phần giao diện của B). Chi tiết: ${msg}`,
    );
  }
}

export function runArm(
  recordings: readonly Recording[],
  render: Render,
  document: Document,
  validate: boolean,
  unmount?: Unmount,
): ArmRunResult {
  // Bỏ lượt làm nóng (warmup) để ổn định JIT trước khi bấm giờ.
  // Mỗi response dùng một container mới để không phá React root được cache theo container.
  const warmupCount = Math.min(recordings.length, 30);
  for (let i = 0; i < warmupCount; i++) {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const parsed = parse(recordings[i]!.chunks);
    render(parsed, { validate }, container);
    unmount?.(container);
    container.remove();
  }

  const responses: ResponseRunRecord[] = [];
  const latencies: number[] = [];
  let brokenResponses = 0;
  let fallbackResponses = 0;
  let brokenFromParseError = 0;
  let brokenFromComponent = 0;

  for (const rec of recordings) {
    const container = document.createElement("div");
    document.body.appendChild(container);

    const t0 = performance.now();
    const parsed = parse(rec.chunks);
    render(parsed, { validate }, container);
    const latencyMs = performance.now() - t0;

    const verdict = judge(container);
    unmount?.(container);
    container.remove();

    latencies.push(latencyMs);

    if (verdict.broken) {
      brokenResponses++;
      if (parsed.error !== null) brokenFromParseError++;
      else brokenFromComponent++;
    }
    if (verdict.components.some((c) => c.fallback)) {
      fallbackResponses++;
    }

    responses.push({
      id: rec.id,
      promptId: rec.promptId,
      parseError: parsed.error,
      truncated: parsed.truncated,
      latencyMs: round2(latencyMs),
      verdict,
    });
  }

  const total = recordings.length;
  return {
    brokenResponses,
    brokenResponsesPct: total > 0 ? round2((brokenResponses / total) * 100) : 0,
    fallbackResponses,
    fallbackResponsesPct: total > 0 ? round2((fallbackResponses / total) * 100) : 0,
    brokenFromParseError,
    brokenFromComponent,
    latencyP50Ms: round2(percentile(latencies, 50)),
    latencyP95Ms: round2(percentile(latencies, 95)),
    responses,
  };
}

async function main() {
  const { runIndex, order, outPath } = parseArgs(process.argv.slice(2));
  const rootDir = path.resolve(import.meta.dirname, "..");
  const recordings = loadRecordings(path.join(rootDir, "recordings"));
  const { render, unmount } = await loadRenderer(rootDir);
  const { document } = setupJsdomGlobals();

  const startedAt = new Date().toISOString();
  const results: Partial<Record<ArmName, ArmRunResult>> = {};

  for (const arm of order) {
    results[arm] = runArm(recordings, render, document, arm === "validated", unmount);
  }

  const finishedAt = new Date().toISOString();
  const baseline = results.baseline!;
  const validated = results.validated!;
  const truncatedResponses = baseline.responses.filter((r) => r.truncated).length;

  const output: SingleRunOutput = {
    runIndex,
    order,
    startedAt,
    finishedAt,
    responses: recordings.length,
    truncatedResponses,
    baseline,
    validated,
  };

  writeFileSync(outPath, JSON.stringify(output, null, 2) + "\n", "utf8");
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isEntrypoint) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
