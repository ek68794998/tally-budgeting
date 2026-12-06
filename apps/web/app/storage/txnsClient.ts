import { toArray } from "@ekumlin/typescript-toolkit/collections";
import { MaxTransactionsPerPage } from "@tally/data-models/contracts/api/getTransactions";
import {
  type Transaction,
  type TransactionFields,
} from "@tally/data-models/contracts/transaction";
import {
  convertTransactionFieldsToTxnRow,
  convertTransactionToTxnRow,
  convertTxnRowToTransaction,
} from "@tally/data-models/converters/transaction";
import { subcategoryRowSchema } from "@tally/data-models/database/subcategoryRow";
import { txnRowSchema } from "@tally/data-models/database/txnRow";
import { parseODataLiteFilter } from "@tally/utilities/oData/parse";
import { type StringReference } from "kysely";
import { type DateTime } from "luxon";
import { TableName as AssetTableName } from "./assetsClient";
import { type Database } from "./database";
import { DatabaseClient } from "./databaseClient";
import {
  applyPagination,
  getOrderDirection,
  getQueryCountAsync,
} from "./helpers";
import { TableName as SubcategoryTableName } from "./subcategoriesClient";
import { applyTxnFilters } from "./txnFilters";
import { type GetAllQueryResult, type GetRowsOptions } from "./types";

export const TableName = "txn" as const satisfies keyof Database;

export class TxnsClient extends DatabaseClient {
  public async deleteTransactionAsync(id: number): Promise<void> {
    const database = await this.getAuthorizedDatabaseAsync();

    await database.deleteFrom(TableName).where("id", "=", id).execute();
  }

  public async getTransactionsAsync(
    options?: GetRowsOptions,
  ): Promise<GetAllQueryResult<Transaction>> {
    const database = await this.getAuthorizedDatabaseAsync();

    const {
      collectionParams: {
        direction = "ascending",
        filter = "",
        limit = MaxTransactionsPerPage,
        page = 1,
        sortBy = "id",
      } = {},
    } = options || {};

    const filterExpressions = parseODataLiteFilter(filter);

    const query = database
      .selectFrom(TableName)
      .leftJoin(
        SubcategoryTableName,
        `${TableName}.subcategory`,
        `${SubcategoryTableName}.id`,
      )
      .leftJoin(AssetTableName, `${TableName}.account`, `${AssetTableName}.id`)
      .where((eb) => applyTxnFilters(eb, filterExpressions));

    const countResult = await getQueryCountAsync(query, `${TableName}.id`);

    const orderColumn = mapSortFieldToColumn(sortBy);
    const orderDirection = getOrderDirection(direction);

    let fetchQuery = query
      .selectAll(["subcategory", "txn"])
      .orderBy(orderColumn, orderDirection)
      .orderBy("date", "desc")
      .orderBy("merchant", "asc");

    fetchQuery = applyPagination(fetchQuery, page, limit);

    const rows = await fetchQuery.execute();

    const transactions = rows.map((row) => {
      const subcategoryRow = subcategoryRowSchema.parse(row);
      const txnRow = txnRowSchema.parse(row);
      return convertTxnRowToTransaction({
        ...subcategoryRow,
        ...txnRow,
      });
    });

    return {
      data: transactions,
      totalCount: countResult,
    };
  }

  public async getTransactionsInPeriodAsync(
    startDate: DateTime,
    endDate: DateTime,
  ): Promise<Transaction[]> {
    const database = await this.getAuthorizedDatabaseAsync();

    if (!startDate.isValid || !endDate.isValid) {
      throw new Error("Invalid date range provided.");
    }

    const rows = await database
      .selectFrom(TableName)
      .leftJoin(
        SubcategoryTableName,
        `${TableName}.subcategory`,
        `${SubcategoryTableName}.id`,
      )
      .selectAll("subcategory")
      .selectAll("txn")
      .where("date", ">=", startDate.toJSDate())
      .where("date", "<=", endDate.toJSDate())
      .orderBy("date", "desc")
      .orderBy("merchant", "asc")
      .execute();

    const transactionRules = rows.map((row) => {
      const subcategoryRow = subcategoryRowSchema.parse(row);
      const txnRow = txnRowSchema.parse(row);
      return convertTxnRowToTransaction({
        ...subcategoryRow,
        ...txnRow,
      });
    });

    return transactionRules;
  }

  public async insertTransactionsAsync(
    values: TransactionFields | TransactionFields[],
  ): Promise<void> {
    const database = await this.getAuthorizedDatabaseAsync();

    const transactions = toArray(values).map(convertTransactionFieldsToTxnRow);

    if (transactions.length <= 0) {
      return;
    }

    await database.insertInto(TableName).values(transactions).execute();
  }

  public async updateTransactionAsync(value: Transaction): Promise<boolean> {
    const database = await this.getAuthorizedDatabaseAsync();

    const row = convertTransactionToTxnRow(value);

    const { numUpdatedRows } = await database
      .updateTable(TableName)
      .where("id", "=", row.id)
      .set(row)
      .executeTakeFirstOrThrow();

    return numUpdatedRows > 0n;
  }
}

const mapSortFieldToColumn = (
  field: string,
): StringReference<
  Database,
  typeof TableName | typeof SubcategoryTableName
> => {
  switch (field) {
    case "amount":
      return `${TableName}.amount_cents`;
    case "date":
      return `${TableName}.date`;
    case "merchant":
      return `${TableName}.merchant`;
    case "category":
    case "subcategory":
      return `${SubcategoryTableName}.label`;
    default:
      return `${TableName}.id`;
  }
};
