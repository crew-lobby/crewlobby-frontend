export type ProfileLink = {
  label: string;
  url: string;
};

export type ProfileFields = {
  preferredName: string | null;
  photoUrl: string | null;
  location: string | null;
  timezone: string | null;
  about: string | null;
  skills: string[];
  github: string | null;
  linkedin: string | null;
  personalWebsite: string | null;
  otherLinks: ProfileLink[];
};

export type Employment = {
  jobTitle: string | null;
  workEmail: string | null;
  startDate: string | null;
  teamId: string | null;
  managerId: string | null;
  team: {
    id: string;
    name: string;
  } | null;
  manager: {
    userId: string;
    name: string;
    image: string | null;
  } | null;
};

export type ProfileView = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  profile: ProfileFields | null;
  employment: Employment | null;
  teams: { id: string; name: string; description: string | null }[];
  projects: {
    id: string;
    name: string;
    code: string;
    summary: string | null;
    status: "active" | "paused" | "cancelled" | "completed";
    progressPercent: number;
    role: string;
  }[];
};