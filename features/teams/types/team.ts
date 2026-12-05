export type Team = {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TeamListItem = Team & {
  memberCount: number;
  projectCount: number;
};

export type TeamMember = {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  jobTitle: string | null;
};

export type TeamProject = {
  id: string;
  name: string;
  code: string;
  status: string;
};

export type TeamWithMembers = Team & {
  members: TeamMember[];
  projects: TeamProject[];
};

export type TeamsResponse = {
  data: TeamListItem[];
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
};

export type MemberCandidate = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
};
