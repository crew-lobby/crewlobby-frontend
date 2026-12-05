"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  addProjectMember,
  getProjectErrorMessage,
  useProjectCandidates,
  useProjectRoles,
} from "@/features/projects/hooks/use-projects";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type AddProjectMemberDialogProps = {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: () => void;
};

/** Pick a person (searchable), pick their role, save. */
export function AddProjectMemberDialog({
  projectId,
  open,
  onOpenChange,
  onAdded,
}: AddProjectMemberDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add member</DialogTitle>
          <DialogDescription>
            Choose a person from the workspace and the role they will have on
            this project.
          </DialogDescription>
        </DialogHeader>

        {/* Mounted only while open so the search and choices reset each time. */}
        {open && (
          <Picker
            projectId={projectId}
            onCancel={() => onOpenChange(false)}
            onAdded={onAdded}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Picker({
  projectId,
  onCancel,
  onAdded,
}: {
  projectId: string;
  onCancel: () => void;
  onAdded: () => void;
}) {
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState("contributor");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data: roles } = useProjectRoles();
  const { data: candidates, isPending, isError } = useProjectCandidates(
    organizationId,
    projectId,
    search,
  );

  async function handleAdd() {
    if (!userId) return;

    setIsSaving(true);
    setError(null);

    try {
      await addProjectMember(projectId, userId, role);
      onAdded();
    } catch (caught) {
      setError(
        getProjectErrorMessage(caught, "We couldn't add this person. Please try again."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          autoFocus
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by name or email"
          aria-label="Search people"
          className="pl-9"
        />
      </div>

      <div className="max-h-60 min-h-24 overflow-y-auto rounded-lg border">
        {isPending && (
          <div className="flex h-24 items-center justify-center">
            <LoadingSpinner />
          </div>
        )}

        {isError && (
          <p className="p-4 text-sm text-destructive">
            We couldn&apos;t load the people in this workspace.
          </p>
        )}

        {!isPending && !isError && candidates?.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">
            {search
              ? "Nobody matches this search."
              : "Everyone in the workspace is already on this project."}
          </p>
        )}

        <ul role="radiogroup" aria-label="People">
          {candidates?.map((candidate) => (
            <li key={candidate.userId} className="border-b last:border-0">
              <button
                type="button"
                role="radio"
                aria-checked={userId === candidate.userId}
                onClick={() => setUserId(candidate.userId)}
                className={cn(
                  "flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/50",
                  userId === candidate.userId && "bg-primary/5",
                )}
              >
                <PersonAvatar
                  name={candidate.name}
                  image={candidate.image}
                  className="size-8"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {candidate.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {candidate.email}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="new-member-role">Role</Label>
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger id="new-member-role" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles?.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="button" onClick={handleAdd} disabled={!userId || isSaving}>
          {isSaving ? (
            <>
              <LoadingSpinner className="size-4 text-primary-foreground" />
              Adding
            </>
          ) : (
            "Add member"
          )}
        </Button>
      </DialogFooter>
    </div>
  );
}
