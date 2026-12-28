import type { ComponentType as ReactComponentType } from "react";
import type { ComponentType, UIComponent } from "../types";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Card } from "./Card";
import { Chart } from "./Chart";
import { Form } from "./Form";
import { List } from "./List";
import { Table } from "./Table";
import { Text } from "./Text";

export { Alert } from "./Alert";
export { Button } from "./Button";
export { Card } from "./Card";
export { Chart } from "./Chart";
export { ErrorBoundary } from "./ErrorBoundary";
export { Fallback } from "./Fallback";
export { Form } from "./Form";
export { List } from "./List";
export { Table } from "./Table";
export { Text } from "./Text";

export const COMPONENT_REGISTRY: Record<
  ComponentType,
  ReactComponentType<never>
> = {
  Text,
  Button,
  Card,
  Table,
  List,
  Form,
  Chart,
  Alert,
};

export function isKnownComponentType(value: unknown): value is ComponentType {
  return typeof value === "string" && Object.hasOwn(COMPONENT_REGISTRY, value);
}

export function renderKnownComponent(component: UIComponent) {
  switch (component.type) {
    case "Text":
      return <Text {...component} />;
    case "Button":
      return <Button {...component} />;
    case "Card":
      return <Card {...component} />;
    case "Table":
      return <Table {...component} />;
    case "List":
      return <List {...component} />;
    case "Form":
      return <Form {...component} />;
    case "Chart":
      return <Chart {...component} />;
    case "Alert":
      return <Alert {...component} />;
  }
}
