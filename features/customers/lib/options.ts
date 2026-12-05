import type {
  Customer,
  CustomerContractType,
  CustomerStatus,
  CustomerType,
} from "@/features/customers/types/customer";

export const customerTypeLabels: Record<CustomerType, string> = {
  company: "Company",
  government: "Government",
  individual: "Individual",
  internal: "Internal",
};

export const customerStatusLabels: Record<CustomerStatus, string> = {
  active: "Active",
  inactive: "Inactive",
};

export const customerContractLabels: Record<CustomerContractType, string> = {
  fixed: "Fixed price",
  hourly: "Hourly",
  retainer: "Retainer",
  other: "Other",
};

/** Industry is free text in the API; these are the suggested values. */
export const industryOptions = [
  "government",
  "logistics",
  "education",
  "manufacturing",
  "other",
] as const;

export function labelFor(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getPrimaryContact(customer: Pick<Customer, "contacts">) {
  return (
    customer.contacts.find((contact) => contact.isPrimary) ??
    customer.contacts[0] ??
    null
  );
}

export function getTimezoneList(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["UTC"];
  }
}
