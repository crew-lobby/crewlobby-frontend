export type Person = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  photoUrl: string | null;
  role: string;
  jobTitle: string | null;
  location: string | null;
  skills: string[] | null;
  teams: string[];
};

export type PeopleQuery = {
  search?: string;
  teamId?: string;
  role?: string;
};
