"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Globe,
  Lock,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";

import { ImagePicker } from "@/components/image-picker";
import { LoadingSpinner } from "@/components/loading-spinner";
import { PersonAvatar } from "@/components/person-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CopyButton } from "@/features/customers/components/copy-button";
import {
  StatusBadge,
  TypeBadge,
} from "@/features/customers/components/customer-badges";
import { CustomerFormDialog } from "@/features/customers/components/customer-form-dialog";
import { CustomerLogo } from "@/features/customers/components/customer-logo";
import { DeleteCustomerDialog } from "@/features/customers/components/delete-customer-dialog";
import { LocalTime } from "@/features/customers/components/local-time";
import {
  setCustomerLogoUrl,
  uploadCustomerLogo,
  useCustomer,
} from "@/features/customers/hooks/use-customers";
import {
  customerContractLabels,
  labelFor,
} from "@/features/customers/lib/options";
import { usePermissions } from "@/features/permissions/hooks/use-permissions";
import {
  formatDay,
  projectPhaseLabels,
  projectStatusLabels,
  projectStatusVariant,
} from "@/features/projects/lib/options";
import type { ProjectListItem } from "@/features/projects/types/project";
import { apiClient } from "@/lib/api/client";
import { authClient } from "@/lib/auth-client";

const headingClass =
  "font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight";

