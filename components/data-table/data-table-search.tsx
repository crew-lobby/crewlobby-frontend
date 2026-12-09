"use client";

import { type ReactTable, type RowData, Subscribe } from "@tanstack/react-table";
import { Search } from "lucide-react";
import * as React from "react";

import { Input } from "@/components/ui/input";
import type { DataTableFeatures } from "@/lib/data-table-features";
import type { ColumnFilterItem } from "@/lib/data-table-types";

const SEARCH_COLUMN = "name";

/**
 * The quick way to filter: type a name. It is the same "name contains" filter
 * the filter chips use, so it also lives in the URL and shows up as a chip.
 */
export function DataTableSearch<TData extends RowData>({
  table,
}: {
  table: ReactTable<DataTableFeatures, TData, unknown>;
}) {
  const column = table.getAllLeafColumns().find((item) => item.id === SEARCH_COLUMN);
  if (!column?.getCanFilter()) return null;

  return (
    <Subscribe source={table.atoms.columnFilters}>
      {(filters) => {
        const all = filters as ColumnFilterItem[];
        const current = all.find(
          (filter) => filter.id === SEARCH_COLUMN && filter.operator === "iLike",
        );

        return (
          <SearchInput
            value={typeof current?.value === "string" ? current.value : ""}
            onSearch={(text) => {
              const others = all.filter((filter) => filter !== current);
              table.setColumnFilters(
                text
                  ? [
                      ...others,
                      {
                        id: SEARCH_COLUMN,
                        variant: "text",
                        operator: "iLike",
                        value: text,
                        filterId: `${SEARCH_COLUMN}-search`,
                      } satisfies ColumnFilterItem,
                    ]
                  : others,
              );
            }}
          />
        );
      }}
    </Subscribe>
  );
}

function SearchInput({
  value,
  onSearch,
}: {
  value: string;
  onSearch: (text: string) => void;
}) {
  const [text, setText] = React.useState(value);
  const [seen, setSeen] = React.useState(value);

  // The filter changed elsewhere (chip removed, back button): follow it.
  if (value !== seen) {
    setSeen(value);
    if (value !== text.trim()) setText(value);
  }

  const latest = React.useRef(onSearch);
  React.useEffect(() => {
    latest.current = onSearch;
  });

  // Wait for a pause in typing before asking the server.
  const timer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div className="relative w-full sm:w-64">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={text}
        placeholder="Search by name"
        aria-label="Search by name"
        className="h-8 pl-8"
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => latest.current(next.trim()), 300);
        }}
      />
    </div>
  );
}
