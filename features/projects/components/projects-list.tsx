"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { Can } from "@/features/permissions/components/can";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { ProjectsTable } from "@/features/projects/components/projects-table";
import { authClient } from "@/lib/auth-client";

export function ProjectsList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const [isCreating, setIsCreating] = useState(false);

  if (!organizationId) {
    return (
      <p className="text-sm text-muted-foreground">
        Choose a workspace before managing projects.
      </p>
    );
  }

  return (
    <div className="w-full min-w-0">
      <div className="flex min-w-0 flex-col gap-6">
        <PageTitle
          title="Projects"
          description="Keep your organization's work visible and organized."
          action={
            <Can action="create" resource="project">
              <Button onClick={() => setIsCreating(true)} className="rounded-xl">
                <Plus /> New project
              </Button>
            </Can>
          }
        />

        <ProjectsTable />
      </div>

      <ProjectFormDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        onSaved={async (project) => {
          await queryClient.invalidateQueries({ queryKey: ["projects", organizationId] });
          setIsCreating(false);
          router.push(`/dashboard/projects/${project.id}`);
        }}
      />
    </div>
  );
}
