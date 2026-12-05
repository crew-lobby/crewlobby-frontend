"use client";

import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { apiClient } from "@/lib/api/client";
import type { ProjectFormData } from "@/features/projects/schemas/project-schema";
import type {
  MemberCandidate,
  Project,
  ProjectLink,
  ProjectDetail,
  ProjectListItem,
  ProjectMember,
  ProjectRole,
} from "@/features/projects/types/project";

/** The latest projects in the workspace (the Overview page). The Projects page uses the shared table. */
export function useProjects(organizationId?: string) {
  return useQuery({
    queryKey: ["projects", organizationId, "recent"],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: ProjectListItem[] }>("/projects", {
        params: { perPage: 100, sortBy: "createdAt", sortOrder: "desc" },
      });
      return data;
    },
  });
}

export function useProject(organizationId?: string, projectId?: string) {
  return useQuery({
    queryKey: ["projects", organizationId, "detail", projectId],
    enabled: Boolean(organizationId) && Boolean(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<ProjectDetail>(`/projects/${projectId}`);
      return data;
    },
  });
}

/** The roles a person can have on a project. Defined once, on the server. */
export function useProjectRoles() {
  return useQuery({
    queryKey: ["projects", "roles"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: ProjectRole[] }>("/projects/roles");
      return data.data;
    },
  });
}

/** Workspace people who are not on the project yet, filtered on the server. */
export function useProjectCandidates(
  organizationId: string | undefined,
  projectId: string,
  search: string,
) {
  return useQuery({
    queryKey: ["projects", organizationId, "candidates", projectId, search],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: MemberCandidate[] }>(
        `/projects/${projectId}/member-candidates`,
        { params: { search: search || undefined, limit: 30 } },
      );
      return data.data;
    },
  });
}

/** Customers and teams to pick from in the form and in the list filters. */
export function useCustomerOptions(organizationId?: string) {
  return useQuery({
    queryKey: ["customers", organizationId, "options"],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: { id: string; name: string }[] }>(
        "/customers",
        { params: { perPage: 100, sortBy: "name", sortOrder: "asc" } },
      );
      return data.data.map((customer) => ({ value: customer.id, label: customer.name }));
    },
  });
}

export function useTeamOptions(organizationId?: string) {
  return useQuery({
    queryKey: ["teams", organizationId, "options"],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: { id: string; name: string }[] }>(
        "/teams",
        { params: { perPage: 100, sortBy: "name", sortOrder: "asc" } },
      );
      return data.data.map((team) => ({ value: team.id, label: team.name }));
    },
  });
}

/** Form values -> API payload. Empty strings become null so fields can be cleared. */
export function toProjectPayload(values: ProjectFormData) {
  const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());

  return {
    customerId: values.customerId,
    teamId: blankToNull(values.teamId),
    name: values.name.trim(),
    code: values.code.trim(),
    summary: blankToNull(values.summary),
    description: blankToNull(values.description),
    visibility: values.visibility,
    status: values.status,
    phase: values.phase,
    priority: values.priority,
    startDate: blankToNull(values.startDate),
    targetEndDate: blankToNull(values.targetEndDate),
    closeDate: blankToNull(values.closeDate),
    budgetAmount: blankToNull(values.budgetAmount),
    currencyCode: values.currencyCode.trim().toUpperCase(),
    progressPercent: values.progressPercent,
  };
}

export async function createProject(values: ProjectFormData) {
  const { data } = await apiClient.post<Project>("/projects", toProjectPayload(values));
  return data;
}

export async function updateProject(id: string, values: ProjectFormData) {
  const { data } = await apiClient.patch<Project>(
    `/projects/${id}`,
    toProjectPayload(values),
  );
  return data;
}

export async function deleteProject(id: string) {
  await apiClient.delete(`/projects/${id}`);
}

export async function addProjectMember(projectId: string, userId: string, role: string) {
  const { data } = await apiClient.post<{ data: ProjectMember[] }>(
    `/projects/${projectId}/members`,
    { userId, role },
  );
  return data.data;
}

export async function updateProjectMemberRole(
  projectId: string,
  userId: string,
  role: string,
) {
  const { data } = await apiClient.patch<{ data: ProjectMember[] }>(
    `/projects/${projectId}/members/${userId}`,
    { role },
  );
  return data.data;
}

export async function removeProjectMember(projectId: string, userId: string) {
  await apiClient.delete(`/projects/${projectId}/members/${userId}`);
}

export type ProjectLinkInput = {
  label: string;
  url: string;
  type: ProjectLink["type"];
};

export async function createProjectLink(projectId: string, values: ProjectLinkInput) {
  const { data } = await apiClient.post<ProjectLink>(`/projects/${projectId}/links`, values);
  return data;
}

export async function updateProjectLink(
  projectId: string,
  linkId: string,
  values: ProjectLinkInput,
) {
  const { data } = await apiClient.patch<ProjectLink>(
    `/projects/${projectId}/links/${linkId}`,
    values,
  );
  return data;
}

export async function deleteProjectLink(projectId: string, linkId: string) {
  await apiClient.delete(`/projects/${projectId}/links/${linkId}`);
}

export function getProjectErrorMessage(error: unknown, fallback: string) {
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
