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
    <section id="members" className="scroll-mt-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
            Team members
          </h2>
          <p className="text-sm text-muted-foreground">
            {members.length} {members.length === 1 ? "person works" : "people work"} on this
            project.
          </p>
        </div>

        <Can action="update" resource="project">
          <Button variant="outline" size="sm" onClick={() => setIsAdding(true)}>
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
        <div className="rounded-xl border border-dashed px-6 py-10 text-center">
          <p className="font-medium">No members yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add the people who work on this project and their roles.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {members.map((member) => (
            <li
              key={member.userId}
              className="group relative flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-primary/30"
            >
              <Link
                href={`/dashboard/people/${member.userId}`}
                className="shrink-0"
                aria-label={`${member.name}'s profile`}
              >
                <PersonAvatar name={member.name} image={member.image} className="size-12" />
              </Link>

              <div className="min-w-0 flex-1">
                <Link
                  href={`/dashboard/people/${member.userId}`}
                  className="block truncate font-medium hover:text-primary"
                >
                  {member.name}
                </Link>

                {canManage ? (
                  <Select
                    value={member.role}
                    disabled={savingRoleFor === member.userId}
                    onValueChange={(role) => handleRoleChange(member, role)}
                  >
                    <SelectTrigger
                      size="sm"
                      className="mt-1 h-7 w-fit gap-1 border-none bg-muted px-2 text-xs shadow-none"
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
                ) : (
                  <span className="mt-1 inline-block rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    {roleLabel(member.role)}
                  </span>
                )}
              </div>

              {canManage && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setRemoving(member)}
                  aria-label={`Remove ${member.name} from the project`}
                  className="absolute top-2 right-2 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <UserMinus />
                </Button>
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
