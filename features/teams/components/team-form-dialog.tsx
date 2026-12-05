"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createTeam,
  getTeamErrorMessage,
  updateTeam,
} from "@/features/teams/hooks/use-teams";
import {
  teamFormSchema,
  type TeamFormData,
} from "@/features/teams/schemas/team-schema";
import type { Team } from "@/features/teams/types/team";

type TeamFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set the dialog edits this team; otherwise it creates one. */
  team?: Team | null;
  onSaved: (team: Team) => void;
};

export function TeamFormDialog({
  open,
  onOpenChange,
  team,
  onSaved,
}: TeamFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{team ? "Edit team" : "New team"}</DialogTitle>
          <DialogDescription>
            A team is a group of people who work together. You can add members
            after it is created.
          </DialogDescription>
        </DialogHeader>

        {/* Mounted only while open, so each opening starts from fresh values. */}
        {open && (
          <TeamForm
            team={team}
            onCancel={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TeamForm({
  team,
  onCancel,
  onSaved,
}: {
  team?: Team | null;
  onCancel: () => void;
  onSaved: (team: Team) => void;
}) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<TeamFormData>({
    resolver: zodResolver(teamFormSchema),
    defaultValues: {
      name: team?.name ?? "",
      description: team?.description ?? "",
    },
  });

  async function onSubmit(values: TeamFormData) {
    setSubmitError(null);

    try {
      const saved = team
        ? await updateTeam(team.id, values)
        : await createTeam(values);

      onSaved(saved);
    } catch (error) {
      setSubmitError(
        getTeamErrorMessage(error, "We couldn't save this team. Please try again."),
      );
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name *</FormLabel>
              <FormControl>
                <Input placeholder="Engineering" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={3} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {submitError && (
          <p role="alert" className="text-sm text-destructive">
            {submitError}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <>
                <LoadingSpinner className="size-4 text-primary-foreground" />
                Saving
              </>
            ) : team ? (
              "Save changes"
            ) : (
              "Create team"
            )}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
