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
import {
  addTeamMembers,
  getTeamErrorMessage,
  useTeamCandidates,
} from "@/features/teams/hooks/use-teams";
import type { MemberCandidate } from "@/features/teams/types/team";
import { authClient } from "@/lib/auth-client";

type AddMembersDialogProps = {
  teamId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: () => void;
};

/** Searchable picker that lets you tick several people and add them in one go. */
export function AddMembersDialog({
  teamId,
  open,
  onOpenChange,
  onAdded,
}: AddMembersDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add members</DialogTitle>
          <DialogDescription>
            Search the workspace and tick everyone you want to add.
          </DialogDescription>
        </DialogHeader>

        {/* Mounted only while open so the search and selection reset each time. */}
        {open && (
          <Picker
            teamId={teamId}
            onCancel={() => onOpenChange(false)}
            onAdded={onAdded}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Picker({
  teamId,
  onCancel,
  onAdded,
}: {
  teamId: string;
  onCancel: () => void;
  onAdded: () => void;
}) {
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  // Kept across searches, so picking "ana", then searching "bob", keeps both.
  const [selected, setSelected] = useState<Map<string, MemberCandidate>>(
    () => new Map(),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data: candidates, isPending, isError } = useTeamCandidates(
    organizationId,
    teamId,
    search,
    true,
  );

  function toggle(candidate: MemberCandidate) {
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(candidate.userId)) next.delete(candidate.userId);
      else next.set(candidate.userId, candidate);
      return next;
    });
  }

  async function handleAdd() {
    if (selected.size === 0) return;

    setIsSaving(true);
    setError(null);

    try {
      await addTeamMembers(teamId, [...selected.keys()]);
      onAdded();
    } catch (caught) {
      setError(
        getTeamErrorMessage(caught, "We couldn't add these people. Please try again."),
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

      <div className="max-h-72 min-h-24 overflow-y-auto rounded-lg border">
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
              : "Everyone in the workspace is already on this team."}
          </p>
        )}

        <ul>
          {candidates?.map((candidate) => {
            const checked = selected.has(candidate.userId);

            return (
              <li key={candidate.userId} className="border-b last:border-0">
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/50">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(candidate)}
                    className="size-4"
                  />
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
                </label>
              </li>
            );
          })}
        </ul>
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
        <Button
          type="button"
          onClick={handleAdd}
          disabled={selected.size === 0 || isSaving}
        >
          {isSaving ? (
            <>
              <LoadingSpinner className="size-4 text-primary-foreground" />
              Adding
            </>
          ) : (
            `Add ${selected.size || ""} ${selected.size === 1 ? "member" : "members"}`.replace(
              /\s+/g,
              " ",
            )
          )}
        </Button>
      </DialogFooter>
    </div>
  );
}
