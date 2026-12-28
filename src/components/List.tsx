import type { ListComponent } from "../types";

export function List({ items, ordered }: ListComponent) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className="genui-list">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </Tag>
  );
}
