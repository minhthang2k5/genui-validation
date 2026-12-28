import type { CardComponent } from "../types";

export function Card({ title, body, footer }: CardComponent) {
  return (
    <article className="genui-card">
      <h3>{title}</h3>
      <p>{body}</p>
      {footer !== undefined && footer !== "" ? <footer>{footer}</footer> : null}
    </article>
  );
}
