import type { ButtonComponent } from "../types";

export function Button({ label, variant = "primary" }: ButtonComponent) {
  return (
    <button
      type="button"
      className={`genui-button genui-button--${variant}`}
      data-variant={variant}
    >
      {label}
    </button>
  );
}
