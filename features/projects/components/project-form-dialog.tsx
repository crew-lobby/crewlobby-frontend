"use client";

import { useState } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { Globe, Lock } from "lucide-react";

import { LoadingSpinner } from "@/components/loading-spinner";
import { MarkdownEditor } from "@/components/markdown-editor";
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
import { CustomerCombobox } from "@/features/projects/components/customer-combobox";
import {
  createProject,
  getProjectErrorMessage,
  updateProject,
  useTeamOptions,
} from "@/features/projects/hooks/use-projects";
import {
  projectPhaseLabels,
  projectPriorityLabels,
  projectStatusLabels,
} from "@/features/projects/lib/options";
import {
  emptyProjectForm,
  projectFormSchema,
  projectPhaseValues,
  projectPriorityValues,
  projectStatusValues,
  type ProjectFormData,
} from "@/features/projects/schemas/project-schema";
import type { Project } from "@/features/projects/types/project";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const NO_TEAM = "none";

type ProjectFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set the dialog edits this project; otherwise it creates one. */
  project?: Project | null;
  /** Name of the project's customer, so the dropdown can show it right away. */
  customerName?: string;
  onSaved: (project: Project) => void;
};

function toFormValues(project?: Project | null): ProjectFormData {
  if (!project) return emptyProjectForm;

  return {
    customerId: project.customerId,
    teamId: project.teamId ?? "",
    name: project.name,
    code: project.code,
    summary: project.summary ?? "",
    description: project.description ?? "",
    visibility: project.visibility,
    status: project.status,
    phase: project.phase,
    priority: project.priority,
    startDate: project.startDate?.slice(0, 10) ?? "",
    targetEndDate: project.targetEndDate?.slice(0, 10) ?? "",
    closeDate: project.closeDate?.slice(0, 10) ?? "",
    budgetAmount: project.budgetAmount ?? "",
    currencyCode: project.currencyCode,
    progressPercent: project.progressPercent,
  };
}

function EnumSelect<T extends string>({
  control,
  name,
  label,
  options,
  labels,
}: {
  control: Control<ProjectFormData>;
  name: "status" | "phase" | "priority";
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {labels[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  customerName,
  onSaved,
}: ProjectFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            Every project belongs to a customer.
          </DialogDescription>
        </DialogHeader>

        {/* Mounted only while open, so every opening starts from fresh values. */}
        {open && (
          <ProjectForm
            project={project}
            customerName={customerName}
            onCancel={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProjectForm({
  project,
  customerName,
  onCancel,
  onSaved,
}: {
  project?: Project | null;
  customerName?: string;
  onCancel: () => void;
  onSaved: (project: Project) => void;
}) {
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;
  const { data: teams } = useTeamOptions(organizationId);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ProjectFormData>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: toFormValues(project),
  });

  const status = useWatch({ control: form.control, name: "status" });
  const isClosed = status === "completed" || status === "cancelled";

  async function onSubmit(values: ProjectFormData) {
    setSubmitError(null);

    try {
      const saved = project
        ? await updateProject(project.id, values)
        : await createProject(values);

      onSaved(saved);
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        form.setError("code", {
          message: getProjectErrorMessage(error, "This code is already used."),
        });
        return;
      }

      setSubmitError(
        getProjectErrorMessage(
          error,
          "We couldn't save this project. Please check the fields and try again.",
        ),
      );
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
        <section className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="customerId"
            render={({ field, fieldState }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Customer *</FormLabel>
                <FormControl>
                  <CustomerCombobox
                    value={field.value}
                    valueLabel={customerName}
                    invalid={Boolean(fieldState.error)}
                    onChange={(id) => field.onChange(id)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name *</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Code *</FormLabel>
                <FormControl>
                  <Input placeholder="WEB-001" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="summary"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Summary</FormLabel>
                <FormControl>
                  <Input placeholder="One-line overview" maxLength={280} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <MarkdownEditor
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="What does this project do? Markdown is supported."
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="visibility"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Visibility *</FormLabel>
                <div role="radiogroup" aria-label="Visibility" className="grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      { value: "public", label: "Public", hint: "Everyone in the workspace sees it", icon: Globe },
                      { value: "private", label: "Private", hint: "Only members, the linked team and admins", icon: Lock },
                    ] as const
                  ).map(({ value, label, hint, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={field.value === value}
                      onClick={() => field.onChange(value)}
                      className={cn(
                        "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                        field.value === value
                          ? "border-primary bg-primary/5"
                          : "hover:bg-muted/50",
                      )}
                    >
                      <Icon className="mt-0.5 size-4 shrink-0" />
                      <span>
                        <span className="block text-sm font-medium">{label}</span>
                        <span className="block text-xs text-muted-foreground">{hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <EnumSelect
            control={form.control}
            name="status"
            label="Status *"
            options={projectStatusValues}
            labels={projectStatusLabels}
          />
          <EnumSelect
            control={form.control}
            name="phase"
            label="Phase *"
            options={projectPhaseValues}
            labels={projectPhaseLabels}
          />
          <EnumSelect
            control={form.control}
            name="priority"
            label="Priority"
            options={projectPriorityValues}
            labels={projectPriorityLabels}
          />

          <FormField
            control={form.control}
            name="teamId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Team</FormLabel>
                <Select
                  value={field.value || NO_TEAM}
                  onValueChange={(value) => field.onChange(value === NO_TEAM ? "" : value)}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NO_TEAM}>No team</SelectItem>
                    {teams?.map((team) => (
                      <SelectItem key={team.value} value={team.value}>
                        {team.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="targetEndDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Target end date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {isClosed && (
            <FormField
              control={form.control}
              name="closeDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Close date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="budgetAmount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Budget</FormLabel>
                <FormControl>
                  <Input type="number" min={0} step="0.01" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="currencyCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Currency</FormLabel>
                <FormControl>
                  <Input maxLength={3} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="progressPercent"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Progress (%)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={field.value}
                    onChange={(event) => field.onChange(Number(event.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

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
            ) : project ? (
              "Save changes"
            ) : (
              "Create project"
            )}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
