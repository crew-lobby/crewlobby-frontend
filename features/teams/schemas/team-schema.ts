import { z } from "zod";

export const teamFormSchema = z.object({
  name: z.string().trim().min(1, "Team name is required").max(120),
  description: z.string().trim().max(2000),
});

export type TeamFormData = z.infer<typeof teamFormSchema>;
