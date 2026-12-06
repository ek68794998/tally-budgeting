import { possibleNumberToNumber } from "@ekumlin/typescript-toolkit/number";
import { isBoolean } from "@ekumlin/typescript-toolkit/types";
import { type TransactionFilterField } from "@tally/data-models/contracts/api/getTransactions";
import {
  type ODataLiteFilterExpression,
  type ODataLiteFilterOperator,
} from "@tally/utilities/oData/types";
import {
  type Expression,
  type ExpressionBuilder,
  type SqlBool,
  type StringReference,
} from "kysely";
import { type Database } from "./database";
import { buildLikePattern, parseInValues } from "./helpers";

export type TxnFilterTables = "asset" | "subcategory" | "txn";

type TxnFilterColumn = StringReference<Database, TxnFilterTables>;

type TxnExpressionBuilder = ExpressionBuilder<Database, TxnFilterTables>;

interface TxnFilterFieldDefinition {
  /** A field with several columns matches when any of its columns match. */
  columns: [TxnFilterColumn, ...TxnFilterColumn[]];
}

export const txnFilterFieldDefinitions = {
  account: { columns: ["txn.account"] },
  accountName: { columns: ["asset.name"] },
  amount: { columns: ["txn.amount_cents"] },
  category: { columns: ["subcategory.label"] },
  date: { columns: ["txn.date"] },
  id: { columns: ["txn.id"] },
  merchant: { columns: ["txn.merchant"] },
  notes: { columns: ["txn.notes"] },
  oneTime: { columns: ["txn.one_time"] },
  subcategory: { columns: ["txn.subcategory"] },
  text: {
    columns: ["txn.merchant", "txn.notes", "subcategory.label", "asset.name"],
  },
} as const satisfies Record<TransactionFilterField, TxnFilterFieldDefinition>;

const fallbackFieldDefinition: TxnFilterFieldDefinition =
  txnFilterFieldDefinitions.id;

const comparisonOperators = {
  eq: "=",
  ge: ">=",
  gt: ">",
  le: "<=",
  lt: "<",
  ne: "<>",
} as const satisfies Record<
  Exclude<ODataLiteFilterOperator, "like" | "in">,
  string
>;

const isTxnFilterField = (field: string): field is TransactionFilterField =>
  Object.hasOwn(txnFilterFieldDefinitions, field);

const getFieldDefinition = (field: string): TxnFilterFieldDefinition =>
  isTxnFilterField(field)
    ? txnFilterFieldDefinitions[field]
    : fallbackFieldDefinition;

const buildColumnCondition = (
  eb: TxnExpressionBuilder,
  column: TxnFilterColumn,
  { operator, value }: ODataLiteFilterExpression,
): Expression<SqlBool> => {
  if (operator === "like") {
    return eb(column, "ilike", buildLikePattern(value));
  }

  if (operator === "in") {
    return eb(column, "in", parseInValues(value, possibleNumberToNumber));
  }

  // Kysely doesn't permit us to send Boolean values for comparison
  // if the database has no Boolean columns.
  const comparisonValue = isBoolean(value) ? `${value}` : value;

  return eb(column, comparisonOperators[operator], comparisonValue);
};

const buildExpressionCondition = (
  eb: TxnExpressionBuilder,
  expression: ODataLiteFilterExpression,
): Expression<SqlBool> => {
  const { columns } = getFieldDefinition(expression.field);
  const conditions = columns.map((column) =>
    buildColumnCondition(eb, column, expression),
  );

  // A negated multi-column field must hold for every column (De Morgan).
  return expression.operator === "ne" ? eb.and(conditions) : eb.or(conditions);
};

/** Combines every filter expression with AND; an empty list matches all rows. */
export const applyTxnFilters = (
  eb: TxnExpressionBuilder,
  filterExpressions: ODataLiteFilterExpression[],
): Expression<SqlBool> =>
  eb.and(
    filterExpressions.map((expression) =>
      buildExpressionCondition(eb, expression),
    ),
  );
