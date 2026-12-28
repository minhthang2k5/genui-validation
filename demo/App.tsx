import {
  type ChangeEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { parse } from "../src/parse";
import { render, unmount } from "../src/render";
import type { ParseResult, Recording } from "../src/types";

type SourceTab = "fixtures" | "recordings" | "uploaded";

type DemoEntry = {
  id: string;
  label: string;
  source: SourceTab;
  load: () => Promise<{ parsed: ParseResult; prompt?: string; model?: string }>;
};

type LoadedDemoItem = {
  id: string;
  label: string;
  source: SourceTab;
  parsed: ParseResult;
  prompt?: string;
  model?: string;
};

type PaneStats = {
  frames: number;
  renderErrors: number;
  fallbacks: number;
  empty: boolean;
};

const EMPTY_STATS: PaneStats = {
  frames: 0,
  renderErrors: 0,
  fallbacks: 0,
  empty: true,
};

const fixtureModules = import.meta.glob<{ default: ParseResult }>(
  "../test/fixtures/*/parsed.json",
  { eager: true },
);

const recordingLoaders = import.meta.glob<{ default: Recording }>(
  "../recordings/*.json",
);

function buildFixtureEntries(): DemoEntry[] {
  return Object.entries(fixtureModules)
    .map(([path, mod]) => {
      const match = /fixtures\/([^/]+)\/parsed\.json$/.exec(path);
      const name = match?.[1] ?? path;
      return {
        id: name,
        label: name,
        source: "fixtures" as const,
        load: async () => ({ parsed: mod.default }),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

function buildRecordingEntries(): DemoEntry[] {
  return Object.entries(recordingLoaders)
    .map(([path, loader]) => {
      const match = /recordings\/([^/]+)\.json$/.exec(path);
      const id = match?.[1] ?? path;
      return {
        id,
        label: id,
        source: "recordings" as const,
        load: async () => {
          const mod = await loader();
          const rec = mod.default;
          return {
            parsed: parse(rec.chunks),
            prompt: rec.userPrompt,
            model: rec.model,
          };
        },
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

function parseUploadedFile(fileName: string, content: string): DemoEntry {
  const data = JSON.parse(content) as Partial<ParseResult & Recording>;
  if (Array.isArray(data.components)) {
    const parsed: ParseResult = {
      components: data.components,
      truncated: Boolean(data.truncated),
      error: typeof data.error === "string" ? data.error : null,
    };
    return {
      id: fileName.replace(/\.json$/i, ""),
      label: fileName,
      source: "uploaded",
      load: async () => ({ parsed }),
    };
  }
  if (Array.isArray(data.chunks)) {
    const id = typeof data.id === "string" ? data.id : fileName;
    const parsed = parse(data.chunks);
    const prompt =
      typeof data.userPrompt === "string" ? data.userPrompt : undefined;
    const model = typeof data.model === "string" ? data.model : undefined;
    return {
      id,
      label: id,
      source: "uploaded",
      load: async () => ({ parsed, prompt, model }),
    };
  }
  throw new Error(
    `${fileName}: không khớp định dạng ParseResult hoặc Recording`,
  );
}

/* Inline SVG icon set (no emoji) */
function IconMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="7" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="3" width="7" height="10" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.5" cy="18.5" r="2.5" fill="currentColor" />
    </svg>
  );
}

function IconChevronLeft() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m15 18-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m9 18 6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconUpload() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 16V4m0 0-4 4m4-4 4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconCode() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m8 18-6-6 6-6m8 0 6 6-6 6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconAlert() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function IconEyeOff() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 3l18 18M10.58 10.58a2 2 0 1 0 2.83 2.83M9.88 5.09A10.94 10.94 0 0 1 12 4.9c5 0 9.27 3.11 11 7.1a11.82 11.82 0 0 1-4.17 4.91M6.61 6.61A11.84 11.84 0 0 0 1 12c1.73 3.99 6 7.1 11 7.1 1.56 0 3.04-.3 4.39-.85" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function computeDiffSummary(
  base: PaneStats,
  val: PaneStats,
  parsed: ParseResult,
): {
  label: string;
  tone: "saved" | "tradeoff" | "clean" | "error";
} {
  const baseFailed = base.empty || base.renderErrors > 0;
  const valFailed = val.empty || val.renderErrors > 0;

  if (parsed.error !== null) {
    if (!valFailed && val.fallbacks > 0) {
      return {
        label: "JSON hỏng, hiện khung dự phòng",
        tone: "saved",
      };
    }
    return { label: "JSON hỏng, cả hai bản đều lỗi", tone: "error" };
  }

  if (parsed.components.length === 0) {
    if (!valFailed && val.fallbacks > 0) {
      return {
        label: "Không có component, hiện khung dự phòng",
        tone: "saved",
      };
    }
    return { label: "Không có component nào được vẽ", tone: "error" };
  }

  if (baseFailed && !valFailed && val.fallbacks > 0) {
    return {
      label: `Zod chặn lỗi → ${val.fallbacks} fallback an toàn`,
      tone: "saved",
    };
  }
  if (!baseFailed && val.fallbacks > 0) {
    return {
      label: `Khả năng thay nhầm: ${val.fallbacks} fallback`,
      tone: "tradeoff",
    };
  }
  if (valFailed) {
    return { label: "Cả hai bản đều gặp lỗi render", tone: "error" };
  }
  return { label: "Cả hai bản hiển thị khớp nhau", tone: "clean" };
}

function RenderStage({
  arm,
  eyebrow,
  title,
  validate,
  parsed,
  blind = false,
  onStats,
}: {
  arm: "baseline" | "validated";
  eyebrow: string;
  title: string;
  validate: boolean;
  parsed: ParseResult;
  blind?: boolean;
  onStats?: (stats: PaneStats) => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [stats, setStats] = useState<PaneStats>(EMPTY_STATS);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const inner = document.createElement("div");
    inner.className = "pane__inner";
    host.replaceChildren(inner);

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      render(parsed, { validate }, inner);

      const nextStats: PaneStats = {
        frames: inner.querySelectorAll("[data-component]").length,
        renderErrors: inner.querySelectorAll("[data-render-error]").length,
        fallbacks: inner.querySelectorAll("[data-fallback]").length,
        empty: inner.innerHTML.trim() === "",
      };
      setStats(nextStats);
      onStats?.(nextStats);
    });

    return () => {
      cancelled = true;
      host.replaceChildren();
      setTimeout(() => unmount(inner), 0);
    };
  }, [parsed, validate, onStats]);

  return (
    <section
      className={`stage stage--${arm} ${blind ? "stage--blind" : ""}`}
      aria-label={title}
    >
      {!blind ? (
        <header className="stage__header">
          <div className="stage__heading">
            <span
              className={`stage__led stage__led--${arm}`}
              aria-hidden="true"
            />
            <div>
              <span className="stage__eyebrow">{eyebrow}</span>
              <h2 className="stage__title">{title}</h2>
            </div>
          </div>

          <div className="stage__metrics">
            <span className="metric-badge">FRAMES {stats.frames}</span>
            {stats.renderErrors > 0 ? (
              <span className="metric-badge metric-badge--error">
                CRASH {stats.renderErrors}
              </span>
            ) : null}
            {stats.fallbacks > 0 ? (
              <span className="metric-badge metric-badge--fallback">
                FALLBACK {stats.fallbacks}
              </span>
            ) : null}
            {stats.empty ? (
              <span className="metric-badge metric-badge--error">EMPTY</span>
            ) : stats.renderErrors === 0 && stats.fallbacks === 0 ? (
              <span className="metric-badge metric-badge--ok">CLEAN</span>
            ) : null}
          </div>
        </header>
      ) : null}

      <div ref={hostRef} className="stage__body" />
    </section>
  );
}

export function App() {
  const fixtures = useMemo(() => buildFixtureEntries(), []);
  const recordings = useMemo(() => buildRecordingEntries(), []);
  const [uploaded, setUploaded] = useState<DemoEntry[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showJson, setShowJson] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [baseStats, setBaseStats] = useState<PaneStats>(EMPTY_STATS);
  const [valStats, setValStats] = useState<PaneStats>(EMPTY_STATS);

  const initialState = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const labelParam = params.get("label");
    const blindMode = labelParam === "1" || labelParam === "true";
    const itemParam = params.get("item");

    if (itemParam) {
      const recIdx = recordings.findIndex((r) => r.id === itemParam);
      if (recIdx >= 0) {
        return { blindMode, tab: "recordings" as SourceTab, idx: recIdx };
      }
      const fixIdx = fixtures.findIndex((f) => f.id === itemParam);
      if (fixIdx >= 0) {
        return { blindMode, tab: "fixtures" as SourceTab, idx: fixIdx };
      }
    }

    return {
      blindMode,
      tab: (blindMode && recordings.length > 0
        ? "recordings"
        : "fixtures") as SourceTab,
      idx: 0,
    };
  }, [fixtures, recordings]);

  const [labelMode, setLabelMode] = useState(initialState.blindMode);
  const [sourceTab, setSourceTab] = useState<SourceTab>(initialState.tab);
  const [selectedIndex, setSelectedIndex] = useState(initialState.idx);
  const [loaded, setLoaded] = useState<LoadedDemoItem | null>(null);

  const activePool = useMemo(() => {
    if (sourceTab === "recordings") return recordings;
    if (sourceTab === "uploaded") return uploaded;
    return fixtures;
  }, [sourceTab, fixtures, recordings, uploaded]);

  const filteredPool = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return activePool;
    return activePool.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q),
    );
  }, [activePool, filterText]);

  const safeIndex = Math.min(
    selectedIndex,
    Math.max(0, filteredPool.length - 1),
  );
  const currentEntry = filteredPool[safeIndex];

  useEffect(() => {
    let cancelled = false;
    if (!currentEntry) {
      setLoaded(null);
      return;
    }
    currentEntry.load().then((data) => {
      if (cancelled) return;
      setLoaded({
        id: currentEntry.id,
        label: currentEntry.label,
        source: currentEntry.source,
        parsed: data.parsed,
        prompt: data.prompt,
        model: data.model,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [currentEntry]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowRight") {
        setSelectedIndex((i) => Math.min(filteredPool.length - 1, i + 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filteredPool.length]);

  function switchSource(next: SourceTab) {
    setSourceTab(next);
    setFilterText("");
    setSelectedIndex(0);
  }

  function toggleLabelMode() {
    setLabelMode((prev) => {
      const next = !prev;
      const url = new URL(window.location.href);
      if (next) {
        url.searchParams.set("label", "1");
        setShowJson(false);
        if (sourceTab === "fixtures" && recordings.length > 0) {
          setSourceTab("recordings");
          setFilterText("");
          setSelectedIndex(0);
        }
      } else {
        url.searchParams.delete("label");
      }
      window.history.replaceState({}, "", url.toString());
      return next;
    });
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadError(null);
    const nextEntries: DemoEntry[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      try {
        const text = await file.text();
        nextEntries.push(parseUploadedFile(file.name, text));
      } catch (err) {
        errors.push(err instanceof Error ? err.message : String(err));
      }
    }

    if (errors.length > 0) {
      setUploadError(errors.join(" | "));
    }
    if (nextEntries.length > 0) {
      const startIndex = uploaded.length;
      setUploaded((prev) => [...prev, ...nextEntries]);
      setSourceTab("uploaded");
      setFilterText("");
      setSelectedIndex(startIndex);
    }
    e.target.value = "";
  }

  const visibleRailItems = useMemo(() => {
    if (filteredPool.length <= 16) {
      return filteredPool.map((item, idx) => ({ item, idx }));
    }
    const start = Math.max(0, Math.min(safeIndex - 5, filteredPool.length - 12));
    return filteredPool
      .slice(start, start + 12)
      .map((item, offset) => ({ item, idx: start + offset }));
  }, [filteredPool, safeIndex]);

  const diff = loaded
    ? computeDiffSummary(baseStats, valStats, loaded.parsed)
    : null;

  return (
    <>
      <a className="skip-link" href="#comparison-stage">
        Chuyển tới khu vực hiển thị
      </a>

      <main
        className={`workbench ${labelMode ? "workbench--label-mode" : ""}`}
      >
        <header className="dock">
          <div className="brand">
            <div className="brand__mark">
              <IconMark />
            </div>
            <div>
              <h1 className="brand__title">
                GENUI // LAB
                <span className="brand__tag">
                  {labelMode ? "Chấm tay (ẩn đáp án)" : "Zod v4"}
                </span>
              </h1>
              <p className="brand__sub">
                {labelMode
                  ? "Chỉ hiển thị mã mẫu, yêu cầu gốc và giao diện Baseline"
                  : "So sánh trực tiếp Baseline React và Zod Schema Validation"}
              </p>
            </div>
          </div>

          <div className="dock__controls">
            <div className="nav-cluster" role="group" aria-label="Điều hướng mẫu">
              <button
                type="button"
                className="icon-btn"
                aria-label="Mẫu trước"
                disabled={safeIndex <= 0}
                onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
              >
                <IconChevronLeft />
              </button>

              <select
                className="case-select"
                aria-label="Chọn tình huống kiểm thử"
                value={safeIndex}
                onChange={(e) => setSelectedIndex(Number(e.target.value))}
                disabled={filteredPool.length === 0}
              >
                {filteredPool.map((item, idx) => (
                  <option key={`${item.source}-${item.id}-${idx}`} value={idx}>
                    {String(idx + 1).padStart(2, "0")}/
                    {String(filteredPool.length).padStart(2, "0")} ·{" "}
                    {item.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="icon-btn"
                aria-label="Mẫu tiếp theo"
                disabled={safeIndex >= filteredPool.length - 1}
                onClick={() =>
                  setSelectedIndex((i) =>
                    Math.min(filteredPool.length - 1, i + 1),
                  )
                }
              >
                <IconChevronRight />
              </button>
            </div>

            <button
              type="button"
              className={`icon-btn icon-btn--outlined ${labelMode ? "icon-btn--active" : ""}`}
              aria-pressed={labelMode}
              onClick={toggleLabelMode}
            >
              <IconEyeOff />
              <span>Chấm tay</span>
            </button>

            {!labelMode ? (
              <>
                <button
                  type="button"
                  className={`icon-btn icon-btn--outlined ${showJson ? "icon-btn--active" : ""}`}
                  aria-expanded={showJson}
                  onClick={() => setShowJson((v) => !v)}
                >
                  <IconCode />
                  <span>JSON</span>
                </button>

                <label className="file-trigger">
                  <IconUpload />
                  <span>Nạp file</span>
                  <input
                    type="file"
                    accept=".json"
                    multiple
                    onChange={handleFileChange}
                  />
                </label>
              </>
            ) : null}

            <span className="kbd-hint" aria-hidden="true">
              <kbd>←</kbd>
              <kbd>→</kbd>
            </span>
          </div>
        </header>

        <div className="source-bar">
          <div className="source-tabs" role="tablist" aria-label="Nguồn dữ liệu">
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === "fixtures"}
              className={`source-tab ${sourceTab === "fixtures" ? "source-tab--active" : ""}`}
              onClick={() => switchSource("fixtures")}
            >
              Fixtures <span className="source-tab__count">{fixtures.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === "recordings"}
              className={`source-tab ${sourceTab === "recordings" ? "source-tab--active" : ""}`}
              onClick={() => switchSource("recordings")}
            >
              Recordings{" "}
              <span className="source-tab__count">{recordings.length}</span>
            </button>
            {uploaded.length > 0 ? (
              <button
                type="button"
                role="tab"
                aria-selected={sourceTab === "uploaded"}
                className={`source-tab ${sourceTab === "uploaded" ? "source-tab--active" : ""}`}
                onClick={() => switchSource("uploaded")}
              >
                Tải lên{" "}
                <span className="source-tab__count">{uploaded.length}</span>
              </button>
            ) : null}
          </div>

          {activePool.length > 8 ? (
            <label className="filter-box">
              <IconSearch />
              <input
                type="search"
                className="filter-box__input"
                placeholder="Lọc mã mẫu (vd: p001-1, p010)…"
                value={filterText}
                onChange={(e) => {
                  setFilterText(e.target.value);
                  setSelectedIndex(0);
                }}
              />
            </label>
          ) : null}
        </div>

        <nav className="scenario-rail" aria-label="Chọn nhanh tình huống">
          {visibleRailItems.map(({ item, idx }) => (
            <button
              key={`${item.source}-${item.id}-${idx}`}
              type="button"
              className={`rail-tab ${idx === safeIndex ? "rail-tab--active" : ""}`}
              onClick={() => setSelectedIndex(idx)}
            >
              <span className="rail-tab__index">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {uploadError ? (
          <div className="upload-error" role="alert">
            <IconAlert />
            <span>{uploadError}</span>
          </div>
        ) : null}

        {loaded ? (
          labelMode ? (
            <>
              <section
                key={`blind-meta-${loaded.source}-${loaded.id}`}
                className="blind-meta"
                aria-label="Thông tin mẫu chấm tay"
              >
                <div className="blind-meta__id">{loaded.id}</div>
                {loaded.prompt ? (
                  <p className="blind-meta__prompt">{loaded.prompt}</p>
                ) : (
                  <p className="blind-meta__prompt">
                    (Mẫu fixture không kèm prompt)
                  </p>
                )}
              </section>

              <div
                id="comparison-stage"
                key={`blind-stage-${loaded.source}-${loaded.id}`}
                className="stage-grid stage-grid--single"
              >
                <RenderStage
                  arm="baseline"
                  eyebrow="Baseline"
                  title="Baseline"
                  validate={false}
                  parsed={loaded.parsed}
                  blind
                />
              </div>
            </>
          ) : (
            <>
              <section
                key={`meta-${loaded.source}-${loaded.id}`}
                className="telemetry"
                aria-label="Thông số mẫu đang xem"
              >
                <div className="telemetry__cell">
                  <span className="telemetry__label">Đối chiếu trực tiếp</span>
                  <div className="telemetry__value">
                    {diff ? (
                      <span
                        className={`verdict-chip verdict-chip--${diff.tone}`}
                      >
                        {diff.label}
                      </span>
                    ) : null}
                  </div>
                  {loaded.prompt ? (
                    <p className="telemetry__prompt">{loaded.prompt}</p>
                  ) : null}
                </div>

                <div className="telemetry__cell">
                  <span className="telemetry__label">Mã mẫu</span>
                  <div className="telemetry__value telemetry__mono">
                    {loaded.id}
                  </div>
                  {loaded.model ? (
                    <span className="telemetry__prompt">{loaded.model}</span>
                  ) : null}
                </div>

                <div className="telemetry__cell">
                  <span className="telemetry__label">Phần tử đã parse</span>
                  <div className="telemetry__value telemetry__mono">
                    {loaded.parsed.components.length}
                  </div>
                </div>

                <div className="telemetry__cell">
                  <span className="telemetry__label">Trạng thái parser</span>
                  <div className="telemetry__value telemetry__mono">
                    {loaded.parsed.error
                      ? `ERR: ${loaded.parsed.error}`
                      : loaded.parsed.truncated
                        ? "TRUNCATED"
                        : "COMPLETE"}
                  </div>
                </div>
              </section>

              <div
                id="comparison-stage"
                key={`stage-${loaded.source}-${loaded.id}`}
                className="stage-grid"
              >
                <RenderStage
                  arm="baseline"
                  eyebrow="ARM 01 · validate: false"
                  title="Baseline React"
                  validate={false}
                  parsed={loaded.parsed}
                  onStats={setBaseStats}
                />
                <RenderStage
                  arm="validated"
                  eyebrow="ARM 02 · validate: true"
                  title="Zod Schema + Fallback"
                  validate={true}
                  parsed={loaded.parsed}
                  onStats={setValStats}
                />
              </div>

              {showJson ? (
                <section className="inspector" aria-label="JSON đầu vào">
                  <header className="inspector__header">
                    <span>PARSE_RESULT // {loaded.id}.json</span>
                    <span>
                      {loaded.parsed.components.length} item(s) · truncated:{" "}
                      {String(loaded.parsed.truncated)}
                    </span>
                  </header>
                  <pre className="inspector__code">
                    {JSON.stringify(loaded.parsed, null, 2)}
                  </pre>
                </section>
              ) : null}
            </>
          )
        ) : null}
      </main>
    </>
  );
}
