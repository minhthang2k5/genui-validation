// Ghi response của LLM vào recordings/. Người chấm KHÔNG cần chạy file này.
//
//   npx tsx scripts/record.ts --trial        10 response thử, vào recordings-trial/
//   npx tsx scripts/record.ts                đủ 300 response chính thức
//   npx tsx scripts/record.ts --samples 2    chỉ lượt gọi thứ 2 (khi chia nhau ghi)
//
// Chạy lại thì bỏ qua file đã có. JSON sai vẫn được lưu và không gọi lại;
// chỉ gọi lại khi chính lần gọi thất bại (mạng, hạn mức).
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { Recording } from "../src/types";

const MODEL = "gpt-6-luna";
const EFFORT = "medium";
const CLI_VERSION = "0.180.0";
const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 180_000;
const FEATURES_OFF = [
  "shell_tool", "apps", "view_image", "multi_agent", "plugins", "remote_plugin", "goals", "hooks",
  "browser_use", "browser_use_external", "computer_use", "image_generation",
];

const { values: args } = parseArgs({
  options: {
    trial: { type: "boolean", default: false },
    samples: { type: "string", default: "1,2,3" },
    concurrency: { type: "string", default: "3" },
  },
});

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const systemPath = join(repo, "prompts", "system.md");
const sha256 = (s: string) => createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
const systemHash = sha256(readFileSync(systemPath, "utf8"));
const prompts: { id: string; text: string }[] = JSON.parse(
  readFileSync(join(repo, "prompts", "prompts.json"), "utf8"),
);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// Trên Windows, gọi thẳng codex.js để không phải qua cmd.exe.
function codexCommand(): [string, string[]] {
  if (process.platform !== "win32") return ["codex", []];
  const cmd = execFileSync("where.exe", ["codex.cmd"], { encoding: "utf8" }).split(/\r?\n/)[0]!;
  return [process.execPath, [join(dirname(cmd), "node_modules/@openai/codex/bin/codex.js")]];
}
const [bin, binArgs] = codexCommand();

const version = execFileSync(bin, [...binArgs, "--version"], { encoding: "utf8" }).trim().split(" ").pop()!;
if (version !== CLI_VERSION) fail(`Cần Codex CLI ${CLI_VERSION}, máy này có ${version}.`);
if (process.env.OPENAI_API_KEY || process.env.CODEX_API_KEY) fail("Bỏ API key khỏi biến môi trường để không bị tính tiền API.");
if (!args.trial) {
  const dirty = execFileSync("git", ["status", "--porcelain", "--", "prompts", "src/types.ts", "scripts/record.ts"], { cwd: repo, encoding: "utf8" });
  if (dirty) fail(`Commit các file này trước khi ghi chính thức:\n${dirty}`);
}

const codexArgs = [
  ...binArgs, "exec", "-m", MODEL, "--effort", EFFORT, "--json", "--ephemeral",
  "--ignore-user-config", "--ignore-rules", "--skip-git-repo-check", "--sandbox", "read-only",
  "--web-search", "disabled", "--no-read-memories", "--no-subagents",
  "-c", 'approval_policy="never"', "-c", "skills.bundled.enabled=false",
  "-c", `model_instructions_file=${JSON.stringify(systemPath.replaceAll("\\", "/"))}`,
  ...FEATURES_OFF.flatMap((f) => ["-c", `features.${f}=false`]),
  "-",
];

type Reply = { chunks: string[]; inputTokens: number; outputTokens: number; otherItems: number };

