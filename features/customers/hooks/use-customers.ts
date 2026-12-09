"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { apiClient } from "@/lib/api/client";
import type { CustomerFormData } from "@/features/customers/schemas/customer-schema";
import type {
  Customer,
  CustomersQuery,
  CustomersResponse,
} from "@/features/customers/types/customer";

export function useCustomers(
  organizationId: string | undefined,
  query: CustomersQuery,
) {
  return useQuery({
    queryKey: ["customers", organizationId, query],
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await apiClient.get<CustomersResponse>("/customers", {
        params: query,
      });
      return data;
    },
  });
}

export function useCustomer(
  organizationId: string | undefined,
  customerId: string | undefined,
) {
  return useQuery({
    queryKey: ["customers", organizationId, "detail", customerId],
    enabled: Boolean(organizationId) && Boolean(customerId),
    queryFn: async () => {
      const { data } = await apiClient.get<Customer>(`/customers/${customerId}`);
      return data;
    },
  });
}

/** Form values -> API payload: empty strings become null so fields can be cleared. */
export function toCustomerPayload(values: CustomerFormData) {
  const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());

  return {
    name: values.name.trim(),
    type: values.type,
    status: values.status,
    contractType: values.contractType,
    industry: blankToNull(values.industry),
    description: blankToNull(values.description),
    address: blankToNull(values.address),
    city: blankToNull(values.city),
    state: blankToNull(values.state),
    country: blankToNull(values.country),
    timezone: blankToNull(values.timezone),
    website: blankToNull(values.website),
    socialLinks: values.socialLinks,
    contacts: values.contacts.map((contact) => ({
      name: contact.name.trim(),
      role: blankToNull(contact.role),
      email: blankToNull(contact.email),
      phone: blankToNull(contact.phone),
      isPrimary: contact.isPrimary,
    })),
  };
}

export async function createCustomer(values: CustomerFormData) {
  const { data } = await apiClient.post<Customer>(
    "/customers",
    toCustomerPayload(values),
  );
  return data;
}

export async function updateCustomer(id: string, values: CustomerFormData) {
  const { data } = await apiClient.patch<Customer>(
    `/customers/${id}`,
    toCustomerPayload(values),
  );
  return data;
}

export async function deleteCustomer(id: string) {
  await apiClient.delete(`/customers/${id}`);
}

/** Turns an API error into a message the user can read. */
export function getCustomerErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: string } | undefined)
      ?.message;

    if (error.response?.status === 403) {
      return "You don't have permission to do this.";
    }

    if (message && message !== "Validation error") return message;
  }

  return fallback;
}

export async function uploadCustomerLogo(id: string, file: File) {
  const { data } = await apiClient.put<Customer>(`/customers/${id}/logo`, file, {
    headers: { "Content-Type": file.type },
  });
  return data;
}

/** An empty string removes the logo. */
export async function setCustomerLogoUrl(id: string, url: string) {
  const { data } = await apiClient.patch<Customer>(`/customers/${id}`, {
    logoUrl: url === "" ? null : url,
  });
  return data;
}
