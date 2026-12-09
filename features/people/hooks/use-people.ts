"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { apiClient } from "@/lib/api/client";
import type { PeopleQuery, Person } from "@/features/people/types/person";

export function usePeople(organizationId: string | undefined, query: PeopleQuery) {
  return useQuery({
    queryKey: ["people", organizationId, query],
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: Person[] }>("/organizations/people", {
        params: query,
      });
      return data.data;
    },
  });
}
