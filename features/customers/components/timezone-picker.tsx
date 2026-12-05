"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getTimezoneList } from "@/features/customers/lib/options";
import { cn } from "@/lib/utils";

type TimezonePickerProps = {
  value: string;
  onChange: (value: string) => void;
  id?: string;
};

export function TimezonePicker({ value, onChange, id }: TimezonePickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const timezones = useMemo(() => getTimezoneList(), []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase().replace(/\s+/g, "_");
    if (!term) return timezones;
    return timezones.filter((zone) => zone.toLowerCase().includes(term));
  }, [search, timezones]);

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value || "Select a timezone"}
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
            placeholder="Search timezone (e.g. new york)"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="mb-2 h-8"
          />

          <ul role="listbox" className="max-h-56 overflow-y-auto">
            {value && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="w-full rounded-sm px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-accent"
                >
                  Clear timezone
                </button>
              </li>
            )}

            {filtered.map((zone) => (
              <li key={zone}>
                <button
                  type="button"
                  role="option"
                  aria-selected={zone === value}
                  onClick={() => {
                    onChange(zone);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                >
                  {zone}
                  {zone === value && <Check className="size-4" />}
                </button>
              </li>
            ))}

            {filtered.length === 0 && (
              <li className="px-2 py-3 text-sm text-muted-foreground">
                No timezone found.
              </li>
            )}
          </ul>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