function callOnce(prompt: string): Promise<Reply> {
  // Thư mục trống ngoài repo, để model không đọc được luật chấm.
  const cwd = mkdtempSync(join(tmpdir(), "genui-"));
  return new Promise<Reply>((done, reject) => {
    const child = spawn(bin, codexArgs, { cwd, timeout: TIMEOUT_MS, windowsHide: true });
    let out = "";
    let err = "";
    child.stdout.setEncoding("utf8").on("data", (d) => (out += d));
    child.stderr.setEncoding("utf8").on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => {
      const events = out.split("\n").flatMap((line) => {
        try {
          return [JSON.parse(line)];
        } catch {
          return [];
        }
      });
      const items = events.filter((e) => e.type === "item.completed").map((e) => e.item);
      const chunks = items.filter((i) => i.type === "agent_message").map((i) => i.text as string);
      const usage = events.find((e) => e.type === "turn.completed")?.usage;
      if (code !== 0 || !usage || chunks.length === 0) {
        const failures = events.filter((e) => /error|failed/.test(e.type));
        reject(new Error(`exit ${code}: ${JSON.stringify(failures)} ${err.slice(-400)}`));
        return;
      }
      done({
        chunks,
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
        otherItems: items.filter((i) => i.type !== "agent_message" && i.type !== "reasoning").length,
      });
    });
    child.stdin.on("error", () => {}); // lỗi thật đã báo ở "close"
    child.stdin.end(prompt);
  }).finally(() => rmSync(cwd, { recursive: true, force: true }));
}

const outDir = join(repo, args.trial ? "recordings-trial" : "recordings");
mkdirSync(outDir, { recursive: true });
const samples = args.trial ? [1] : args.samples.split(",").map(Number);
if (samples.some((s) => ![1, 2, 3].includes(s))) fail("--samples chỉ nhận 1, 2, 3, ví dụ 1,2");
const concurrency = Number(args.concurrency);
if (!Number.isInteger(concurrency) || concurrency < 1) fail("--concurrency phải là số nguyên từ 1");

// Bản thử lấy một câu ở mỗi nhóm.
const chosen = args.trial ? prompts.filter((_, i) => i % 10 === 0) : prompts;
const queue = samples
  .flatMap((sample) => chosen.map((p) => ({ ...p, sample, file: join(outDir, `${p.id}-${sample}.json`) })))
  .filter((job) => !existsSync(job.file));
const total = queue.length;
console.log(`Cần ghi ${total} response vào ${outDir}`);

let saved = 0;
let stopped = false;

async function worker() {
  for (let job = queue.shift(); job && !stopped; job = queue.shift()) {
    for (let attempt = 1; !stopped; attempt++) {
      const recordedAt = new Date().toISOString();
      const started = performance.now();
      try {
        const reply = await callOnce(job.text);
        const recording: Recording = {
          formatVersion: 1,
          id: `${job.id}-${job.sample}`,
          promptId: job.id,
          sample: job.sample,
          userPrompt: job.text,
          systemPromptSha256: systemHash,
          provider: "codex-cli",
          model: MODEL,
          modelVersion: null,
          params: {
            cliVersion: version,
            reasoningEffort: EFFORT,
            attempts: attempt,
            inputTokens: reply.inputTokens,
            outputTokens: reply.outputTokens,
            otherItems: reply.otherItems,
          },
          recordedAt,
          finishReason: null,
          chunks: reply.chunks,
        };
        // Ghi file tạm rồi đổi tên, để dừng giữa chừng không để lại file dở.
        writeFileSync(`${job.file}.tmp`, JSON.stringify(recording, null, 2) + "\n");
        renameSync(`${job.file}.tmp`, job.file);
        saved++;
        console.log(`${saved}/${total} ${recording.id} ${((performance.now() - started) / 1000).toFixed(1)}s, ${reply.outputTokens} token`);
        break;
      } catch (error) {
        console.error(`${job.id}-${job.sample} lần ${attempt}: ${(error as Error).message}`);
        if (attempt === MAX_ATTEMPTS) {
          stopped = true;
          console.error("Dừng lại. Sửa lỗi hoặc chờ hạn mức hồi, rồi chạy lại lệnh cũ để ghi tiếp.");
        } else await new Promise((r) => setTimeout(r, 5000 * attempt));
      }
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, worker));
console.log(`Đã ghi ${saved}/${total}.`);
if (saved < total) process.exitCode = 1;
