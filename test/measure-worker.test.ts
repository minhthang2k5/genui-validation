import React from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { describe, expect, test } from "vitest";
import { runArm, setupJsdomGlobals } from "../scripts/measure-worker";
import type { Recording, Render } from "../src/types";

function makeValidRecording(id: string, text: string): Recording {
  return {
    formatVersion: 1,
    id,
    promptId: id.split("-")[0] ?? "p001",
    sample: 1,
    userPrompt: "test",
    systemPromptSha256: "0".repeat(64),
    provider: "test",
    model: "test",
    modelVersion: null,
    params: {},
    recordedAt: "2026-12-28T00:00:00.000Z",
    finishReason: null,
    chunks: [JSON.stringify({ components: [{ type: "Text", text }] })],
  };
}

describe("measure-worker runArm", () => {
  test("vẽ hai response tốt liên tiếp với React createRoot cache theo container đều không vỡ", () => {
    const { document } = setupJsdomGlobals();

    // Mô phỏng đúng cách render-core.tsx giữ React root theo container qua WeakMap
    const roots = new WeakMap<Element, Root>();
    let seq = 1;

    const render: Render = (parsed, _options, container) => {
      let root = roots.get(container);
      if (!root) {
        root = createRoot(container);
        roots.set(container, root);
      }
      const id = seq++;
      const tree = React.createElement(
        React.Fragment,
        null,
        ...parsed.components.map((raw, index) => {
          const item = raw as { type: string; text: string };
          return React.createElement(
            "div",
            { key: `${id}-${index}`, "data-component": item.type, "data-index": index },
            React.createElement("p", null, item.text),
          );
        }),
      );
      flushSync(() => {
        root.render(tree);
      });
    };

    const unmount = (container: Element) => {
      const root = roots.get(container);
      if (root) {
        flushSync(() => {
          root.unmount();
        });
        roots.delete(container);
      }
    };

    const recordings = [
      makeValidRecording("p001-1", "Doanh thu tháng 11"),
      makeValidRecording("p001-2", "Doanh thu tháng 12"),
    ];

    const result = runArm(recordings, render, document, false, unmount);

    expect(result.responses).toHaveLength(2);
    expect(result.brokenResponses).toBe(0);
    expect(result.responses[0]?.verdict.broken).toBe(false);
    expect(result.responses[1]?.verdict.broken).toBe(false);
  });
});
