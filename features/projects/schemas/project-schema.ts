import { z } from "zod";

export const projectStatusValues = [
  "active",
  "paused",
  "cancelled",
  "completed",
] as const;
export const projectVisibilityValues = ["public", "private"] as const;
export const projectPhaseValues = [
  "discovery",
  "build",
  "maintenance",
  "support",
] as const;
export const projectPriorityValues = [
  "low",
  "medium",
  "high",
  "critical",
] as const;

export const projectFormSchema = z
  .object({
    customerId: z.string().min(1, "Choose a customer"),
    teamId: z.string(),
    name: z.string().trim().min(1, "Name is required").max(150),
    code: z.string().trim().min(1, "Code is required").max(30),
    summary: z.string().trim().max(280, "Keep it under 280 characters"),
    description: z.string().max(20000),
    visibility: z.enum(projectVisibilityValues),
    status: z.enum(projectStatusValues),
    phase: z.enum(projectPhaseValues),
    priority: z.enum(projectPriorityValues),
    startDate: z.string(),
    targetEndDate: z.string(),
    closeDate: z.string(),
    budgetAmount: z
      .string()
      .refine((value) => value === "" || (!Number.isNaN(Number(value)) && Number(value) >= 0), {
        message: "Budget must be 0 or more",
      }),
    currencyCode: z.string().trim().length(3, "Use a 3-letter currency code"),
    progressPercent: z.number().int().min(0).max(100),
  })
  .refine(
    (value) =>
      !value.startDate || !value.targetEndDate || value.targetEndDate >= value.startDate,
    {
      message: "Target end date must be on or after the start date",
      path: ["targetEndDate"],
    },
  );

export type ProjectFormData = z.infer<typeof projectFormSchema>;

export const emptyProjectForm: ProjectFormData = {
  customerId: "",
  teamId: "",
  name: "",
  code: "",
  summary: "",
  description: "",
  visibility: "public",
  status: "active",
  phase: "discovery",
  priority: "medium",
  startDate: "",
  targetEndDate: "",
  closeDate: "",
  budgetAmount: "",
  currencyCode: "USD",
  progressPercent: 0,
};
