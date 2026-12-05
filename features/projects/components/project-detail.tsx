"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building2, Lock, Globe, Pencil, Trash2, Users2 } from "lucide-react";

import { DetailField } from "@/components/detail-field";
import { LoadingSpinner } from "@/components/loading-spinner";
import { MarkdownView } from "@/components/markdown-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Can } from "@/features/permissions/components/can";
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
import { authClient } from "@/lib/auth-client";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border p-5">
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function ProjectDetail({ projectId }: { projectId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const { data: project, isPending, isError } = useProject(organizationId, projectId);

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
      <div className="flex min-h-40 items-center justify-center">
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

  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <Link
        href="/dashboard/projects"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Projects
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
              {project.code}
            </span>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight sm:text-3xl">
              {project.name}
            </h1>
          </div>

          {project.summary && (
            <p className="mt-2 text-sm text-muted-foreground">{project.summary}</p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant={projectStatusVariant[project.status]}>
              {projectStatusLabels[project.status]}
            </Badge>
            <Badge variant="secondary">{projectPhaseLabels[project.phase]}</Badge>
            <Badge variant="muted">
              <VisibilityIcon className="size-3" />
              {projectVisibilityLabels[project.visibility]}
            </Badge>
          </div>
        </div>

        <div className="flex shrink-0 gap-2">
          <Can action="update" resource="project">
            <Button variant="outline" onClick={() => setIsEditing(true)}>
              <Pencil /> Edit
            </Button>
          </Can>
          <Can action="delete" resource="project">
            <Button variant="destructive" onClick={() => setIsDeleting(true)}>
              <Trash2 /> Delete
            </Button>
          </Can>
        </div>
      </header>

      <Section title="Overview">
        {project.description ? (
          <MarkdownView value={project.description} />
        ) : (
          <p className="text-sm text-muted-foreground">No description yet.</p>
        )}

        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
            <span>Progress</span>
            <span>{project.progressPercent}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={project.progressPercent}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${project.progressPercent}%` }}
            />
          </div>
        </div>
      </Section>

      <div className="grid gap-6 sm:grid-cols-2">
        <Section title="Customer">
          <Link
            href={`/dashboard/customers/${project.customer.id}`}
            className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Building2 className="size-4 text-muted-foreground" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{project.customer.name}</span>
              <span className="block text-xs capitalize text-muted-foreground">
                {project.customer.type} · {project.customer.status}
              </span>
            </span>
          </Link>
        </Section>

        <Section title="Team">
          {project.team ? (
            <Link
              href={`/dashboard/teams/${project.team.id}`}
              className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Users2 className="size-4 text-muted-foreground" />
              </span>
              <span className="truncate font-medium">{project.team.name}</span>
            </Link>
          ) : (
            <p className="text-sm text-muted-foreground">No team linked.</p>
          )}
        </Section>
      </div>

      <Section title="Dates and budget">
        <dl className="grid gap-4 sm:grid-cols-3">
          <DetailField label="Start date" value={formatDay(project.startDate)} />
          <DetailField label="Target end date" value={formatDay(project.targetEndDate)} />
          <DetailField label="Close date" value={formatDay(project.closeDate)} />
          <DetailField
            label="Budget"
            value={formatBudget(project.budgetAmount, project.currencyCode)}
          />
          <DetailField label="Priority" value={projectPriorityLabels[project.priority]} />
          <DetailField
            label="Created"
            value={new Date(project.createdAt).toLocaleDateString()}
          />
        </dl>
      </Section>

      <ProjectMembers projectId={project.id} members={project.members} />

      <ProjectLinks projectId={project.id} links={project.links} />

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
