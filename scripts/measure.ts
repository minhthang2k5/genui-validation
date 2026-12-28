import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { build as viteBuild } from "vite";
import react from "@vitejs/plugin-react";
import type { Summary } from "../src/types";
import {
  clusterBootstrapCi95,
  computeWronglyReplaced,
  round2,
  spread,
} from "./lib/stats";
import type { SingleRunOutput } from "./measure-worker";

// Lệnh đo chính (A): `npm run measure`
// - Chạy 10 lần (mặc định), mỗi lần trong 1 process Node mới với NODE_ENV=production,
//   đảo thứ tự baseline / validated.
// - Đo bundle JS production (minify + gzip, 1 KB = 1024 byte) cho hai bản.
// - Mặc định ghi vào results/runs/<timestamp>/ để không đè log chính thức khi người chấm chạy lại.
// - Dùng `--official` khi A chạy chính thức để ghi thẳng vào results/.

const ROOT_DIR = path.resolve(import.meta.dirname, "..");

function parseCliArgs(argv: string[]) {
  let runs = 10;
  let official = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--official") {
      official = true;
    } else if (arg === "--runs" && argv[i + 1]) {
      runs = Number(argv[i + 1]);
      i++;
    }
  }

  if (!Number.isInteger(runs) || runs < 1) {
    throw new Error("--runs phải là số nguyên dương.");
  }
  return { runs, official };
}

