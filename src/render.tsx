import { renderWithValidator, unmount } from "./render-core";
import { validateComponent } from "./schema";
import type { ParseResult, Render, RenderOptions } from "./types";

export const render: Render = (
  parsed: ParseResult,
  options: RenderOptions,
  container: Element,
): void => {
  renderWithValidator(
    parsed,
    options.validate ? validateComponent : null,
    container,
  );
};

export function renderValidated(parsed: ParseResult, container: Element): void {
  renderWithValidator(parsed, validateComponent, container);
}

export { unmount };
