"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  Briefcase,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Users2,
} from "lucide-react";

import { MarkdownView } from "@/components/markdown-view";
import { PersonAvatar } from "@/components/person-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/features/customers/components/copy-button";
import { LocalTime } from "@/features/customers/components/local-time";
import type { ProfileView } from "@/features/profile/types/profile";
import { useProjectRoles } from "@/features/projects/hooks/use-projects";
import {
  projectStatusLabels,
  projectStatusVariant,
} from "@/features/projects/lib/options";

const headingClass =
  "font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight";

function links(profile: ProfileView) {
  const fields = profile.profile;
  if (!fields) return [];

  return [
    { label: "GitHub", url: fields.github },
    { label: "LinkedIn", url: fields.linkedin },
    { label: "Website", url: fields.personalWebsite },
    ...fields.otherLinks,
  ].filter((link): link is { label: string; url: string } =>
    Boolean(link.url && /^https?:\/\//i.test(link.url)),
  );
}

function formatStart(day: string) {
  return new Date(`${day.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

export function ProfileHeader({
  profile,
  displayName,
  preferredName,
  photo,
  onEdit,
}: {
  profile: ProfileView;
  displayName: string;
  preferredName: string | null | undefined;
  photo: ReactNode;
  onEdit?: () => void;
}) {
  const jobTitle = profile.employment?.jobTitle;
  const location = profile.profile?.location;
  const timezone = profile.profile?.timezone;
  const email = profile.employment?.workEmail || profile.email;

  return (
    <header className="flex flex-col gap-6 border-b pb-8 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
        {photo}

        <div className="min-w-0">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
            {displayName}
          </h1>

          <p className="mt-1 text-base text-muted-foreground">
            {jobTitle || "No job title yet"}
            {preferredName && preferredName !== displayName && ` · Goes by ${preferredName}`}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Mail className="size-4" />
              <a href={`mailto:${email}`} className="hover:text-primary">
                {email}
              </a>
              <CopyButton value={email} label="email" />
            </span>
            {location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" /> {location}
              </span>
            )}
            {timezone && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4" /> <LocalTime timezone={timezone} />
              </span>
            )}
          </div>

          {links(profile).length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {links(profile).map((link) => (
                <li key={`${link.label}-${link.url}`}>
                  <Button asChild variant="outline" size="sm">
                    <a href={link.url} target="_blank" rel="noopener noreferrer">
                      {link.label} <ExternalLink />
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {onEdit && (
        <Button variant="outline" onClick={onEdit} className="w-fit shrink-0">
          <Pencil /> Edit profile
        </Button>
      )}
    </header>
  );
}

function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{children}</dd>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed px-5 py-6 text-sm text-muted-foreground">
      {children}
    </p>
  );
}

export function ProfileOverview({
  profile,
  isOwnProfile,
  onEdit,
}: {
  profile: ProfileView;
  isOwnProfile: boolean;
  onEdit?: () => void;
}) {
  const { data: roles } = useProjectRoles();
  const fields = profile.profile;
  const employment = profile.employment;
  const manager = employment?.manager;
  const who = isOwnProfile ? "You are" : "This person is";

  // Only the owner of the profile is nudged to fill it in.
  const missing = [
    !(fields?.photoUrl || profile.image) && "a photo",
    !fields?.about && "a short bio",
    !fields?.skills.length && "your skills",
    !fields?.location && "your location",
  ].filter(Boolean) as string[];

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-10">
        {isOwnProfile && missing.length > 0 && (
          <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">
              <span className="font-medium">Complete your profile.</span> Add{" "}
              {missing.join(", ")} so the team gets to know you.
            </p>
            {onEdit && (
              <Button size="sm" onClick={onEdit} className="w-fit shrink-0">
                Complete profile
              </Button>
            )}
          </div>
        )}

        <section>
          <h2 className={`${headingClass} mb-3`}>About</h2>
          {fields?.about ? (
            <MarkdownView value={fields.about} />
          ) : (
            <p className="text-sm text-muted-foreground">No bio yet.</p>
          )}
        </section>

        <section>
          <h2 className={`${headingClass} mb-4`}>Projects</h2>
          {profile.projects.length === 0 ? (
            <Empty>{who} not on any project yet.</Empty>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {profile.projects.map((project) => (
                <li key={project.id}>
                  <Link
                    href={`/dashboard/projects/${project.id}`}
                    className="flex h-full flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        {project.code}
                      </span>
                      <Badge variant={projectStatusVariant[project.status]}>
                        {projectStatusLabels[project.status]}
                      </Badge>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{project.name}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {roles?.find((role) => role.value === project.role)?.label ?? project.role}
                      </p>
                    </div>
                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-muted"
                      title={`${project.progressPercent}% complete`}
                    >
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${project.progressPercent}%` }}
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className={`${headingClass} mb-4`}>Teams</h2>
          {profile.teams.length === 0 ? (
            <Empty>{who} not in any team yet.</Empty>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {profile.teams.map((team) => (
                <li key={team.id}>
                  <Link
                    href={`/dashboard/teams/${team.id}`}
                    className="flex h-full items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Users2 className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{team.name}</span>
                      {team.description && (
                        <span className="block truncate text-sm text-muted-foreground">
                          {team.description}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="flex flex-col gap-8 lg:sticky lg:top-20 lg:self-start">
        <div>
          <h2 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Skills
          </h2>
          {fields?.skills.length ? (
            <ul className="flex flex-wrap gap-2">
              {fields.skills.map((skill) => (
                <li key={skill}>
                  <Badge variant="secondary" className="px-3 py-1">
                    {skill}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No skills listed.</p>
          )}
        </div>

        <div>
          <h2 className="mb-1 flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <Briefcase className="size-3.5" /> Work
          </h2>
          <dl className="divide-y">
            <Property label="Account email">{profile.email}</Property>
            {employment?.startDate && (
              <Property label="Here since">{formatStart(employment.startDate)}</Property>
            )}
            {employment?.team && (
              <Property label="Main team">
                <Link href={`/dashboard/teams/${employment.team.id}`} className="hover:text-primary">
                  {employment.team.name}
                </Link>
              </Property>
            )}
            {fields?.timezone && <Property label="Timezone">{fields.timezone}</Property>}
          </dl>
        </div>

        {manager && (
          <div>
            <h2 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Reports to
            </h2>
            <Link
              href={`/dashboard/people/${manager.userId}`}
              className="flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-primary/40"
            >
              <PersonAvatar name={manager.name} image={manager.image} className="size-10" />
              <span className="truncate text-sm font-medium">{manager.name}</span>
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
