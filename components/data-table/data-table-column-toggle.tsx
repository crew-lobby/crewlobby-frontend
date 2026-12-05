"use client";

import { type ReactTable, type RowData, Subscribe } from "@tanstack/react-table";
import { Columns3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DataTableFeatures } from "@/lib/data-table-features";

type DataTableColumnToggleProps<TData extends RowData> = {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  /** Columns that exist only to be filtered on; they are never offered here. */
  filterOnly?: string[];
};

/** Lists every column with a checkbox, so a hidden one can always be brought back. */
export function DataTableColumnToggle<TData extends RowData>({
  table,
  filterOnly = [],
}: DataTableColumnToggleProps<TData>) {
  return (
    <Subscribe source={table.atoms.columnVisibility}>
      {(visibility) => {
        const columns = table
          .getAllLeafColumns()
          .filter((column) => column.getCanHide() && !filterOnly.includes(column.id));
        const hidden = columns.filter((column) => visibility[column.id] === false);

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="shrink-0">
                <Columns3 />
                Columns
                {hidden.length > 0 && (
                  <span className="rounded bg-primary/10 px-1.5 text-xs text-primary">
                    {hidden.length} hidden
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Show columns</DropdownMenuLabel>
              {columns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={visibility[column.id] !== false}
                  onCheckedChange={(checked) => column.toggleVisibility(Boolean(checked))}
                  // Keep the menu open to toggle several columns in a row.
                  onSelect={(event) => event.preventDefault()}
                >
                  {column.columnDef.meta?.label ?? column.id}
                </DropdownMenuCheckboxItem>
              ))}
              {hidden.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => hidden.forEach((column) => column.toggleVisibility(true))}
                  >
                    Show all
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      }}
    </Subscribe>
  );
}