/** Only ever link to http(s) URLs. */
function safeHref(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

function Property({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  );
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div>
      <p className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
        {value}
      </p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function CustomerDetail({ customerId }: { customerId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const { data: customer, isPending, isError } = useCustomer(organizationId, customerId);
  const projects = useCustomerProjects(organizationId, customerId);
  const { data: permissions } = usePermissions();
  const canUpdate = permissions?.permissions.customer?.includes("update") ?? false;
  const canDelete = permissions?.permissions.customer?.includes("delete") ?? false;

  const [isEditing, setIsEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!organizationId) {
    return (
      <p className="text-sm text-muted-foreground">
        Choose a workspace before viewing customers.
      </p>
    );
  }

  if (isPending) {
    return (
      <div className="flex min-h-40 w-full items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-destructive">We couldn&apos;t find this customer.</p>
        <Button asChild variant="outline" className="w-fit">
          <Link href="/dashboard/customers">Back to customers</Link>
        </Button>
      </div>
    );
  }

  const cityLine = [customer.city, customer.state, customer.country].filter(Boolean).join(", ");
  const websiteHref = customer.website ? safeHref(customer.website) : null;
  // Primary contact first.
  const contacts = [...customer.contacts].sort(
    (a, b) => Number(b.isPrimary) - Number(a.isPrimary),
  );
  const list = projects.data ?? [];
  const activeCount = list.filter((project) => project.status === "active").length;
  const completedCount = list.filter((project) => project.status === "completed").length;

  return (
    <div className="flex w-full min-w-0 flex-col gap-8">
      <header className="flex flex-col gap-6 border-b pb-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/dashboard/customers"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Customers
          </Link>

          {(canUpdate || canDelete) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Customer actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {canUpdate && (
                  <DropdownMenuItem onSelect={() => setIsEditing(true)}>
                    <Pencil /> Edit customer
                  </DropdownMenuItem>
                )}
                {canUpdate && canDelete && <DropdownMenuSeparator />}
                {canDelete && (
                  <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
                    <Trash2 /> Delete customer
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
            <ImagePicker
              noun="logo"
              image={customer.logoUrl}
              canEdit={canUpdate}
              className="w-fit rounded-2xl"
              onUpload={async (file) => {
                await uploadCustomerLogo(customer.id, file);
                await queryClient.invalidateQueries({ queryKey: ["customers", organizationId] });
              }}
              onSetUrl={async (url) => {
                await setCustomerLogoUrl(customer.id, url);
                await queryClient.invalidateQueries({ queryKey: ["customers", organizationId] });
              }}
            >
              <CustomerLogo name={customer.name} logoUrl={customer.logoUrl} />
            </ImagePicker>

            <div className="min-w-0">
              <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
                {customer.name}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                <StatusBadge status={customer.status} />
                <TypeBadge type={customer.type} />
                {customer.industry && customer.industry !== customer.type && (
                  <span className="text-muted-foreground">{labelFor(customer.industry)}</span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
                {cityLine && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-4" /> {cityLine}
                  </span>
                )}
                {customer.timezone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-4" />
                    <LocalTime timezone={customer.timezone} />
                  </span>
                )}
                {websiteHref && (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-primary"
                  >
                    <Globe className="size-4" />
                    {websiteHref.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 gap-8">
            <Stat value={projects.data ? list.length : "–"} label="Projects" />
            <Stat value={projects.data ? activeCount : "–"} label="Active" />
            <Stat value={projects.data ? completedCount : "–"} label="Completed" />
          </div>
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-10">
          {customer.description && (
            <section>
              <h2 className={`${headingClass} mb-3`}>About</h2>
              <p className="max-w-3xl text-sm leading-6 whitespace-pre-wrap text-muted-foreground">
                {customer.description}
              </p>
            </section>
          )}

          <section>
            <h2 className={`${headingClass} mb-4`}>Projects</h2>
            <CustomerProjects
              projects={list}
              isPending={projects.isPending}
              isError={projects.isError}
            />
          </section>

          <section>
            <h2 className={`${headingClass} mb-4`}>Contacts</h2>
            {contacts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No contacts yet.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {contacts.map((contact, index) => (
                  <li
                    key={`${contact.name}-${index}`}
                    className="flex gap-3 rounded-xl border bg-card p-4"
                  >
                    <PersonAvatar name={contact.name} className="size-12" />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        <span className="truncate">{contact.name}</span>
                        {contact.isPrimary && <Badge>Primary</Badge>}
                      </p>
                      {contact.role && (
                        <p className="truncate text-sm text-muted-foreground">{contact.role}</p>
                      )}

                      {contact.email && (
                        <div className="mt-2 flex items-center gap-1.5 text-sm">
                          <Mail className="size-3.5 shrink-0 text-muted-foreground" />
                          <a
                            href={`mailto:${contact.email}`}
                            className="truncate hover:text-primary"
                          >
                            {contact.email}
                          </a>
                          <CopyButton value={contact.email} label="email" />
                        </div>
                      )}

                      {contact.phone && (
                        <div className="flex items-center gap-1.5 text-sm">
                          <Phone className="size-3.5 shrink-0 text-muted-foreground" />
                          <a
                            href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                            className="truncate hover:text-primary"
                          >
                            {contact.phone}
                          </a>
                          <CopyButton value={contact.phone} label="phone" />
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <h2 className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Details
          </h2>
          <dl className="divide-y">
            <Property label="Contract">{customerContractLabels[customer.contractType]}</Property>
            {customer.address && <Property label="Address">{customer.address}</Property>}
            {customer.timezone && <Property label="Timezone">{customer.timezone}</Property>}
            <Property label="Customer since">
              {new Date(customer.createdAt).toLocaleDateString()}
            </Property>
          </dl>

          {customer.socialLinks.length > 0 && (
            <>
              <h2 className="mt-6 mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Social
              </h2>
              <ul className="flex flex-wrap gap-2">
                {customer.socialLinks.map((link) => {
                  const href = safeHref(link.url);
                  if (!href) return null;

                  return (
                    <li key={`${link.platform}-${link.url}`}>
                      <Button asChild variant="outline" size="sm">
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {link.platform} <ExternalLink />
                        </a>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </aside>
      </div>

      <CustomerFormDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        customer={customer}
        onSaved={async () => {
          await queryClient.invalidateQueries({ queryKey: ["customers", organizationId] });
          setIsEditing(false);
        }}
      />

      <DeleteCustomerDialog
        customer={deleting ? customer : null}
        onOpenChange={(open) => setDeleting(open)}
        onDeleted={async () => {
          // Drop the deleted customer's own query first so it is not refetched (404).
          queryClient.removeQueries({
            queryKey: ["customers", organizationId, "detail", customerId],
          });
          await queryClient.invalidateQueries({ queryKey: ["customers", organizationId] });
          router.replace("/dashboard/customers");
        }}
      />
    </div>
  );
}

/** The customer's projects (only the ones this person is allowed to see). */
function useCustomerProjects(organizationId: string | undefined, customerId: string) {
  return useQuery({
    queryKey: ["projects", organizationId, "by-customer", customerId],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: ProjectListItem[] }>("/projects", {
        params: {
          perPage: 100,
          sortBy: "name",
          sortOrder: "asc",
          filters: JSON.stringify([{ field: "customerId", operator: "is", value: customerId }]),
        },
      });
      return data.data;
    },
  });
}

function CustomerProjects({
  projects,
  isPending,
  isError,
}: {
  projects: ProjectListItem[];
  isPending: boolean;
  isError: boolean;
}) {
  if (isPending) return <LoadingSpinner className="size-4" />;

  if (isError) {
    return <p className="text-sm text-destructive">We couldn&apos;t load the projects.</p>;
  }

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed px-6 py-10 text-center">
        <p className="font-medium">No projects yet.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Projects created for this customer will show up here.
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
      {projects.map((project) => (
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
              <p className="flex items-center gap-1.5 font-medium">
                <span className="truncate">{project.name}</span>
                {project.visibility === "private" && (
                  <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Private" />
                )}
              </p>
              {project.summary && (
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{project.summary}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                <span>
                  {projectPhaseLabels[project.phase]} · {project.progressPercent}%
                </span>
                {project.targetEndDate && <span>{formatDay(project.targetEndDate)}</span>}
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${project.progressPercent}%` }}
                />
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
