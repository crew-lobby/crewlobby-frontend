"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Globe,
  Lock,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users2,
} from "lucide-react";

import { LoadingSpinner } from "@/components/loading-spinner";
import { MarkdownView } from "@/components/markdown-view";
import { PersonAvatar } from "@/components/person-avatar";
import { AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePermissions } from "@/features/permissions/hooks/use-permissions";
import { DeleteProjectDialog } from "@/features/projects/components/delete-project-dialog";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { ProjectLinks } from "@/features/projects/components/project-links";
import { ProjectMembers } from "@/features/projects/components/project-members";
import { useProject } from "@/features/projects/hooks/use-projects";
import {
  formatBudget,
  formatDay,
  projectPhaseLabels,
  projectPriorityLabels,
  projectStatusLabels,
  projectStatusVariant,
  projectVisibilityLabels,
} from "@/features/projects/lib/options";
import type { ProjectDetail as ProjectDetailData } from "@/features/projects/types/project";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const MAX_AVATARS = 5;

/** Days between today and a `yyyy-MM-dd` date (negative = in the past). */
function daysUntil(day: string): number {
  const target = new Date(`${day.slice(0, 10)}T00:00:00`).getTime();
  const today = new Date(new Date().toDateString()).getTime();
  return Math.round((target - today) / 86_400_000);
}

/** "Due in 12 days", "3 days late", "Closed on ...": the schedule in words. */
function scheduleText(project: ProjectDetailData): string | null {
  if (project.closeDate) return `Closed on ${formatDay(project.closeDate)}`;
  if (!project.targetEndDate) return null;

  const days = daysUntil(project.targetEndDate);
  if (days === 0) return "Due today";
  if (days > 0) return `Due in ${days} ${days === 1 ? "day" : "days"}`;
  return `${-days} ${days === -1 ? "day" : "days"} past the target date`;
}

/** Share of the planned time already used, 0 to 100 (null when dates are missing). */
function elapsedPercent(project: ProjectDetailData): number | null {
  if (!project.startDate || !project.targetEndDate) return null;

  const start = new Date(`${project.startDate.slice(0, 10)}T00:00:00`).getTime();
  const end = new Date(`${project.targetEndDate.slice(0, 10)}T00:00:00`).getTime();
  if (end <= start) return null;

  return Math.min(100, Math.max(0, Math.round(((Date.now() - start) / (end - start)) * 100)));
}

function Property({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  );
}

