import type { TextComponent } from "../types";

export function Text({ text, variant }: TextComponent) {
  if (variant === "heading") {
    return <h2 className="genui-text genui-text--heading">{text}</h2>;
  }
  return <p className="genui-text genui-text--body">{text}</p>;
}
