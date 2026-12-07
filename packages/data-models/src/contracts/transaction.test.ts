import { describe, expect, it } from "vitest";
import { transactionFieldsSchema } from "./transaction";

describe("transactionFieldsSchema", () => {
  it.each([
    ["notes", "  morning coffee \n", "morning coffee"],
    ["notes", " \t\n ", ""],
    ["notes", "line one\nline two", "line one\nline two"],
    ["merchant", "  Coffee Shop \n", "Coffee Shop"],
  ] as const)("trims %s %j to %j", (field, value, expected) => {
    const result = transactionFieldsSchema.parse({
      amountCents: 500,
      categoryId: 1,
      date: "2024-01-01T00:00:00.000Z",
      happiness: 1,
      merchant: "Shop",
      notes: "",
      subcategoryId: 2,
      type: "debit",
      ...{ [field]: value },
    });

    expect(result[field]).toBe(expected);
  });
});
