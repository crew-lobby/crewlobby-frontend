"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, Trash2, UserMinus, UserPlus } from "lucide-react";

import { LoadingSpinner } from "@/components/loading-spinner";
import { PageTitle } from "@/components/page-title";
import { PersonAvatar } from "@/components/person-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Can } from "@/features/permissions/components/can";
import { AddMembersDialog } from "@/features/teams/components/add-members-dialog";
import { DeleteTeamDialog } from "@/features/teams/components/delete-team-dialog";
import { TeamFormDialog } from "@/features/teams/components/team-form-dialog";
import {
  getTeamErrorMessage,
  removeTeamMember,
  useTeam,
} from "@/features/teams/hooks/use-teams";
import type { TeamMember } from "@/features/teams/types/team";
import { authClient } from "@/lib/auth-client";

export function TeamDetail({ teamId }: { teamId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const { data: team, isPending, isError } = useTeam(organizationId, teamId);

  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [memberError, setMemberError] = useState<string | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["teams", organizationId] });
  }

  async function handleRemove(member: TeamMember) {
    setRemovingId(member.userId);
    setMemberError(null);

    try {
      await removeTeamMember(teamId, member.userId);
      await refresh();
    } catch (error) {
      setMemberError(
        getTeamErrorMessage(error, `We couldn't remove ${member.name}. Please try again.`),
      );
    } finally {
      setRemovingId(null);
    }
  }

  if (isPending) {
    return (
      <div className="flex min-h-40 items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (isError || !team) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-destructive">We couldn&apos;t load this team.</p>
        <Button asChild variant="outline" className="w-fit">
          <Link href="/dashboard/teams">Back to teams</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-4xl flex-col gap-8">
      <Link
        href="/dashboard/teams"
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to teams
      </Link>

      <div className="flex flex-col gap-6 border-b border-border/40 pb-8 sm:flex-row sm:items-start sm:justify-between">
        <PageTitle
          title={team.name}
          description={team.description ?? "No description yet."}
        />

        <div className="flex shrink-0 gap-2">
          <Can action="update" resource="team">
            <Button variant="outline" onClick={() => setIsEditing(true)}>
              <Pencil /> Edit
            </Button>
          </Can>
          <Can action="delete" resource="team">
            <Button variant="destructive" onClick={() => setIsDeleting(true)}>
              <Trash2 /> Delete
            </Button>
          </Can>
        </div>
      </div>

      <section>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">
              Members
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {team.members.length}{" "}
              {team.members.length === 1 ? "person" : "people"} on this team.
            </p>
          </div>

          <Can action="update" resource="team">
            <Button onClick={() => setIsAdding(true)}>
              <UserPlus /> Add members
            </Button>
          </Can>
        </div>

        {memberError && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {memberError}
          </p>
        )}

        {team.members.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-medium">No one is on this team yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add members to start organizing this team.
            </p>
          </div>
        ) : (
          <ul className="w-full">
            {team.members.map((member) => (
              <li
                key={member.userId}
                className="flex items-center gap-4 border-b border-border/40 py-4"
              >
                <Link
                  href={`/dashboard/people/${member.userId}`}
                  className="flex min-w-0 flex-1 items-center gap-4 transition-colors hover:opacity-80"
                >
                  <PersonAvatar
                    name={member.name}
                    image={member.image}
                    className="size-11"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{member.name}</p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {member.email}
                      {member.jobTitle ? ` · ${member.jobTitle}` : ""}
                    </p>
                  </div>
                </Link>

                <Can action="update" resource="team">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={removingId === member.userId}
                    onClick={() => handleRemove(member)}
                    aria-label={`Remove ${member.name} from the team`}
                  >
                    {removingId === member.userId ? (
                      <LoadingSpinner className="size-4" />
                    ) : (
                      <UserMinus />
                    )}
                    Remove
                  </Button>
                </Can>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-5">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Projects
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Projects this team is linked to.
          </p>
        </div>

        {team.projects.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            This team is not linked to any project yet.
          </p>
        ) : (
          <ul className="w-full">
            {team.projects.map((project) => (
              <li key={project.id} className="border-b border-border/40">
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  className="flex items-center gap-3 py-4 transition-colors hover:bg-muted/20"
                >
                  <span className="rounded-lg bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                    {project.code}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {project.name}
                  </span>
                  <Badge variant="secondary" className="capitalize">
                    {project.status}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <TeamFormDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        team={team}
        onSaved={async () => {
          await refresh();
          setIsEditing(false);
        }}
      />

      <AddMembersDialog
        teamId={teamId}
        open={isAdding}
        onOpenChange={setIsAdding}
        onAdded={async () => {
          await refresh();
          setIsAdding(false);
        }}
      />

      <DeleteTeamDialog
        team={isDeleting ? team : null}
        onOpenChange={setIsDeleting}
        onDeleted={async () => {
          // Drop the deleted team's own query first so it is not refetched (404).
          queryClient.removeQueries({
            queryKey: ["teams", organizationId, "detail", teamId],
          });
          await refresh();
          router.replace("/dashboard/teams");
        }}
      />
    </div>
  );
}
