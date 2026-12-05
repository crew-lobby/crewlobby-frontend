import { z } from "zod";

export const customerTypeValues = [
  "company",
  "government",
  "individual",
  "internal",
] as const;
export const customerStatusValues = ["active", "inactive"] as const;
export const customerContractTypeValues = [
  "fixed",
  "hourly",
  "retainer",
  "other",
] as const;

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => /^https?:\/\/\S+\.\S+/i.test(value), {
    message: "Enter a valid URL starting with http:// or https://",
  });

export const customerFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(150),
  type: z.enum(customerTypeValues),
  status: z.enum(customerStatusValues),
  contractType: z.enum(customerContractTypeValues),
  industry: z.string().trim().max(80),
  description: z.string().trim().max(5000),
  address: z.string().trim().max(500),
  city: z.string().trim().max(100),
  state: z.string().trim().max(100),
  country: z.string().trim().max(100),
  timezone: z.string().trim(),
  website: z.union([z.literal(""), httpUrl]),
  socialLinks: z
    .array(
      z.object({
        platform: z.string().trim().min(1, "Platform is required").max(50),
        url: httpUrl,
      }),
    )
    .max(20),
  contacts: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Contact name is required").max(120),
        role: z.string().trim().max(120),
        email: z.union([z.literal(""), z.string().trim().email("Invalid email")]),
        phone: z.union([
          z.literal(""),
          z
            .string()
            .trim()
            .regex(/^\+?[0-9 ()\-.]{7,25}$/, "Invalid phone number"),
        ]),
        isPrimary: z.boolean(),
      }),
    )
    .max(50),
});

export type CustomerFormData = z.infer<typeof customerFormSchema>;

export const emptyCustomerForm: CustomerFormData = {
  name: "",
  type: "company",
  status: "active",
  contractType: "fixed",
  industry: "",
  description: "",
  address: "",
  city: "",
  state: "",
  country: "",
  timezone: "",
  website: "",
  socialLinks: [],
  contacts: [],
};
