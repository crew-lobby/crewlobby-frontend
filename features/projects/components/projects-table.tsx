"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import * as React from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { ServerDataTable } from "@/components/data-table/server-data-table";
import { Badge } from "@/components/ui/badge";
import {
  useCustomerOptions,
  useTeamOptions,
} from "@/features/projects/hooks/use-projects";
import {
  formatDay,
  projectPhaseLabels,
  projectStatusLabels,
  projectStatusVariant,
  projectVisibilityLabels,
} from "@/features/projects/lib/options";
import type { ProjectListItem } from "@/features/projects/types/project";
import { authClient } from "@/lib/auth-client";
import { createDataTableConfig } from "@/lib/data-table-config";
import type { DataTableFeatures } from "@/lib/data-table-features";

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/**
 * The only table decisions this page makes: which columns sort and which filter.
 * Customer and team filter by id and sort by name (the API maps that).
 */
const projectsTableConfig = createDataTableConfig({
  columns: {
    name: { variant: "text" },
    code: { variant: "text" },
    customerId: { variant: "select" },
    teamId: { variant: "select" },
    status: { variant: "select" },
    phase: { variant: "select" },
    visibility: { variant: "select" },
    startDate: { variant: "date" },
    targetEndDate: { variant: "date" },
    progressPercent: {},
  },
  defaultSorting: [{ id: "name", desc: false }],
  enableGlobalFilter: false,
});

export function ProjectsTable() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const { data: customerOptions } = useCustomerOptions(organizationId);
  const { data: teamOptions } = useTeamOptions(organizationId);

  const columns = React.useMemo<ColumnDef<DataTableFeatures, ProjectListItem>[]>(
    () => [
      {
        id: "name",
        accessorKey: "name",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
        meta: { label: "Name" },
      },
      {
        id: "code",
        accessorKey: "code",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => (
          <span className="rounded-lg bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
            {row.original.code}
          </span>
        ),
        meta: { label: "Code" },
      },
      {
        id: "customerId",
        accessorKey: "customerName",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        meta: { label: "Customer", options: customerOptions ?? [] },
      },
      {
        id: "teamId",
        accessorKey: "teamName",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => row.original.teamName ?? "—",
        meta: { label: "Team", options: teamOptions ?? [] },
      },
      {
        id: "status",
        accessorKey: "status",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => (
          <Badge variant={projectStatusVariant[row.original.status]}>
            {projectStatusLabels[row.original.status]}
          </Badge>
        ),
        meta: { label: "Status", options: toOptions(projectStatusLabels) },
      },
      {
        id: "phase",
        accessorKey: "phase",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => projectPhaseLabels[row.original.phase],
        meta: { label: "Phase", options: toOptions(projectPhaseLabels) },
      },
      {
        id: "visibility",
        accessorKey: "visibility",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => (
          <Badge variant={row.original.visibility === "private" ? "secondary" : "muted"}>
            {projectVisibilityLabels[row.original.visibility]}
          </Badge>
        ),
        meta: { label: "Visibility", options: toOptions(projectVisibilityLabels) },
      },
      {
        id: "startDate",
        accessorKey: "startDate",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => formatDay(row.original.startDate),
        meta: { label: "Start date" },
      },
      {
        id: "targetEndDate",
        accessorKey: "targetEndDate",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => formatDay(row.original.targetEndDate),
        meta: { label: "Target end" },
      },
      {
        id: "progressPercent",
        accessorKey: "progressPercent",
        header: ({ column }) => <DataTableColumnHeader column={column} />,
        cell: ({ row }) => `${row.original.progressPercent}%`,
        meta: { label: "Progress" },
      },
    ],
    [customerOptions, teamOptions],
  );

  return (
    <ServerDataTable
      queryKey="projects"
      endpoint="/projects"
      config={projectsTableConfig}
      columns={columns}
      getRowId={(project) => project.id}
      // The start date is only a filter; the list shows the target end date.
      hiddenColumns={["startDate"]}
      onRowClick={(project) => router.push(`/dashboard/projects/${project.id}`)}
      emptyMessage="No projects match. Create one or change the filters."
      errorMessage="We couldn't load the projects for this workspace."
    />
  );
}