export function ProjectDetail({ projectId }: { projectId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const { data: project, isPending, isError } = useProject(organizationId, projectId);
  const { data: permissions } = usePermissions();
  const canUpdate = permissions?.permissions.project?.includes("update") ?? false;
  const canDelete = permissions?.permissions.project?.includes("delete") ?? false;

  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!organizationId) {
    return (
      <p className="text-sm text-muted-foreground">
        Choose a workspace before viewing projects.
      </p>
    );
  }

  if (isPending) {
    return (
      <div className="flex min-h-40 w-full items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-destructive">We couldn&apos;t find this project.</p>
        <Button asChild variant="outline" className="w-fit">
          <Link href="/dashboard/projects">Back to projects</Link>
        </Button>
      </div>
    );
  }

  const VisibilityIcon = project.visibility === "private" ? Lock : Globe;
  const schedule = scheduleText(project);
  const elapsed = elapsedPercent(project);
  const shownMembers = project.members.slice(0, MAX_AVATARS);
  const hiddenMembers = project.members.length - shownMembers.length;
  const isLate =
    !project.closeDate &&
    Boolean(project.targetEndDate) &&
    daysUntil(project.targetEndDate!) < 0;

  return (
    <div className="flex w-full min-w-0 flex-col gap-8">
      {/* Hero: what the project is, who works on it, how it is going. */}
      <header className="flex flex-col gap-6 border-b pb-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Projects
          </Link>

          {(canUpdate || canDelete) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Project actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {canUpdate && (
                  <DropdownMenuItem onSelect={() => setIsEditing(true)}>
                    <Pencil /> Edit project
                  </DropdownMenuItem>
                )}
                {canUpdate && canDelete && <DropdownMenuSeparator />}
                {canDelete && (
                  <DropdownMenuItem variant="destructive" onSelect={() => setIsDeleting(true)}>
                    <Trash2 /> Delete project
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md bg-muted px-2 py-0.5 font-medium">{project.code}</span>
              <span className="inline-flex items-center gap-1">
                <VisibilityIcon className="size-3.5" />
                {projectVisibilityLabels[project.visibility]}
              </span>
            </div>

            <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
              {project.name}
            </h1>

            {project.summary && (
              <p className="mt-2 text-base text-muted-foreground">{project.summary}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <Badge variant={projectStatusVariant[project.status]}>
                {projectStatusLabels[project.status]}
              </Badge>
              <span className="text-muted-foreground">{projectPhaseLabels[project.phase]} phase</span>
              <Link
                href={`/dashboard/customers/${project.customer.id}`}
                className="inline-flex items-center gap-1.5 font-medium hover:text-primary"
              >
                <Building2 className="size-4 text-muted-foreground" />
                {project.customer.name}
              </Link>
              {project.team && (
                <Link
                  href={`/dashboard/teams/${project.team.id}`}
                  className="inline-flex items-center gap-1.5 font-medium hover:text-primary"
                >
                  <Users2 className="size-4 text-muted-foreground" />
                  {project.team.name}
                </Link>
              )}
            </div>
          </div>

          {project.members.length > 0 && (
            <a href="#members" className="group flex shrink-0 items-center gap-3">
              <AvatarGroup>
                {shownMembers.map((member) => (
                  <PersonAvatar
                    key={member.userId}
                    name={member.name}
                    image={member.image}
                    className="size-10"
                  />
                ))}
                {hiddenMembers > 0 && (
                  <AvatarGroupCount className="size-10">+{hiddenMembers}</AvatarGroupCount>
                )}
              </AvatarGroup>
              <span className="text-sm text-muted-foreground group-hover:text-foreground">
                {project.members.length} {project.members.length === 1 ? "member" : "members"}
              </span>
            </a>
          )}
        </div>

        {/* Progress against the calendar. */}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium">{project.progressPercent}% complete</span>
              {schedule && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-muted-foreground",
                    isLate && "text-destructive",
                  )}
                >
                  <CalendarDays className="size-4" />
                  {schedule}
                </span>
              )}
            </div>
            <div
              role="progressbar"
              aria-label="Project progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={project.progressPercent}
              className="relative h-2.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{ width: `${project.progressPercent}%` }}
              />
              {elapsed !== null && (
                <div
                  className="absolute inset-y-0 w-0.5 bg-foreground/60"
                  style={{ left: `${elapsed}%` }}
                  title={`${elapsed}% of the planned time has passed`}
                />
              )}
            </div>
            {(project.startDate || project.targetEndDate) && (
              <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                <span>{project.startDate ? formatDay(project.startDate) : "No start date"}</span>
                <span>
                  {project.targetEndDate ? formatDay(project.targetEndDate) : "No target date"}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-10">
          <section>
            <h2 className="mb-3 font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
              About this project
            </h2>
            {project.description ? (
              <MarkdownView value={project.description} />
            ) : (
              <p className="text-sm text-muted-foreground">
                No description yet.{" "}
                {canUpdate && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="font-medium text-primary hover:underline"
                  >
                    Add one
                  </button>
                )}
              </p>
            )}
          </section>

          <ProjectMembers projectId={project.id} members={project.members} />

          <ProjectLinks projectId={project.id} links={project.links} />
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <h2 className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Details
          </h2>
          <dl className="divide-y">
            <Property label="Customer">
              <Link
                href={`/dashboard/customers/${project.customer.id}`}
                className="hover:text-primary"
              >
                {project.customer.name}
              </Link>
            </Property>
            <Property label="Team">
              {project.team ? (
                <Link href={`/dashboard/teams/${project.team.id}`} className="hover:text-primary">
                  {project.team.name}
                </Link>
              ) : (
                <span className="font-normal text-muted-foreground">No team</span>
              )}
            </Property>
            <Property label="Priority">{projectPriorityLabels[project.priority]}</Property>
            <Property label="Start">{formatDay(project.startDate)}</Property>
            <Property label="Target end">{formatDay(project.targetEndDate)}</Property>
            {project.closeDate && <Property label="Closed">{formatDay(project.closeDate)}</Property>}
            <Property label="Budget">{formatBudget(project.budgetAmount, project.currencyCode)}</Property>
            <Property label="Created">{new Date(project.createdAt).toLocaleDateString()}</Property>
          </dl>
        </aside>
      </div>

      <ProjectFormDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        project={project}
        customerName={project.customer.name}
        onSaved={async () => {
          await queryClient.invalidateQueries({ queryKey: ["projects", organizationId] });
          setIsEditing(false);
        }}
      />

      <DeleteProjectDialog
        project={isDeleting ? project : null}
        onOpenChange={setIsDeleting}
        onDeleted={async () => {
          // Drop the deleted project's own query first so it is not refetched (404).
          queryClient.removeQueries({
            queryKey: ["projects", organizationId, "detail", projectId],
          });
          await queryClient.invalidateQueries({ queryKey: ["projects", organizationId] });
          await queryClient.invalidateQueries({ queryKey: ["teams", organizationId] });
          router.replace("/dashboard/projects");
        }}
      />
    </div>
  );
}
