"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { UserMinus, UserPlus } from "lucide-react";

import { LoadingSpinner } from "@/components/loading-spinner";
import { PersonAvatar } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Can } from "@/features/permissions/components/can";
import { usePermissions } from "@/features/permissions/hooks/use-permissions";
import { AddProjectMemberDialog } from "@/features/projects/components/add-project-member-dialog";
import {
  getProjectErrorMessage,
  removeProjectMember,
  updateProjectMemberRole,
  useProjectRoles,
} from "@/features/projects/hooks/use-projects";
import type { ProjectMember } from "@/features/projects/types/project";
import { authClient } from "@/lib/auth-client";

type ProjectMembersProps = {
  projectId: string;
  members: ProjectMember[];
};

export function ProjectMembers({ projectId, members }: ProjectMembersProps) {
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const { data: roles } = useProjectRoles();
  const { data: permissions } = usePermissions();
  const canManage = permissions?.permissions.project?.includes("update") ?? false;

  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<ProjectMember | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [savingRoleFor, setSavingRoleFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const roleLabel = (value: string) =>
    roles?.find((role) => role.value === value)?.label ?? value;

  async function refresh() {
    await queryClient.invalidateQueries({
      queryKey: ["projects", organizationId],
    });
  }

  async function handleRoleChange(member: ProjectMember, role: string) {
    if (role === member.role) return;

    setSavingRoleFor(member.userId);
    setError(null);

    try {
      await updateProjectMemberRole(projectId, member.userId, role);
      await refresh();
    } catch (caught) {
      setError(
        getProjectErrorMessage(caught, `We couldn't change ${member.name}'s role.`),
      );
    } finally {
      setSavingRoleFor(null);
    }
  }

  async function handleRemove() {
    if (!removing) return;

    setIsRemoving(true);
    setError(null);

    try {
      await removeProjectMember(projectId, removing.userId);
      await refresh();
      setRemoving(null);
    } catch (caught) {
      setError(
        getProjectErrorMessage(caught, `We couldn't remove ${removing.name}.`),
      );
      setRemoving(null);
    } finally {
      setIsRemoving(false);
    }
  }

  return (
    <section>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Members
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {members.length} {members.length === 1 ? "person" : "people"} working
            on this project. People in the linked team are separate.
          </p>
        </div>

        <Can action="update" resource="project">
          <Button onClick={() => setIsAdding(true)}>
            <UserPlus /> Add member
          </Button>
        </Can>
      </div>

      {error && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {members.length === 0 ? (
        <div className="py-10 text-center">
          <p className="font-medium">No members yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add the people who work on this project and their roles.
          </p>
        </div>
      ) : (
        <ul className="w-full">
          {members.map((member) => (
            <li
              key={member.userId}
              className="flex flex-wrap items-center gap-4 border-b border-border/40 py-4"
            >
              <Link
                href={`/dashboard/people/${member.userId}`}
                className="flex min-w-0 flex-1 items-center gap-4 transition-colors hover:opacity-80"
              >
                <PersonAvatar name={member.name} image={member.image} className="size-11" />
                <div className="min-w-0">
                  <p className="truncate font-medium">{member.name}</p>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {member.email}
                  </p>
                </div>
              </Link>

              {canManage ? (
                <div className="flex items-center gap-2">
                  <Select
                    value={member.role}
                    disabled={savingRoleFor === member.userId}
                    onValueChange={(role) => handleRoleChange(member, role)}
                  >
                    <SelectTrigger
                      className="w-48"
                      aria-label={`Role of ${member.name}`}
                    >
                      <SelectValue>{roleLabel(member.role)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {roles?.map((role) => (
                        <SelectItem key={role.value} value={role.value}>
                          {role.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setRemoving(member)}
                    aria-label={`Remove ${member.name} from the project`}
                  >
                    <UserMinus /> Remove
                  </Button>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {roleLabel(member.role)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <AddProjectMemberDialog
        projectId={projectId}
        open={isAdding}
        onOpenChange={setIsAdding}
        onAdded={async () => {
          await refresh();
          setIsAdding(false);
        }}
      />

      <Dialog
        open={Boolean(removing)}
        onOpenChange={(open) => {
          if (!open && !isRemoving) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove member</DialogTitle>
            <DialogDescription>
              Remove <strong>{removing?.name}</strong> from this project? If the
              project is private and they are not in the linked team, they will
              no longer see it.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isRemoving}
              onClick={() => setRemoving(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isRemoving}
              onClick={handleRemove}
            >
              {isRemoving ? (
                <>
                  <LoadingSpinner className="size-4 text-white" />
                  Removing
                </>
              ) : (
                "Remove member"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