function timestampSlug(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-` +
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

/**
 * Đo dung lượng JS gzip (KB, 1 KB = 1024 byte) cho baseline và validated ở chế độ production.
 * Build như ứng dụng thường (rollupOptions.input, không dùng build.lib) để Vite thay
 * process.env.NODE_ENV bằng "production" và loại bỏ mã React development.
 */
async function measureBundleGzipKb(validate: boolean): Promise<number> {
  const tmpDir = path.join(os.tmpdir(), `genui-bundle-${validate ? "val" : "base"}-${process.pid}`);
  mkdirSync(tmpDir, { recursive: true });

  const entryFile = path.join(tmpDir, "entry.ts");
  const outDir = path.join(tmpDir, "dist");
  const schemaStubFile = path.join(tmpDir, "schema-stub.ts");
  const parseImport = path.join(ROOT_DIR, "src", "parse.ts").replace(/\\/g, "/");
  const renderImport = path.join(ROOT_DIR, "src", "render.tsx").replace(/\\/g, "/");
  const renderCorePath = path.join(ROOT_DIR, "src", "render-core.tsx");
  const renderCoreImport = renderCorePath.replace(/\\/g, "/");
  const schemaReal = path.join(ROOT_DIR, "src", "schema.ts");
  const hasRenderCore = existsSync(renderCorePath);

  if (!validate && hasRenderCore) {
    writeFileSync(
      entryFile,
      `import { parse } from ${JSON.stringify(parseImport)};\n` +
        `import { renderBaseline } from ${JSON.stringify(renderCoreImport)};\n` +
        `(globalThis as Record<string, unknown>).__genuiRun = (chunks: string[], el: Element) => {\n` +
        `  renderBaseline(parse(chunks), el);\n` +
        `};\n`,
      "utf8",
    );
  } else {
    writeFileSync(
      entryFile,
      `import { parse } from ${JSON.stringify(parseImport)};\n` +
        `import { render } from ${JSON.stringify(renderImport)};\n` +
        `(globalThis as Record<string, unknown>).__genuiRun = (chunks: string[], el: Element) => {\n` +
        `  render(parse(chunks), { validate: ${validate ? "true" : "false"} }, el);\n` +
        `};\n`,
      "utf8",
    );

    if (!validate) {
      writeFileSync(
        schemaStubFile,
        `export function validateComponent() { return null; }\nexport default {};\n`,
        "utf8",
      );
    }
  }

  const prevNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";

  try {
    const output = await viteBuild({
      root: ROOT_DIR,
      mode: "production",
      logLevel: "silent",
      plugins: [react()],
      define: {
        "process.env.NODE_ENV": JSON.stringify("production"),
      },
      resolve:
        validate || hasRenderCore
          ? undefined
          : {
              alias: [
                { find: /^\.\/schema(\.ts)?$/, replacement: schemaStubFile },
                { find: schemaReal, replacement: schemaStubFile },
              ],
            },
      build: {
        outDir,
        emptyOutDir: true,
        minify: "esbuild",
        sourcemap: false,
        rollupOptions: {
          input: entryFile,
        },
      },
    });

    const outputs = Array.isArray(output) ? output : [output];
    let gzipBytes = 0;
    for (const item of outputs) {
      if ("output" in item) {
        for (const chunk of item.output) {
          if (chunk.type === "chunk") {
            gzipBytes += gzipSync(Buffer.from(chunk.code, "utf8"), { level: 9 }).length;
          }
        }
      }
    }
    return round2(gzipBytes / 1024);
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

function padRun(n: number): string {
  return String(n).padStart(2, "0");
}

function formatSpread(s: { median: number; min: number; max: number }, unit: string): string {
  return `${s.median} ${unit} (${s.min} – ${s.max})`;
}

async function main() {
  const { runs, official } = parseCliArgs(process.argv.slice(2));

  const renderPath = path.join(ROOT_DIR, "src", "render.tsx");
  if (!existsSync(renderPath)) {
    console.error(
      "Không tìm thấy src/render.tsx (phần của B). Hãy gộp nhánh b-ui trước khi chạy `npm run measure`.",
    );
    process.exit(1);
  }

  const outDir = official
    ? path.join(ROOT_DIR, "results")
    : path.join(ROOT_DIR, "results", "runs", timestampSlug());
  mkdirSync(outDir, { recursive: true });

  const tsxCli = path.join(ROOT_DIR, "node_modules", "tsx", "dist", "cli.mjs");
  const workerPath = path.join(ROOT_DIR, "scripts", "measure-worker.ts");

  console.log(`Đang chạy ${runs} lượt đo độc lập (NODE_ENV=production, mỗi lượt một process Node mới)...`);
  const runOutputs: SingleRunOutput[] = [];

  for (let i = 1; i <= runs; i++) {
    const order = i % 2 === 1 ? "baseline-first" : "validated-first";
    const runFile = path.join(outDir, `run-${padRun(i)}.json`);
    const res = spawnSync(
      process.execPath,
      [tsxCli, workerPath, "--run", String(i), "--order", order, "--out", runFile],
      {
        cwd: ROOT_DIR,
        stdio: "inherit",
        env: { ...process.env, NODE_ENV: "production" },
      },
    );

    if (res.status !== 0) {
      console.error(`Lượt đo #${i} thất bại với mã thoát ${res.status ?? "unknown"}.`);
      process.exit(res.status ?? 1);
    }

    const parsed = JSON.parse(readFileSync(runFile, "utf8")) as SingleRunOutput;
    runOutputs.push(parsed);
    console.log(
      `  Run ${padRun(i)}/${padRun(runs)} [${order}]: ` +
        `baseline vỡ ${parsed.baseline.brokenResponsesPct}% (p95 ${parsed.baseline.latencyP95Ms} ms) | ` +
        `validate vỡ ${parsed.validated.brokenResponsesPct}% (p95 ${parsed.validated.latencyP95Ms} ms)`,
    );
  }

  console.log("Đang build và đo dung lượng bundle JS production (gzip)...");
  const baselineBundleKb = await measureBundleGzipKb(false);
  const validatedBundleKb = await measureBundleGzipKb(true);

  const first = runOutputs[0]!;
  const baselineCi95 = clusterBootstrapCi95(
    first.baseline.responses.map((r) => ({ promptId: r.promptId, broken: r.verdict.broken })),
  );
  const validatedCi95 = clusterBootstrapCi95(
    first.validated.responses.map((r) => ({ promptId: r.promptId, broken: r.verdict.broken })),
  );

  const wronglyReplaced = computeWronglyReplaced(
    first.baseline.responses.map((baseRec, idx) => ({
      baseline: baseRec.verdict,
      validated: first.validated.responses[idx]!.verdict,
    })),
  );

  const cpus = os.cpus();
  const summary: Summary = {
    formatVersion: 1,
    createdAt: new Date().toISOString(),
    runs,
    responses: first.responses,
    truncatedResponses: first.truncatedResponses,
    environment: {
      node: process.version,
      os: `${os.platform()} ${os.release()} (${os.arch()})`,
      cpu: cpus[0]?.model.trim() ?? "unknown",
      memoryGb: round2(os.totalmem() / 1024 ** 3),
    },
    baseline: {
      brokenResponsesPct: spread(runOutputs.map((r) => r.baseline.brokenResponsesPct)),
      brokenResponsesCi95: baselineCi95,
      fallbackResponsesPct: spread(runOutputs.map((r) => r.baseline.fallbackResponsesPct)),
      latencyP50Ms: spread(runOutputs.map((r) => r.baseline.latencyP50Ms)),
      latencyP95Ms: spread(runOutputs.map((r) => r.baseline.latencyP95Ms)),
      bundleGzipKb: baselineBundleKb,
    },
    validated: {
      brokenResponsesPct: spread(runOutputs.map((r) => r.validated.brokenResponsesPct)),
      brokenResponsesCi95: validatedCi95,
      fallbackResponsesPct: spread(runOutputs.map((r) => r.validated.fallbackResponsesPct)),
      latencyP50Ms: spread(runOutputs.map((r) => r.validated.latencyP50Ms)),
      latencyP95Ms: spread(runOutputs.map((r) => r.validated.latencyP95Ms)),
      bundleGzipKb: validatedBundleKb,
    },
    wronglyReplaced,
  };

  const breakdown = {
    baseline: {
      brokenFromParseError: first.baseline.brokenFromParseError,
      brokenFromComponent: first.baseline.brokenFromComponent,
    },
    validated: {
      brokenFromParseError: first.validated.brokenFromParseError,
      brokenFromComponent: first.validated.brokenFromComponent,
    },
  };

  writeFileSync(
    path.join(outDir, "summary.json"),
    JSON.stringify(summary, null, 2) + "\n",
    "utf8",
  );
  writeFileSync(
    path.join(outDir, "breakdown.json"),
    JSON.stringify(breakdown, null, 2) + "\n",
    "utf8",
  );

  console.log("\n=== KẾT QUẢ TỔNG HỢP ===");
  console.log(`Thư mục log: ${path.relative(ROOT_DIR, outDir)}`);
  console.log(`Số lượt chạy: ${summary.runs} | Số response: ${summary.responses} (bị cắt: ${summary.truncatedResponses})`);
  console.log(`Môi trường: Node ${summary.environment.node}, ${summary.environment.cpu}, ${summary.environment.memoryGb} GB RAM, ${summary.environment.os}`);
  console.log("");
  console.log(`Response vỡ (%)          | Baseline: ${formatSpread(summary.baseline.brokenResponsesPct, "%")} [95% CI: ${baselineCi95[0]}–${baselineCi95[1]}%]`);
  console.log(`                         | Validate: ${formatSpread(summary.validated.brokenResponsesPct, "%")} [95% CI: ${validatedCi95[0]}–${validatedCi95[1]}%]`);
  console.log(`Response có fallback (%) | Baseline: ${formatSpread(summary.baseline.fallbackResponsesPct, "%")}`);
  console.log(`                         | Validate: ${formatSpread(summary.validated.fallbackResponsesPct, "%")}`);
  console.log(`Độ trễ p50 (ms/resp)     | Baseline: ${formatSpread(summary.baseline.latencyP50Ms, "ms")}`);
  console.log(`                         | Validate: ${formatSpread(summary.validated.latencyP50Ms, "ms")}`);
  console.log(`Độ trễ p95 (ms/resp)     | Baseline: ${formatSpread(summary.baseline.latencyP95Ms, "ms")}`);
  console.log(`                         | Validate: ${formatSpread(summary.validated.latencyP95Ms, "ms")}`);
  console.log(`Bundle JS gzip (KB)      | Baseline: ${summary.baseline.bundleGzipKb} KB | Validate: ${summary.validated.bundleGzipKb} KB (+${round2(summary.validated.bundleGzipKb - summary.baseline.bundleGzipKb)} KB)`);
  console.log(`Bị thay nhầm             | ${wronglyReplaced.count}/${wronglyReplaced.usableComponents} (${wronglyReplaced.pct}%)`);
  console.log(
    `Phân rã vỡ               | JSON hỏng: Baseline ${breakdown.baseline.brokenFromParseError}, Validate ${breakdown.validated.brokenFromParseError} | ` +
      `Component sai: Baseline ${breakdown.baseline.brokenFromComponent}, Validate ${breakdown.validated.brokenFromComponent}`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
