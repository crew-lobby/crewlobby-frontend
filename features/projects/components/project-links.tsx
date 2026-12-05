"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { z } from "zod";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Can } from "@/features/permissions/components/can";
import { usePermissions } from "@/features/permissions/hooks/use-permissions";
import {
  createProjectLink,
  deleteProjectLink,
  getProjectErrorMessage,
  updateProjectLink,
} from "@/features/projects/hooks/use-projects";
import {
  displayUrl,
  getLinkType,
  isSafeUrl,
  projectLinkTypeValues,
  projectLinkTypes,
} from "@/features/projects/lib/link-types";
import type { ProjectLink } from "@/features/projects/types/project";
import { authClient } from "@/lib/auth-client";

const linkFormSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(100),
  url: z
    .string()
    .trim()
    .min(1, "URL is required")
    .max(2048)
    .refine((value) => /^https?:\/\/\S+\.\S+/i.test(value), {
      message: "Enter a valid URL starting with http:// or https://",
    }),
  type: z.enum(projectLinkTypeValues),
});

type LinkFormData = z.infer<typeof linkFormSchema>;

type ProjectLinksProps = {
  projectId: string;
  links: ProjectLink[];
};

export function ProjectLinks({ projectId, links }: ProjectLinksProps) {
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;
  const { data: permissions } = usePermissions();
  const canManage = permissions?.permissions.project?.includes("update") ?? false;

  // `undefined` = closed, `null` = adding, a link = editing it.
  const [editing, setEditing] = useState<ProjectLink | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<ProjectLink | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["projects", organizationId] });
  }

  async function handleDelete() {
    if (!deleting) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteProjectLink(projectId, deleting.id);
      await refresh();
    } catch (caught) {
      setError(getProjectErrorMessage(caught, "We couldn't delete this link."));
    } finally {
      setIsDeleting(false);
      setDeleting(null);
    }
  }

  // Ordered by type (the order of the type list), so links of a kind sit together.
  const typeOrder = new Map(projectLinkTypes.map((type, index) => [type.value, index]));
  const sorted = [...links].sort(
    (a, b) => (typeOrder.get(a.type) ?? 99) - (typeOrder.get(b.type) ?? 99),
  );

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
            Links
          </h2>
          <p className="text-sm text-muted-foreground">
            Where the project lives: sites, code, files and designs.
          </p>
        </div>

        <Can action="update" resource="project">
          <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
            <Plus /> Add link
          </Button>
        </Can>
      </div>

      {error && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed px-6 py-10 text-center">
          <p className="font-medium">No links yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add the production site, repository, drive folder and other key URLs.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {sorted.map((link) => {
            const type = getLinkType(link.type);
            const safe = isSafeUrl(link.url);

            return (
              <li
                key={link.id}
                className="group relative rounded-xl border bg-card transition-colors hover:border-primary/30"
              >
                {safe ? (
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 pr-20"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <type.icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-medium group-hover:text-primary">
                        <span className="truncate">{link.label}</span>
                        <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {type.label} · {displayUrl(link.url)}
                      </span>
                    </span>
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                ) : (
                  <div className="flex items-center gap-3 p-3 pr-20">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <type.icon className="size-5" />
                    </span>
                    <span className="truncate text-sm">{link.label}</span>
                  </div>
                )}

                {canManage && (
                  <div className="absolute top-1/2 right-2 flex -translate-y-1/2 gap-0.5 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${link.label}`}
                      onClick={() => setEditing(link)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${link.label}`}
                      onClick={() => setDeleting(link)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <LinkFormDialog
        projectId={projectId}
        editing={editing}
        onClose={() => setEditing(undefined)}
        onSaved={async () => {
          await refresh();
          setEditing(undefined);
        }}
      />

      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete link</DialogTitle>
            <DialogDescription>
              Delete <strong>{deleting?.label}</strong>? This cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleting(null)}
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
                "Delete link"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function LinkFormDialog({
  projectId,
  editing,
  onClose,
  onSaved,
}: {
  projectId: string;
  editing: ProjectLink | null | undefined;
  onClose: () => void;
  onSaved: () => void;
}) {
  const open = editing !== undefined;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit link" : "Add link"}</DialogTitle>
          <DialogDescription>
            A key URL for this project. It opens in a new tab.
          </DialogDescription>
        </DialogHeader>

        {/* Mounted only while open, so every opening starts from fresh values. */}
        {open && (
          <LinkForm
            projectId={projectId}
            link={editing}
            onCancel={onClose}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function LinkForm({
  projectId,
  link,
  onCancel,
  onSaved,
}: {
  projectId: string;
  link: ProjectLink | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<LinkFormData>({
    resolver: zodResolver(linkFormSchema),
    defaultValues: {
      label: link?.label ?? "",
      url: link?.url ?? "",
      type: link?.type ?? "other",
    },
  });

  async function onSubmit(values: LinkFormData) {
    setSubmitError(null);

    try {
      if (link) await updateProjectLink(projectId, link.id, values);
      else await createProjectLink(projectId, values);

      onSaved();
    } catch (error) {
      setSubmitError(
        getProjectErrorMessage(error, "We couldn't save this link. Please try again."),
      );
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {projectLinkTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <type.icon /> {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Label *</FormLabel>
              <FormControl>
                <Input placeholder="Production site" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL *</FormLabel>
              <FormControl>
                <Input type="url" placeholder="https://example.com" {...field} />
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
            ) : link ? (
              "Save changes"
            ) : (
              "Add link"
            )}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

