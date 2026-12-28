import type { BreakReason, ComponentVerdict, Judge, Verdict } from "./types";

// Bộ chấm độc lập cho A (CONTRACT.md mục 3-4).
// TUYỆT ĐỐI không import schema.ts hay đọc JSON gốc — chỉ nhìn DOM sau khi render.

const BAD_TEXT_RE = /\bundefined\b|\bNaN\b|\[object Object\]/;

function hasBadText(node: Node): boolean {
  if (node.nodeType === 3) {
    return BAD_TEXT_RE.test(node.textContent ?? "");
  }
  for (const child of node.childNodes) {
    if (hasBadText(child)) return true;
  }
  return false;
}

function trimmedText(el: Element | null): string {
  return (el?.textContent ?? "").trim();
}

function hasText(el: Element | null): boolean {
  return trimmedText(el).length > 0;
}

/** Lấy phần chữ của riêng <label>, bỏ qua chữ bên trong <select>, <input>, <textarea>, <button>. */
function labelOwnText(label: Element): string {
  let out = "";
  for (const node of label.childNodes) {
    if (node.nodeType === 3) {
      out += node.textContent ?? "";
    } else if (node.nodeType === 1) {
      const tag = (node as Element).tagName.toUpperCase();
      if (tag !== "SELECT" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "BUTTON") {
        out += labelOwnText(node as Element);
      }
    }
  }
  return out.trim();
}

function findLabelForControl(frame: Element, control: Element): Element | null {
  const wrapping = control.closest("label");
  if (wrapping && frame.contains(wrapping)) return wrapping;

  const id = control.getAttribute("id");
  if (id) {
    for (const label of frame.querySelectorAll("label")) {
      if (label.getAttribute("for") === id) return label;
    }
  }
  return null;
}

function hasMissingPart(component: string, frame: Element): boolean {
  switch (component) {
    case "Text":
    case "Alert":
      return !hasText(frame);

    case "Button": {
      const btn = frame.querySelector("button");
      return !hasText(btn);
    }

    case "Card": {
      const h3 = frame.querySelector("h3");
      const p = frame.querySelector("p");
      return !hasText(h3) || !hasText(p);
    }

    case "Table": {
      const headers = frame.querySelectorAll("th");
      if (headers.length === 0) return true;
      const rows = [...frame.querySelectorAll("tbody tr")];
      if (rows.length === 0) return true;
      return rows.some((row) => row.querySelectorAll("td").length !== headers.length);
    }

    case "List": {
      const items = [...frame.querySelectorAll("li")];
      if (items.length === 0) return true;
      return items.some((li) => !hasText(li));
    }

    case "Form": {
      const controls = [...frame.querySelectorAll("input, select")];
      if (controls.length === 0) return true;
      for (const control of controls) {
        const label = findLabelForControl(frame, control);
        if (!label || labelOwnText(label).length === 0) return true;
        if (control.tagName.toUpperCase() === "SELECT") {
          if (control.querySelectorAll("option").length === 0) return true;
        }
      }
      const submitBtn = frame.querySelector('button[type="submit"], button:not([type])');
      const submitInput = frame.querySelector('input[type="submit"]');
      const hasSubmitText =
        hasText(submitBtn) ||
        Boolean(submitInput && (submitInput.getAttribute("value") ?? "").trim().length > 0);
      return !hasSubmitText;
    }

    case "Chart": {
      const svg = frame.querySelector("svg");
      if (!svg) return true;
      const points = [...svg.querySelectorAll("[data-point]")];
      if (points.length === 0) return true;
      return points.some((pt) => {
        const raw = pt.getAttribute("data-value");
        if (raw === null || raw.trim() === "") return true;
        return !Number.isFinite(Number(raw));
      });
    }

    default:
      // Loại không nằm trong 8 component hợp lệ (ví dụ "unknown")
      return true;
  }
}

function judgeFrame(frame: Element): ComponentVerdict {
  const index = Number(frame.getAttribute("data-index"));
  const component = frame.getAttribute("data-component") ?? "unknown";

  if (frame.querySelector("[data-fallback]") !== null) {
    return {
      index,
      component,
      broken: false,
      reasons: [],
      fallback: true,
    };
  }

  if (frame.querySelector("[data-render-error]") !== null) {
    return {
      index,
      component,
      broken: true,
      reasons: ["render-error"],
      fallback: false,
    };
  }

  const reasons: BreakReason[] = [];

  if (frame.children.length === 0 && trimmedText(frame).length === 0) {
    reasons.push("empty");
  }

  if (hasBadText(frame)) {
    reasons.push("bad-text");
  }

  if (!reasons.includes("empty") && hasMissingPart(component, frame)) {
    reasons.push("missing-part");
  }

  return {
    index,
    component,
    broken: reasons.length > 0,
    reasons,
    fallback: false,
  };
}

export const judge: Judge = (container): Verdict => {
  const frames = [...container.querySelectorAll("[data-component]")];
  if (frames.length === 0) {
    return {
      broken: true,
      reasons: ["empty"],
      components: [],
    };
  }

  const components = frames.map(judgeFrame);
  const broken = components.some((c) => c.broken);

  return {
    broken,
    reasons: [],
    components,
  };
};
