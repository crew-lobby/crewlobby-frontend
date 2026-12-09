"use client";

import type { Column, ReactTable, RowData } from "@tanstack/react-table";
import * as React from "react";

import { DateFilterEditor } from "@/components/data-table/date-filter-editor";
import {
  Filters,
  type FilterField,
  type FilterOperator as ReuiOperator,
  type FilterQuery,
  type FilterRule,
} from "@/components/reui/filters/filters";
import { DEFAULT_FILTER_OPERATORS } from "@/components/reui/filters/filters-operators";
import type { DataTableFeatures } from "@/lib/data-table-features";
import type {
  ColumnFilterItem,
  FilterOperator,
  FilterVariant,
} from "@/lib/data-table-types";
import { getColumnFiltersKey } from "@/lib/data-table-parsers";
import { cn } from "@/lib/utils";

/**
 * ReUI filters wired into the table's filter state.
 *
 * - ReUI draws the chips and pickers; TableCN keeps the filter state and puts it
 *   in the URL; the API does the filtering.
 * - Only operators the API understands are offered (see lib/data-table-api.ts).
 * - Fields come from the columns: `meta.label`, `meta.variant`, `meta.options`.
 */

/** ReUI operator <-> TableCN operator, per field type. */
const OPERATOR_MAP: Record<string, FilterOperator> = {
  contains: "iLike",
  not_contains: "notILike",
  is: "eq",
  is_not: "ne",
  is_any_of: "inArray",
  is_none_of: "notInArray",
  is_before: "lt",
  is_after: "gt",
  between: "isBetween",
};

const REVERSE_OPERATOR_MAP = Object.fromEntries(
  Object.entries(OPERATOR_MAP).map(([reui, table]) => [table, reui]),
) as Record<FilterOperator, string>;

const pick = (operators: ReuiOperator[], values: string[]) =>
  operators.filter((operator) => values.includes(operator.value));

const TEXT_OPERATORS = pick(DEFAULT_FILTER_OPERATORS.text, [
  "contains",
  "not_contains",
  "is",
  "is_not",
]);

const SELECT_OPERATORS = pick(DEFAULT_FILTER_OPERATORS.select, [
  "is",
  "is_not",
  "is_any_of",
  "is_none_of",
]);

const DATE_OPERATORS: ReuiOperator[] = [
  { value: "is", label: "is", arity: "one", inverse: "is_not" },
  { value: "is_not", label: "is not", arity: "one", inverse: "is" },
  { value: "is_before", label: "is before", arity: "one" },
  { value: "is_after", label: "is after", arity: "one" },
  { value: "between", label: "is between", arity: "range" },
];

function dateValueText({ value }: { value: unknown }) {
  return Array.isArray(value) ? value.filter(Boolean).join(" to ") : String(value ?? "");
}

function toField<TData extends RowData>(
  column: Column<DataTableFeatures, TData, unknown>,
): FilterField | null {
  const meta = column.columnDef.meta;
  const variant = meta?.variant as FilterVariant | undefined;
  const base = { id: column.id, label: meta?.label ?? column.id };

  switch (variant) {
    case "text":
      return { ...base, type: "text", operators: TEXT_OPERATORS, defaultOperator: "contains" };
    case "select":
      return {
        ...base,
        type: "select",
        options: (meta?.options ?? []).map(({ value, label }) => ({ value, label })),
        operators: SELECT_OPERATORS,
        // Tick one or more values; the condition can still be changed to "is not".
        defaultOperator: "is_any_of",
      };
    case "date":
      return {
        ...base,
        type: "text",
        operators: DATE_OPERATORS,
        defaultOperator: "is",
        editor: DateFilterEditor,
        valueText: dateValueText,
      };
    default:
      // number / boolean filters are not supported by the API yet.
      return null;
  }
}

function filtersToQuery(filters: ColumnFilterItem[]): FilterQuery {
  return {
    id: "root",
    type: "group",
    combinator: "and",
    rules: filters.flatMap((filter): FilterRule[] => {
      const operator = REVERSE_OPERATOR_MAP[filter.operator];
      if (!operator) return [];

      return [
        {
          id: filter.filterId,
          type: "rule",
          path: [filter.id],
          operator,
          value: filter.value,
        },
      ];
    }),
  };
}

function queryToFilters(
  query: FilterQuery,
  variants: Map<string, FilterVariant>,
): ColumnFilterItem[] {
  return query.rules.flatMap((node, index): ColumnFilterItem[] => {
    if (node.type !== "rule") return [];

    const id = node.path[0];
    const variant = id ? variants.get(id) : undefined;
    const operator = OPERATOR_MAP[node.operator];

    if (!id || !variant || !operator) return [];

    const value = node.value;
    const isComplete = Array.isArray(value)
      ? value.length > 0 && value.every((item) => item !== undefined && item !== "")
      : typeof value === "string" && value !== "";

    // A chip still being filled in is not a filter yet.
    if (!isComplete) return [];

    return [
      {
        id,
        variant,
        operator,
        value: value as string | string[],
        filterId: `${id}-${index}`,
      },
    ];
  });
}

interface DataTableFiltersProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  className?: string;
}

export function DataTableFilters<TData extends RowData>({
  table,
  className,
}: DataTableFiltersProps<TData>) {
  const columns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanFilter());

  // The column list is rebuilt on every render; only a change of ids or of the
  // options they offer (customers and teams load after the first render) matters.
  const columnsKey = columns
    .map((column) => {
      const options = column.columnDef.meta?.options ?? [];
      return `${column.id}:${options.map((option) => `${option.value}=${option.label}`).join(",")}`;
    })
    .join("|");

  const fields = React.useMemo(
    () => columns.flatMap((column) => toField(column) ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columnsKey],
  );

  const variants = React.useMemo(
    () =>
      new Map(
        columns.flatMap((column) => {
          const variant = column.columnDef.meta?.variant as
            | FilterVariant
            | undefined;
          return variant ? [[column.id, variant] as const] : [];
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columnsKey],
  );

  return (
    <table.Subscribe selector={(state) => state.columnFilters}>
      {(columnFilters) => (
        <FiltersBridge
          className={className}
          fields={fields}
          variants={variants}
          tableFilters={columnFilters as ColumnFilterItem[]}
          setTableFilters={(next) => table.setColumnFilters(next)}
        />
      )}
    </table.Subscribe>
  );
}

function FiltersBridge({
  className,
  fields,
  variants,
  tableFilters,
  setTableFilters,
}: {
  className?: string;
  fields: FilterField[];
  variants: Map<string, FilterVariant>;
  tableFilters: ColumnFilterItem[];
  setTableFilters: (filters: ColumnFilterItem[]) => void;
}) {
  const tableKey = getColumnFiltersKey(tableFilters);
  const lastKey = React.useRef(tableKey);
  const [query, setQuery] = React.useState<FilterQuery>(() =>
    filtersToQuery(tableFilters),
  );

  // The URL changed from outside (back button, shared link): rebuild the chips.
  React.useEffect(() => {
    if (tableKey === lastKey.current) return;
    lastKey.current = tableKey;
    setQuery(filtersToQuery(tableFilters));
  }, [tableKey, tableFilters]);

  return (
    <Filters
      className={cn("w-full", className)}
      fields={fields}
      query={query}
      size="sm"
      showClear
      onQueryChange={(next) => {
        setQuery(next);

        const filters = queryToFilters(next, variants);
        const key = getColumnFiltersKey(filters);

        if (key === lastKey.current) return;
        lastKey.current = key;
        setTableFilters(filters);
      }}
    />
  );
}
