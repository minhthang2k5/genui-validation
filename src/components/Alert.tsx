import type { AlertComponent } from "../types";

export function Alert({ level, message }: AlertComponent) {
  return (
    <div
      role="alert"
      className={`genui-alert genui-alert--${level}`}
      data-level={level}
    >
      {message}
    </div>
  );
}
