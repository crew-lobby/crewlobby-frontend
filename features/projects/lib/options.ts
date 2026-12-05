import type {
  ProjectPhase,
  ProjectPriority,
  ProjectStatus,
  ProjectVisibility,
} from "@/features/projects/types/project";

export const projectStatusLabels: Record<ProjectStatus, string> = {
  active: "Active",
  paused: "Paused",
  cancelled: "Cancelled",
  completed: "Completed",
};

export const projectPhaseLabels: Record<ProjectPhase, string> = {
  discovery: "Discovery",
  build: "Build",
  maintenance: "Maintenance",
  support: "Support",
};

export const projectVisibilityLabels: Record<ProjectVisibility, string> = {
  public: "Public",
  private: "Private",
};

export const projectPriorityLabels: Record<ProjectPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const projectStatusVariant: Record<
  ProjectStatus,
  "success" | "default" | "muted" | "secondary"
> = {
  active: "success",
  paused: "secondary",
  cancelled: "muted",
  completed: "default",
};

/** `yyyy-MM-dd` from the API, shown in the user's locale without a timezone shift. */
export function formatDay(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString();
}

export function formatBudget(
  amount: string | null,
  currencyCode: string,
): string {
  if (amount === null || amount === "") return "—";

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
    }).format(Number(amount));
  } catch {
    return `${amount} ${currencyCode}`;
  }
}
