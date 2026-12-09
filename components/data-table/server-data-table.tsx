"use client";

import type { ColumnDef, RowData } from "@tanstack/react-table";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import * as React from "react";

import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnToggle } from "@/components/data-table/data-table-column-toggle";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { DataTableFilters } from "@/components/data-table/data-table-filters";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Button } from "@/components/ui/button";
import { useDataTable } from "@/hooks/use-data-table";
import { apiClient } from "@/lib/api/client";
import type { DataTableConfig } from "@/lib/data-table-config";
import { toApiParams } from "@/lib/data-table-api";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type ListResponse<TData> = {
  data: TData[];
  pagination: { page: number; perPage: number; total: number; totalPages: number };
};

export interface ServerDataTableProps<TData extends RowData> {
  /** React Query key prefix, e.g. "customers". Invalidate it after a mutation. */
  queryKey: string;
  /** List endpoint, e.g. "/customers". */
  endpoint: string;
  /** Built with createDataTableConfig: which columns sort and filter, and how. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  config: DataTableConfig<any>;
  /** Column definitions. `meta.label` and `meta.options` describe the filters. */
  columns: ColumnDef<DataTableFeatures, TData>[];
  getRowId: (row: TData) => string;
  onRowClick?: (row: TData) => void;
  emptyMessage?: React.ReactNode;
  /** Column ids that start hidden but can still be filtered on. */
  hiddenColumns?: string[];
  /** What to call a row when nothing is shown, e.g. "customers". */
  errorMessage?: string;
  className?: string;
}

/**
 * One table for every list page.
 *
 * Page, sort and filters live in the URL, and the API does the sorting,
 * filtering and paging. A page only supplies `columns` and a `config`.
 */
export function ServerDataTable<TData extends RowData>({
  queryKey,
  endpoint,
  config,
  columns,
  getRowId,
  onRowClick,
  emptyMessage,
  hiddenColumns,
  errorMessage = "We couldn't load this list.",
  className,
}: ServerDataTableProps<TData>) {
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  // The URL is the single source of truth for the query.
  const searchParams = useSearchParams();
  const query = React.useMemo(
    () => config.parse(searchParams),
    [config, searchParams],
  );
  const params = React.useMemo(() => toApiParams(query), [query]);

  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: [queryKey, organizationId, params],
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await apiClient.get<ListResponse<TData>>(endpoint, {
        params,
      });
      return data;
    },
  });

  const rows = React.useMemo(() => data?.data ?? [], [data]);

  const { table } = useDataTable({
    data: rows,
    columns,
    config,
    mode: "server",
    pageCount: data?.pagination.totalPages ?? -1,
    getRowId,
    initialState: hiddenColumns
      ? {
          columnVisibility: Object.fromEntries(
            hiddenColumns.map((id) => [id, false]),
          ),
        }
      : undefined,
  });

  if (isError && !data) {
    // Filters stay visible so a bad filter (e.g. from a pasted URL) can be removed.
    return (
      <div className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
        <DataTableFilters table={table} />
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm text-destructive">{errorMessage}</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-start gap-3">
        <DataTableSearch table={table} />
        <div className="min-w-0 flex-1">
          <DataTableFilters table={table} />
        </div>
        <DataTableColumnToggle table={table} filterOnly={hiddenColumns} />
      </div>

      {isPending ? (
        <DataTableSkeleton
          columnCount={columns.length}
          rowCount={5}
          withViewOptions={false}
        />
      ) : (
        <div
          aria-busy={isFetching}
          className={cn("transition-opacity", isFetching && "opacity-60")}
        >
          <DataTable
            table={table}
            onRowClick={onRowClick}
            emptyMessage={emptyMessage}
          />
        </div>
      )}
    </div>
  );
}
