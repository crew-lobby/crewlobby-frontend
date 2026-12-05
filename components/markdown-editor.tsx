"use client";

import * as React from "react";
import { Bold, Italic, Link2, List, ListOrdered } from "lucide-react";

import { MarkdownView } from "@/components/markdown-view";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
  rows?: number;
};

/** A small rich-text editor: Markdown with a toolbar and a live preview. */
export function MarkdownEditor({
  value,
  onChange,
  placeholder,
  id,
  rows = 6,
}: MarkdownEditorProps) {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = React.useState(false);

  /** Wraps the selection (or inserts the placeholder) with `before` / `after`. */
  function wrap(before: string, after = before, fallback = "text") {
    const area = ref.current;
    if (!area) return;

    const { selectionStart, selectionEnd } = area;
    const selected = value.slice(selectionStart, selectionEnd) || fallback;
    const next =
      value.slice(0, selectionStart) + before + selected + after + value.slice(selectionEnd);

    onChange(next);

    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(
        selectionStart + before.length,
        selectionStart + before.length + selected.length,
      );
    });
  }

  /** Puts `prefix` at the start of every selected line. */
  function prefixLines(prefix: (index: number) => string) {
    const area = ref.current;
    if (!area) return;

    const { selectionStart, selectionEnd } = area;
    const start = value.lastIndexOf("\n", selectionStart - 1) + 1;
    const end = selectionEnd;
    const lines = value.slice(start, end || start).split("\n");
    const next =
      value.slice(0, start) +
      lines.map((line, index) => prefix(index) + line).join("\n") +
      value.slice(end || start);

    onChange(next);
    requestAnimationFrame(() => area.focus());
  }

  type ToolId = "bold" | "italic" | "bullets" | "numbers" | "link";

  function runTool(id: ToolId) {
    if (id === "bold") wrap("**");
    else if (id === "italic") wrap("_");
    else if (id === "bullets") prefixLines(() => "- ");
    else if (id === "numbers") prefixLines((index) => `${index + 1}. `);
    else wrap("[", "](https://)", "link text");
  }

  const tools: { id: ToolId; label: string; icon: typeof Bold }[] = [
    { id: "bold", label: "Bold", icon: Bold },
    { id: "italic", label: "Italic", icon: Italic },
    { id: "bullets", label: "Bulleted list", icon: List },
    { id: "numbers", label: "Numbered list", icon: ListOrdered },
    { id: "link", label: "Link", icon: Link2 },
  ];

  return (
    <div className="rounded-md border">
      <div className="flex items-center justify-between gap-2 border-b px-2 py-1">
        <div className="flex gap-0.5">
          {tools.map(({ id: toolId, label, icon: Icon }) => (
            <Button
              key={label}
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              title={label}
              disabled={preview}
              onClick={() => runTool(toolId)}
            >
              <Icon />
            </Button>
          ))}
        </div>

        <div className="flex gap-1 text-xs" role="tablist" aria-label="Editor mode">
          {(["Write", "Preview"] as const).map((mode) => {
            const active = (mode === "Preview") === preview;

            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPreview(mode === "Preview")}
                className={cn(
                  "rounded px-2 py-1",
                  active ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </div>

      {preview ? (
        <div className="min-h-28 p-3">
          {value.trim() ? (
            <MarkdownView value={value} />
          ) : (
            <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
          )}
        </div>
      ) : (
        <Textarea
          ref={ref}
          id={id}
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="rounded-none border-0 shadow-none focus-visible:ring-0"
        />
      )}
    </div>
  );
}
