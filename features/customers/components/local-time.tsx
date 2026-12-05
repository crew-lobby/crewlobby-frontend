"use client";

import { useEffect, useState } from "react";

type LocalTimeProps = {
  timezone: string;
};

function formatNow(timezone: string): string | null {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timezone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date());
  } catch {
    return null;
  }
}

/** The customer's current local time, refreshed every 30 seconds. */
export function LocalTime({ timezone }: LocalTimeProps) {
  // null on the server and first paint avoids a hydration mismatch.
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setText(formatNow(timezone));
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, [timezone]);

  if (!text) return null;

  return <span className="text-muted-foreground">Local time: {text}</span>;
}
