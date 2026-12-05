"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { CustomerFormDialog } from "@/features/customers/components/customer-form-dialog";
import { CustomersTable } from "@/features/customers/components/customers-table";
import { Can } from "@/features/permissions/components/can";
import { authClient } from "@/lib/auth-client";

export function CustomersList() {
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const [isCreating, setIsCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!organizationId) {
    return (
      <p className="text-sm text-muted-foreground">
        Choose a workspace before managing customers.
      </p>
    );
  }

  return (
    <div className="w-full min-w-0">
      <div className="flex min-w-0 flex-col gap-6">
        <PageTitle
          title="Customers"
          description="The clients your projects are built for."
          action={
            <Can action="create" resource="customer">
              <Button onClick={() => setIsCreating(true)} className="rounded-xl">
                <Plus /> New customer
              </Button>
            </Can>
          }
        />

        {notice && (
          <p
            role="status"
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400"
          >
            {notice}
          </p>
        )}

        <CustomersTable />
      </div>

      <CustomerFormDialog
        open={isCreating}
        onOpenChange={setIsCreating}
        onSaved={async (customer) => {
          await queryClient.invalidateQueries({
            queryKey: ["customers", organizationId],
          });
          setIsCreating(false);
          setNotice(`${customer.name} was created.`);
          window.setTimeout(() => setNotice(null), 4000);
        }}
      />
    </div>
  );
}
