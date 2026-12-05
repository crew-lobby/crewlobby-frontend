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
  deleteProject,
  getProjectErrorMessage,
} from "@/features/projects/hooks/use-projects";

type DeleteProjectDialogProps = {
  project: { id: string; name: string } | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
};

export function DeleteProjectDialog({
  project,
  onOpenChange,
  onDeleted,
}: DeleteProjectDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!project) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteProject(project.id);
      onDeleted();
    } catch (caught) {
      setError(
        getProjectErrorMessage(caught, "We couldn't delete this project. Please try again."),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog
      open={Boolean(project)}
      onOpenChange={(open) => {
        if (isDeleting) return;
        if (!open) setError(null);
        onOpenChange(open);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete project</DialogTitle>
          <DialogDescription>
            Delete <strong>{project?.name}</strong>? Its members and links to the
            team are removed too. This cannot be undone.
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
              "Delete project"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
