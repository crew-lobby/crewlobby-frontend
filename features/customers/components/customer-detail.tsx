"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";

import { DetailField } from "@/components/detail-field";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/features/customers/components/copy-button";
import {
  StatusBadge,
  TypeBadge,
} from "@/features/customers/components/customer-badges";
import { CustomerFormDialog } from "@/features/customers/components/customer-form-dialog";
import { DeleteCustomerDialog } from "@/features/customers/components/delete-customer-dialog";
import { LocalTime } from "@/features/customers/components/local-time";
import { useCustomer } from "@/features/customers/hooks/use-customers";
import {
  customerContractLabels,
  labelFor,
} from "@/features/customers/lib/options";
import { Can } from "@/features/permissions/components/can";
import { authClient } from "@/lib/auth-client";
import { apiClient } from "@/lib/api/client";
import { useQuery } from "@tanstack/react-query";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border p-5">
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Only ever link to http(s) URLs. */
function safeHref(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

export function CustomerDetail({ customerId }: { customerId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const { data: customer, isPending, isError } = useCustomer(
    organizationId,
    customerId,
  );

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
      <div className="flex min-h-40 items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-destructive">
          We couldn&apos;t find this customer.
        </p>
        <Button asChild variant="outline" className="w-fit">
          <Link href="/dashboard/customers">Back to customers</Link>
        </Button>
      </div>
    );
  }

  const location = [customer.address, customer.city, customer.state, customer.country]
    .filter(Boolean)
    .join(", ");
  const websiteHref = customer.website ? safeHref(customer.website) : null;

  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <Link
        href="/dashboard/customers"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Customers
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight sm:text-3xl">
            {customer.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={customer.status} />
            <TypeBadge type={customer.type} />
            {customer.industry && (
              <span className="text-sm text-muted-foreground">
                {labelFor(customer.industry)}
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <Can action="update" resource="customer">
            <Button variant="outline" onClick={() => setIsEditing(true)}>
              <Pencil /> Edit
            </Button>
          </Can>
          <Can action="delete" resource="customer">
            <Button variant="destructive" onClick={() => setDeleting(true)}>
              <Trash2 /> Delete
            </Button>
          </Can>
        </div>
      </header>

      {customer.description && (
        <Section title="Description">
          <p className="text-sm whitespace-pre-wrap">{customer.description}</p>
        </Section>
      )}

      <Section title="Contract">
        <dl className="grid gap-4 sm:grid-cols-2">
          <DetailField
            label="Contract type"
            value={customerContractLabels[customer.contractType]}
          />
          <DetailField
            label="Customer since"
            value={new Date(customer.createdAt).toLocaleDateString()}
          />
        </dl>
      </Section>

      <Section title="Location and time">
        <div className="flex flex-col gap-3 text-sm">
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            {location || <span className="text-muted-foreground">No address</span>}
          </p>
          {customer.timezone ? (
            <p className="flex flex-wrap items-center gap-x-3">
              <span className="font-medium">{customer.timezone}</span>
              <LocalTime timezone={customer.timezone} />
            </p>
          ) : (
            <p className="text-muted-foreground">No timezone set</p>
          )}
        </div>
      </Section>

      <Section title="Website and social links">
        <div className="flex flex-col gap-2 text-sm">
          {customer.website ? (
            <div className="flex items-center gap-1">
              <Globe className="size-4 text-muted-foreground" />
              {websiteHref ? (
                <a
                  href={websiteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {customer.website}
                </a>
              ) : (
                <span>{customer.website}</span>
              )}
              <CopyButton value={customer.website} label="website" />
            </div>
          ) : (
            <p className="text-muted-foreground">No website</p>
          )}

          {customer.socialLinks.map((link) => {
            const href = safeHref(link.url);

            return (
              <div key={`${link.platform}-${link.url}`} className="flex items-center gap-1">
                <ExternalLink className="size-4 text-muted-foreground" />
                <span className="font-medium">{link.platform}:</span>
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate text-primary hover:underline"
                  >
                    {link.url}
                  </a>
                ) : (
                  <span className="truncate">{link.url}</span>
                )}
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Contacts">
        {customer.contacts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No contacts yet.</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {customer.contacts.map((contact, index) => (
              <li key={`${contact.name}-${index}`} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {contact.name}
                  {contact.role && (
                    <span className="font-normal text-muted-foreground">
                      {contact.role}
                    </span>
                  )}
                  {contact.isPrimary && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                      Primary
                    </span>
                  )}
                </p>

                {contact.email && (
                  <div className="flex items-center gap-1 text-sm">
                    <Mail className="size-4 text-muted-foreground" />
                    <a
                      href={`mailto:${contact.email}`}
                      className="text-primary hover:underline"
                    >
                      {contact.email}
                    </a>
                    <CopyButton value={contact.email} label="email" />
                  </div>
                )}

                {contact.phone && (
                  <div className="flex items-center gap-1 text-sm">
                    <Phone className="size-4 text-muted-foreground" />
                    <a
                      href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                      className="text-primary hover:underline"
                    >
                      {contact.phone}
                    </a>
                    <CopyButton value={contact.phone} label="phone" />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Projects">
        <CustomerProjects customerId={customer.id} organizationId={organizationId} />
      </Section>

      <CustomerFormDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        customer={customer}
        onSaved={async () => {
          await queryClient.invalidateQueries({
            queryKey: ["customers", organizationId],
          });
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
          await queryClient.invalidateQueries({
            queryKey: ["customers", organizationId],
          });
          router.replace("/dashboard/customers");
        }}
      />
    </div>
  );
}

type CustomerProject = { id: string; name: string; code: string; status: string };

/** The customer's projects (only the ones this person is allowed to see). */
function CustomerProjects({
  customerId,
  organizationId,
}: {
  customerId: string;
  organizationId: string;
}) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["projects", organizationId, "by-customer", customerId],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: CustomerProject[] }>("/projects", {
        params: {
          perPage: 50,
          sortBy: "name",
          sortOrder: "asc",
          filters: JSON.stringify([
            { field: "customerId", operator: "is", value: customerId },
          ]),
        },
      });
      return data.data;
    },
  });

  if (isPending) return <LoadingSpinner className="size-4" />;

  if (isError) {
    return (
      <p className="text-sm text-destructive">We couldn&apos;t load the projects.</p>
    );
  }

  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground">No projects yet.</p>;
  }

  return (
    <ul className="flex flex-col divide-y">
      {data.map((project) => (
        <li key={project.id}>
          <Link
            href={`/dashboard/projects/${project.id}`}
            className="flex items-center gap-3 py-3 text-sm hover:opacity-80"
          >
            <span className="rounded-lg bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
              {project.code}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">{project.name}</span>
            <span className="text-xs capitalize text-muted-foreground">{project.status}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
