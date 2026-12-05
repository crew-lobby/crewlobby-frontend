"use client";

import { useState } from "react";

import { LoadingSpinner } from "@/components/loading-spinner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  deleteCustomer,
  getCustomerErrorMessage,
} from "@/features/customers/hooks/use-customers";
import type { Customer } from "@/features/customers/types/customer";

type DeleteCustomerDialogProps = {
  customer: Customer | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
};

export function DeleteCustomerDialog({
  customer,
  onOpenChange,
  onDeleted,
}: DeleteCustomerDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!customer) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteCustomer(customer.id);
      onDeleted();
    } catch (caught) {
      setError(
        getCustomerErrorMessage(
          caught,
          "We couldn't delete this customer. Please try again.",
        ),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog
      open={Boolean(customer)}
      onOpenChange={(open) => {
        if (isDeleting) return;
        if (!open) setError(null);
        onOpenChange(open);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete customer</DialogTitle>
          <DialogDescription>
            Delete <strong>{customer?.name}</strong>? This cannot be undone. A
            customer with linked projects can&apos;t be deleted; mark it as
            inactive instead.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? (
              <>
                <LoadingSpinner className="size-4 text-white" />
                Deleting
              </>
            ) : (
              "Delete customer"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
