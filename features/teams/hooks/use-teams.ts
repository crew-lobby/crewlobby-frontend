"use client";

import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { apiClient } from "@/lib/api/client";
import type { TeamFormData } from "@/features/teams/schemas/team-schema";
import type {
  MemberCandidate,
  Team,
  TeamsResponse,
  TeamWithMembers,
} from "@/features/teams/types/team";

/** Every team of the workspace, by name. For dropdowns; the Teams page uses the shared table. */
export function useTeams(organizationId?: string) {
  return useQuery({
    queryKey: ["teams", organizationId, "all"],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data } = await apiClient.get<TeamsResponse>("/teams", {
        params: { perPage: 100, sortBy: "name", sortOrder: "asc" },
      });
      return data;
    },
  });
}

export function useTeam(organizationId?: string, teamId?: string) {
  return useQuery({
    queryKey: ["teams", organizationId, "detail", teamId],
    enabled: Boolean(organizationId) && Boolean(teamId),
    queryFn: async () => {
      const { data } = await apiClient.get<TeamWithMembers>(`/teams/${teamId}`);
      return data;
    },
  });
}

/** Workspace members who are not in the team yet, filtered on the server. */
export function useTeamCandidates(
  organizationId: string | undefined,
  teamId: string,
  search: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["teams", organizationId, "candidates", teamId, search],
    enabled: enabled && Boolean(organizationId),
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: MemberCandidate[] }>(
        `/teams/${teamId}/candidates`,
        { params: { search: search || undefined, limit: 30 } },
      );
      return data.data;
    },
  });
}

function toPayload(values: TeamFormData) {
  return {
    name: values.name.trim(),
    description: values.description.trim() === "" ? null : values.description.trim(),
  };
}

export async function createTeam(values: TeamFormData) {
  const { data } = await apiClient.post<Team>("/teams", toPayload(values));
  return data;
}

export async function updateTeam(teamId: string, values: TeamFormData) {
  const { data } = await apiClient.patch<Team>(
    `/teams/${teamId}`,
    toPayload(values),
  );
  return data;
}

export async function deleteTeam(teamId: string) {
  await apiClient.delete(`/teams/${teamId}`);
}

export async function addTeamMembers(teamId: string, userIds: string[]) {
  const { data } = await apiClient.post<TeamWithMembers>(
    `/teams/${teamId}/members`,
    { userIds },
  );
  return data;
}

export async function removeTeamMember(teamId: string, userId: string) {
  await apiClient.delete(`/teams/${teamId}/members/${userId}`);
}

export function getTeamErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    if (error.response?.status === 403) {
      return "You don't have permission to do this.";
    }

    const message = (error.response?.data as { message?: string } | undefined)
      ?.message;

    if (message && message !== "Validation error") return message;
  }

  return fallback;
}
