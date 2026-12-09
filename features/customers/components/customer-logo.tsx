"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/** "PR" for "Prefeitura do Recife": shown when there is no logo. */
function monogram(name: string): string {
  const words = name.split(/\s+/).filter((word) => word.length > 2);
  const [first = name, second] = words;
  return (second ? first[0] + second[0] : first.slice(0, 2)).toUpperCase();
}

export function CustomerLogo({
  name,
  logoUrl,
  className,
}: {
  name: string;
  logoUrl: string | null;
  className?: string;
}) {
  // Remember which URL failed, so a new URL is tried again.
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = Boolean(logoUrl) && failed !== logoUrl;

  return (
    <span
      className={cn(
        "flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 font-[family-name:var(--font-display)] text-2xl font-semibold text-primary",
        className,
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- user supplied URL
        <img
          src={logoUrl!}
          alt={`${name} logo`}
          referrerPolicy="no-referrer"
          className="size-full object-cover"
          onError={() => setFailed(logoUrl)}
        />
      ) : (
        <span aria-hidden="true">{monogram(name)}</span>
      )}
    </span>
  );
}
