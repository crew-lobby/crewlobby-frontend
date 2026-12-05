"use client";

import * as React from "react";

import { Calendar } from "@/components/ui/calendar";
import type { FilterEditorProps } from "@/components/reui/filters/filters-types";
import { formatFilterDate, parseFilterDate } from "@/lib/data-table-utils";

/**
 * ReUI ships no date editor on purpose, so this is ours: one calendar for
 * "is / is before / is after", a range calendar for "is between".
 * Values are plain `yyyy-MM-dd` strings, which is what the URL and the API use.
 */
export function DateFilterEditor({
  operator,
  value,
  onValueChange,
  commit,
}: FilterEditorProps<string | string[]>) {
  const isRange = operator.arity === "range";
  const values = Array.isArray(value) ? value : value ? [value] : [];
  const from = parseFilterDate(values[0]);
  const to = parseFilterDate(values[1]);

  if (isRange) {
    return (
      <Calendar
        mode="range"
        selected={from ? { from, to } : undefined}
        defaultMonth={from}
        onSelect={(range) => {
          if (!range?.from) {
            onValueChange(undefined);
            return;
          }

          const next = [
            formatFilterDate(range.from),
            range.to ? formatFilterDate(range.to) : "",
          ];

          if (range.to) {
            commit(next);
          } else {
            onValueChange(next);
          }
        }}
      />
    );
  }

  return (
    <Calendar
      mode="single"
      selected={from}
      defaultMonth={from}
      onSelect={(date) => {
        if (date) commit(formatFilterDate(date));
      }}
    />
  );
}
