"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { ServerDataTable } from "@/components/data-table/server-data-table";
import {
  StatusBadge,
  TypeBadge,
} from "@/features/customers/components/customer-badges";
import { CustomerLogo } from "@/features/customers/components/customer-logo";
import {
  customerContractLabels,
  customerStatusLabels,
  customerTypeLabels,
  getPrimaryContact,
  labelFor,
} from "@/features/customers/lib/options";
import type { Customer } from "@/features/customers/types/customer";
import { createDataTableConfig } from "@/lib/data-table-config";
import type { DataTableFeatures } from "@/lib/data-table-features";

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/**
 * The only things this page decides about its table: its columns and
 * which of them can be sorted or filtered. The rest is ServerDataTable.
 */
const columns: ColumnDef<DataTableFeatures, Customer>[] = [
  {
    id: "name",
    accessorKey: "name",
    size: 280,
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => (
      <span className="flex items-center gap-2.5">
        <CustomerLogo
          name={row.original.name}
          logoUrl={row.original.logoUrl}
          className="size-7 rounded-md text-xs"
        />
        <span className="truncate font-medium">{row.original.name}</span>
      </span>
    ),
    meta: { label: "Name" },
  },
  {
    id: "type",
    accessorKey: "type",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => <TypeBadge type={row.original.type} />,
    meta: { label: "Type", options: toOptions(customerTypeLabels) },
  },
  {
    id: "status",
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
    meta: { label: "Status", options: toOptions(customerStatusLabels) },
  },
  {
    id: "industry",
    accessorKey: "industry",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) =>
      row.original.industry ? labelFor(row.original.industry) : "—",
    meta: { label: "Industry" },
  },
  {
    id: "contractType",
    accessorKey: "contractType",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => customerContractLabels[row.original.contractType],
    meta: { label: "Contract", options: toOptions(customerContractLabels) },
  },
  {
    id: "primaryContact",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => getPrimaryContact(row.original)?.name ?? "—",
    meta: { label: "Primary contact" },
  },
  {
    id: "timezone",
    accessorKey: "timezone",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => row.original.timezone ?? "—",
    meta: { label: "Timezone" },
  },
  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
    meta: { label: "Created" },
  },
];

const customersTableConfig = createDataTableConfig({
  columns: {
    name: { variant: "text" },
    type: { variant: "select" },
    status: { variant: "select" },
    industry: { variant: "text" },
    contractType: { variant: "select" },
    primaryContact: { enableSorting: false },
    timezone: { variant: "text" },
    createdAt: { variant: "date" },
  },
  defaultSorting: [{ id: "name", desc: false }],
  enableGlobalFilter: false,
});

export function CustomersTable() {
  const router = useRouter();

  return (
    <ServerDataTable
      queryKey="customers"
      endpoint="/customers"
      config={customersTableConfig}
      columns={columns}
      getRowId={(customer) => customer.id}
      onRowClick={(customer) => router.push(`/dashboard/customers/${customer.id}`)}
      emptyMessage="No customers match. Create one or change the filters."
      errorMessage="We couldn't load the customers for this workspace."
    />
  );
}
