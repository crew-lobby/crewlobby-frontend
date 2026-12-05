"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { Can } from "@/features/permissions/components/can";
import { TeamFormDialog } from "@/features/teams/components/team-form-dialog";
import { TeamsTable } from "@/features/teams/components/teams-table";
import { authClient } from "@/lib/auth-client";

export function TeamsList() {
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const [isCreating, setIsCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!organizationId) {
    return (
      <p className="text-sm text-muted-foreground">
        Choose a workspace before managing teams.
      </p>
    );
  }

  return (
    <div className="w-full min-w-0">
      <div className="flex min-w-0 flex-col gap-6">
        <PageTitle
          title="Teams"
          description="Groups of people working together in this workspace."
          action={
            <Can action="create" resource="team">
              <Button onClick={() => setIsCreating(true)} className="rounded-xl">
                <Plus /> New team
              </Button>
            </Can>
          }
        />

        {notice && (
          <p
            role="status"
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400"
          >
            {notice}
          </p>
        )}

        <TeamsTable />
      </div>

      <TeamFormDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        onSaved={async (team) => {
          await queryClient.invalidateQueries({
            queryKey: ["teams", organizationId],
          });
          setIsCreating(false);
          setNotice(`${team.name} was created.`);
          window.setTimeout(() => setNotice(null), 4000);
        }}
      />
    </div>
  );
}
