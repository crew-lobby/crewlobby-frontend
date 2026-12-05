"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { ServerDataTable } from "@/components/data-table/server-data-table";
import type { TeamListItem } from "@/features/teams/types/team";
import { createDataTableConfig } from "@/lib/data-table-config";
import type { DataTableFeatures } from "@/lib/data-table-features";

/** A list page only needs columns and a config. This is the whole Teams table. */
const columns: ColumnDef<DataTableFeatures, TeamListItem>[] = [
  {
    id: "name",
    accessorKey: "name",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    meta: { label: "Name" },
  },
  {
    id: "memberCount",
    accessorKey: "memberCount",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    meta: { label: "Members" },
  },
  {
    id: "projectCount",
    accessorKey: "projectCount",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    meta: { label: "Projects" },
  },
  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
    meta: { label: "Created" },
  },
];

const teamsTableConfig = createDataTableConfig({
  columns: {
    name: { variant: "text" },
    memberCount: {},
    projectCount: {},
    createdAt: { variant: "date" },
  },
  defaultSorting: [{ id: "name", desc: false }],
  enableGlobalFilter: false,
});

export function TeamsTable() {
  const router = useRouter();

  return (
    <ServerDataTable
      queryKey="teams"
      endpoint="/teams"
      config={teamsTableConfig}
      columns={columns}
      getRowId={(team) => team.id}
      onRowClick={(team) => router.push(`/dashboard/teams/${team.id}`)}
      emptyMessage="No teams match. Create one or change the filters."
      errorMessage="We couldn't load the teams for this workspace."
    />
  );
}
