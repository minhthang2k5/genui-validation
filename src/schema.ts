import { z } from "zod";
import type { UIComponent } from "./types";

const nonBlankString = z
  .string()
  .refine((value) => value.trim().length > 0, {
    message: "Required string must not be empty or whitespace-only",
  });

const finiteNumber = z.number().finite();

const textSchema = z.object({
  type: z.literal("Text"),
  text: nonBlankString,
  variant: z.enum(["heading", "body"]).optional(),
});

const buttonSchema = z.object({
  type: z.literal("Button"),
  label: nonBlankString,
  variant: z.enum(["primary", "secondary"]).optional(),
});

const cardSchema = z.object({
  type: z.literal("Card"),
  title: nonBlankString,
  body: nonBlankString,
  footer: z.string().optional(),
});

const tableSchema = z
  .object({
    type: z.literal("Table"),
    columns: z.array(nonBlankString).min(1),
    rows: z.array(z.array(z.union([z.string(), finiteNumber]))).min(1),
  })
  .refine(
    (table) => table.rows.every((row) => row.length === table.columns.length),
    {
      message: "Each table row must have the same number of cells as columns",
    },
  );

const listSchema = z.object({
  type: z.literal("List"),
  items: z.array(nonBlankString).min(1),
  ordered: z.boolean().optional(),
});

const formFieldSchema = z
  .object({
    name: nonBlankString,
    label: nonBlankString,
    inputType: z.enum(["text", "number", "email", "date", "select"]),
    options: z.array(nonBlankString).optional(),
  })
  .refine(
    (field) =>
      field.inputType !== "select" ||
      (Array.isArray(field.options) && field.options.length >= 1),
    {
      message: 'Form field with inputType "select" requires at least one option',
    },
  );

const formSchema = z.object({
  type: z.literal("Form"),
  fields: z.array(formFieldSchema).min(1),
  submitLabel: nonBlankString,
});

const chartPointSchema = z.object({
  label: nonBlankString,
  value: finiteNumber,
});

const chartSchema = z.object({
  type: z.literal("Chart"),
  kind: z.enum(["bar", "line"]),
  title: z.string().optional(),
  points: z.array(chartPointSchema).min(1),
});

const alertSchema = z.object({
  type: z.literal("Alert"),
  level: z.enum(["info", "success", "warning", "error"]),
  message: nonBlankString,
});

export const uiComponentSchema: z.ZodType<UIComponent> = z.discriminatedUnion(
  "type",
  [
    textSchema,
    buttonSchema,
    cardSchema,
    tableSchema,
    listSchema,
    formSchema,
    chartSchema,
    alertSchema,
  ],
);

export function validateComponent(raw: unknown): UIComponent | null {
  const result = uiComponentSchema.safeParse(raw);
  return result.success ? result.data : null;
}
