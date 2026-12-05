import type { ColumnFilterItem, FilterOperator } from "@/lib/data-table-types";

/**
 * Bridges the table's URL state and the API.
 *
 * The table keeps page, sorting and filters in the URL (TableCN + nuqs). The API
 * wants `?page&perPage&sortBy&sortOrder&filters=[{field,operator,value}]`.
 * This file is the only place that knows both vocabularies.
 */

/** Table operator -> API operator. Operators missing here are not sent. */
const API_OPERATORS: Partial<Record<FilterOperator, string>> = {
  iLike: "contains",
  notILike: "not_contains",
  eq: "is",
  ne: "is_not",
  inArray: "is_any_of",
  notInArray: "is_not_any_of",
  lt: "before",
  gt: "after",
  isBetween: "between",
};

export type ApiListParams = {
  page: number;
  perPage: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  filters?: string;
};

type TableQuery = {
  page: number;
  perPage: number;
  sorting: { id: string; desc: boolean }[];
  filters: ColumnFilterItem[];
};

export function toApiParams(query: TableQuery): ApiListParams {
  const params: ApiListParams = {
    page: query.page,
    perPage: query.perPage,
  };

  // The API sorts by one column at a time.
  const [sort] = query.sorting;
  if (sort) {
    params.sortBy = sort.id;
    params.sortOrder = sort.desc ? "desc" : "asc";
  }

  const rules = query.filters.flatMap((filter) => {
    const operator = API_OPERATORS[filter.operator];
    if (!operator) return [];

    return [{ field: filter.id, operator, value: filter.value }];
  });

  if (rules.length > 0) params.filters = JSON.stringify(rules);

  return params;
}
