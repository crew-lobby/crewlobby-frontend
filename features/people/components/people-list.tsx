"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, Search, Users2, X } from "lucide-react";

import { LoadingSpinner } from "@/components/loading-spinner";
import { PageTitle } from "@/components/page-title";
import { PersonAvatar } from "@/components/person-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { usePeople } from "@/features/people/hooks/use-people";
import type { Person } from "@/features/people/types/person";
import { useTeamOptions } from "@/features/projects/hooks/use-projects";
import { authClient } from "@/lib/auth-client";

const ALL = "all";
const MAX_SKILLS = 3;

const roleLabels: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  manager: "Manager",
  user: "Member",
};

/** Owners and admins stand out; everyone else reads as plain text. */
function roleVariant(role: string) {
  if (role === "owner") return "default" as const;
  if (role === "admin") return "secondary" as const;
  return "muted" as const;
}

export function PeopleList() {
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;
  const currentUserId = session?.user.id;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [teamId, setTeamId] = useState(ALL);
  const [role, setRole] = useState(ALL);

  // Wait for a pause in typing before asking the server.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data: teams } = useTeamOptions(organizationId);
  const { data: people, isPending, isError, isFetching } = usePeople(organizationId, {
    ...(search ? { search } : {}),
    ...(teamId !== ALL ? { teamId } : {}),
    ...(role !== ALL ? { role } : {}),
  });

  if (!organizationId) {
    return (
      <p className="text-sm text-muted-foreground">
        Choose a workspace before viewing people.
      </p>
    );
  }

  const hasFilters = Boolean(search) || teamId !== ALL || role !== ALL;

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <PageTitle
        title="People"
        description={
          people
            ? `${people.length} ${people.length === 1 ? "person" : "people"} in this workspace.`
            : "Everyone in this workspace."
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name, email or job title"
            aria-label="Search people"
            className="pl-8"
          />
        </div>

        <Select value={teamId} onValueChange={setTeamId}>
          <SelectTrigger className="w-full sm:w-48" aria-label="Filter by team">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All teams</SelectItem>
            {teams?.map((team) => (
              <SelectItem key={team.value} value={team.value}>
                {team.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={role} onValueChange={setRole}>
          <SelectTrigger className="w-full sm:w-40" aria-label="Filter by role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All roles</SelectItem>
            {Object.entries(roleLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchInput("");
              setTeamId(ALL);
              setRole(ALL);
            }}
          >
            <X /> Clear
          </Button>
        )}

        {isFetching && !isPending && <LoadingSpinner className="size-4" />}
      </div>

      {isPending && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <li key={index}>
              <Skeleton className="h-40 w-full rounded-xl" />
            </li>
          ))}
        </ul>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          We couldn&apos;t load the people in this workspace.
        </p>
      )}

      {people && people.length === 0 && (
        <div className="rounded-xl border border-dashed px-6 py-16 text-center">
          <p className="font-medium">
            {hasFilters ? "Nobody matches these filters." : "Nobody here yet."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasFilters
              ? "Try another search or clear the filters."
              : "Invite your team from Settings."}
          </p>
        </div>
      )}

      {people && people.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {people.map((person) => (
            <li key={person.userId}>
              <PersonCard person={person} isMe={person.userId === currentUserId} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PersonCard({ person, isMe }: { person: Person; isMe: boolean }) {
  const skills = person.skills ?? [];
  const shown = skills.slice(0, MAX_SKILLS);
  const extra = skills.length - shown.length;

  return (
    <Link
      href={`/dashboard/people/${person.userId}`}
      className="flex h-full flex-col gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary/40"
    >
      <div className="flex items-start gap-3">
        <PersonAvatar
          name={person.name}
          image={person.photoUrl || person.image}
          className="size-14"
        />

        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-medium">
            <span className="truncate">{person.name}</span>
            {isMe && <span className="text-xs text-muted-foreground">(you)</span>}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {person.jobTitle ?? person.email}
          </p>
        </div>

        <Badge variant={roleVariant(person.role)} className="shrink-0">
          {roleLabels[person.role] ?? person.role}
        </Badge>
      </div>

      <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
        {person.teams.length > 0 && (
          <span className="flex items-center gap-1.5">
            <Users2 className="size-3.5 shrink-0" />
            <span className="truncate">{person.teams.join(", ")}</span>
          </span>
        )}
        {person.location && (
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{person.location}</span>
          </span>
        )}
      </div>

      {shown.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-1.5">
          {shown.map((skill) => (
            <Badge key={skill} variant="secondary">
              {skill}
            </Badge>
          ))}
          {extra > 0 && <Badge variant="muted">+{extra}</Badge>}
        </div>
      )}
    </Link>
  );
}
