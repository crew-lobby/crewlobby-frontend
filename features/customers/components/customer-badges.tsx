import { Badge } from "@/components/ui/badge";
import {
  customerStatusLabels,
  customerTypeLabels,
} from "@/features/customers/lib/options";
import type {
  CustomerStatus,
  CustomerType,
} from "@/features/customers/types/customer";

export function StatusBadge({ status }: { status: CustomerStatus }) {
  return (
    <Badge variant={status === "active" ? "success" : "muted"}>
      {customerStatusLabels[status]}
    </Badge>
  );
}

export function TypeBadge({ type }: { type: CustomerType }) {
  return <Badge variant="secondary">{customerTypeLabels[type]}</Badge>;
}
