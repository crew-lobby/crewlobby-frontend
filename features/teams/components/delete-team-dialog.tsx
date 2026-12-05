"use client";

import { useState } from "react";

import { LoadingSpinner } from "@/components/loading-spinner";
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
  deleteTeam,
  getTeamErrorMessage,
} from "@/features/teams/hooks/use-teams";
import type { Team } from "@/features/teams/types/team";

type DeleteTeamDialogProps = {
  team: Team | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
};

export function DeleteTeamDialog({
  team,
  onOpenChange,
  onDeleted,
}: DeleteTeamDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!team) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteTeam(team.id);
      onDeleted();
    } catch (caught) {
      setError(
        getTeamErrorMessage(caught, "We couldn't delete this team. Please try again."),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog
      open={Boolean(team)}
      onOpenChange={(open) => {
        if (isDeleting) return;
        if (!open) setError(null);
        onOpenChange(open);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete team</DialogTitle>
          <DialogDescription>
            Delete <strong>{team?.name}</strong>? The team is removed and its
            links to projects are dropped. Its members stay in the workspace.
            This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? (
              <>
                <LoadingSpinner className="size-4 text-white" />
                Deleting
              </>
            ) : (
              "Delete team"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
