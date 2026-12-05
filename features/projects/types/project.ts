export type ProjectStatus = "active" | "paused" | "cancelled" | "completed";
export type ProjectVisibility = "public" | "private";
export type ProjectPhase = "discovery" | "build" | "maintenance" | "support";
export type ProjectPriority = "low" | "medium" | "high" | "critical";

export type Project = {
  id: string;
  companyId: string;
  customerId: string;
  teamId: string | null;
  projectManagerId: string | null;
  name: string;
  code: string;
  summary: string | null;
  /** Markdown. */
  description: string | null;
  visibility: ProjectVisibility;
  status: ProjectStatus;
  phase: ProjectPhase;
  priority: ProjectPriority;
  startDate: string | null;
  targetEndDate: string | null;
  closeDate: string | null;
  budgetAmount: string | null;
  currencyCode: string;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
};

export type ProjectListItem = Project & {
  customerName: string;
  teamName: string | null;
};

export type ProjectMember = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  addedAt: string;
};

export type ProjectLinkType =
  | "production"
  | "staging"
  | "repository"
  | "drive"
  | "docs"
  | "design"
  | "other";

export type ProjectLink = {
  id: string;
  projectId: string;
  label: string;
  url: string;
  type: ProjectLinkType;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProjectDetail = Project & {
  links: ProjectLink[];
  customer: { id: string; name: string; type: string; status: string };
  team: { id: string; name: string } | null;
  members: ProjectMember[];
};

export type ProjectRole = { value: string; label: string };

export type MemberCandidate = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
};
