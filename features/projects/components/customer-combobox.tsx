"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/api/client";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type CustomerComboboxProps = {
  value: string;
  /** Name to show for the current value (it may not be in the search results). */
  valueLabel?: string;
  onChange: (id: string, name: string) => void;
  id?: string;
  invalid?: boolean;
};

/** Customer dropdown with server-side search. */
export function CustomerCombobox({
  value,
  valueLabel,
  onChange,
  id,
  invalid,
}: CustomerComboboxProps) {
  const { data: session } = authClient.useSession();
  const organizationId = session?.session.activeOrganizationId ?? undefined;

  const [open, setOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [pickedLabel, setPickedLabel] = useState<string | undefined>(valueLabel);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data: customers, isPending, isError } = useQuery({
    queryKey: ["customers", organizationId, "combobox", search],
    enabled: open && Boolean(organizationId),
    queryFn: async () => {
      const { data } = await apiClient.get<{
        data: { id: string; name: string; status: string }[];
      }>("/customers", {
        params: {
          perPage: 20,
          sortBy: "name",
          filters: search
            ? JSON.stringify([{ field: "name", operator: "contains", value: search }])
            : undefined,
        },
      });
      return data.data;
    },
  });

  const label = value ? (pickedLabel ?? valueLabel ?? "Selected customer") : "";

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setSearchInput("");
          setSearch("");
        }
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className="w-full justify-between font-normal"
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {label || "Select a customer"}
          </span>
          <ChevronDown className="opacity-50" />
        </Button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={4}
          className="z-[60] w-(--radix-popover-trigger-width) min-w-64 rounded-md border bg-popover p-2 text-popover-foreground shadow-md"
        >
          <Input
            autoFocus
            placeholder="Search customers"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="mb-2 h-8"
          />

          <ul role="listbox" className="max-h-56 overflow-y-auto">
            {isPending && (
              <li className="px-2 py-3 text-sm text-muted-foreground">Loading…</li>
            )}

            {isError && (
              <li className="px-2 py-3 text-sm text-destructive">
                We couldn&apos;t load the customers.
              </li>
            )}

            {customers?.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={customer.id === value}
                  onClick={() => {
                    setPickedLabel(customer.name);
                    onChange(customer.id, customer.name);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                >
                  <span className="truncate">{customer.name}</span>
                  {customer.id === value && <Check className="size-4 shrink-0" />}
                </button>
              </li>
            ))}

            {customers?.length === 0 && (
              <li className="px-2 py-3 text-sm text-muted-foreground">
                No customer found. Create it on the Customers page first.
              </li>
            )}
          </ul>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
