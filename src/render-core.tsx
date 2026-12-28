// Lõi render dùng chung cho cả baseline và bản có validate.
// File này KHÔNG import schema.ts hay zod để A có thể build riêng bundle baseline
// khi đo kích thước JS (KB gzip).
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import {
  ErrorBoundary,
  Fallback,
  isKnownComponentType,
  renderKnownComponent,
} from "./components";
import type { ParseResult, UIComponent } from "./types";

export type ComponentValidator = (raw: unknown) => UIComponent | null;

const roots = new WeakMap<Element, Root>();
let nextRenderId = 1;

function getComponentLabel(raw: unknown): string {
  if (typeof raw === "object" && raw !== null) {
    const type = (raw as Record<string, unknown>).type;
    if (isKnownComponentType(type)) {
      return type;
    }
  }
  return "unknown";
}

function ComponentSlot({
  raw,
  validator,
}: {
  raw: unknown;
  validator: ComponentValidator | null;
}) {
  if (validator !== null) {
    const valid = validator(raw);
    if (valid === null) {
      return <Fallback />;
    }
    return renderKnownComponent(valid);
  }

  if (typeof raw !== "object" || raw === null) {
    throw new Error("Component item must be an object");
  }
  const type = (raw as Record<string, unknown>).type;
  if (!isKnownComponentType(type)) {
    throw new Error(`Unknown component type: ${String(type)}`);
  }
  return renderKnownComponent(raw as UIComponent);
}

export function renderWithValidator(
  parsed: ParseResult,
  validator: ComponentValidator | null,
  container: Element,
): void {
  let root = roots.get(container);
  if (!root) {
    root = createRoot(container, {
      onCaughtError() {
        // Lỗi đã được ErrorBoundary bắt và đánh dấu qua [data-render-error].
      },
    });
    roots.set(container, root);
  }

  const renderId = nextRenderId++;
  const validate = validator !== null;

  const tree =
    parsed.components.length === 0 ? (
      validate ? (
        <div data-component="response" data-index="-1">
          <Fallback />
        </div>
      ) : null
    ) : (
      <>
        {parsed.components.map((raw, index) => {
          const label = getComponentLabel(raw);
          return (
            <div
              key={`${renderId}-${index}`}
              data-component={label}
              data-index={index}
            >
              <ErrorBoundary key={`${renderId}-${index}`}>
                <ComponentSlot raw={raw} validator={validator} />
              </ErrorBoundary>
            </div>
          );
        })}
      </>
    );

  flushSync(() => {
    root.render(tree);
  });
}

export function renderBaseline(parsed: ParseResult, container: Element): void {
  renderWithValidator(parsed, null, container);
}

export function unmount(container: Element): void {
  const root = roots.get(container);
  if (root) {
    flushSync(() => {
      root.unmount();
    });
    roots.delete(container);
  }
}
