import { type SharedSelection } from "@heroui/react";
import {
  buildAsset,
  buildSubcategory,
  buildTransaction,
} from "@tally/data-models/testing/fixtures";
import { describe, expect, it } from "vitest";
import {
  buildTransactionsFilter,
  getTransactionsTableData,
  isSelectionFilterActive,
  sortSubcategoriesForSelect,
} from "./helpers";

describe("getTransactionsTableData", () => {
  const conversionData = {
    accounts: [buildAsset({ id: 3, name: "Checking" })],
    locale: "en-US",
    subcategories: [buildSubcategory({ id: 5, label: "Coffee" })],
  };

  it("formats each transaction for display", () => {
    const rows = getTransactionsTableData(
      [
        buildTransaction({
          accountId: 3,
          amountCents: 1234_56,
          date: "2025-01-15T12:00:00.000Z",
          id: 9,
          isOneTime: true,
          notes: "latte",
          subcategoryId: 5,
        }),
      ],
      conversionData,
    );

    expect(rows).toEqual([
      {
        account: "Checking",
        amount: "$1,234.56",
        date: "January 15, 2025",
        id: 9,
        isOneTime: true,
        merchant: "Coffee Shop",
        notes: "latte",
        subcategory: "Coffee",
        type: "debit",
      },
    ]);
  });

  it("leaves account and subcategory empty when they are not found", () => {
    const [row] = getTransactionsTableData(
      [buildTransaction({ accountId: undefined, subcategoryId: 99 })],
      conversionData,
    );

    expect(row).toMatchObject({
      account: undefined,
      subcategory: undefined,
    });
  });
});

interface FilterCase {
  expected: string;
  input: Parameters<typeof buildTransactionsFilter>[0];
}

describe("buildTransactionsFilter", () => {
  it.each<FilterCase>([
    {
      expected: "",
      input: {
        accountIds: new Set(),
        oneTimeOnly: false,
        searchValue: "  ",
        subcategoryIds: "all",
      },
    },
    {
      expected: "text like 'Joe''s'",
      input: {
        accountIds: "all",
        oneTimeOnly: false,
        searchValue: " Joe's ",
        subcategoryIds: new Set(),
      },
    },
    {
      expected: "account in '1,2' and subcategory in '5'",
      input: {
        accountIds: new Set([1, 2]),
        oneTimeOnly: false,
        searchValue: "",
        subcategoryIds: new Set([5]),
      },
    },
    {
      expected:
        "text like 'Kroger' and account in '1' and subcategory in '5,6' and oneTime eq true",
      input: {
        accountIds: new Set([1]),
        oneTimeOnly: true,
        searchValue: "Kroger",
        subcategoryIds: new Set([5, 6]),
      },
    },
    {
      expected: "oneTime eq true",
      input: {
        accountIds: new Set(),
        oneTimeOnly: true,
        searchValue: "",
        subcategoryIds: new Set(),
      },
    },
  ])("builds `$expected`", ({ expected, input }) => {
    expect(buildTransactionsFilter(input)).toBe(expected);
  });
});

describe("isSelectionFilterActive", () => {
  it.each<[SharedSelection, boolean]>([
    ["all", false],
    [new Set(), false],
    [new Set(["1"]), true],
  ])("treats %o as active: %s", (selection, expected) => {
    expect(isSelectionFilterActive(selection)).toBe(expected);
  });
});

describe("sortSubcategoriesForSelect", () => {
  it("sorts by label with the default subcategory first, without mutating the input", () => {
    const subcategories = [
      buildSubcategory({ id: 2, label: "Rent" }),
      buildSubcategory({ id: -1, label: "Uncategorized" }),
      buildSubcategory({ id: 3, label: "Coffee" }),
    ];

    expect(
      sortSubcategoriesForSelect(subcategories).map(({ id }) => id),
    ).toEqual([-1, 3, 2]);
    expect(subcategories.map(({ id }) => id)).toEqual([2, -1, 3]);
  });
});
