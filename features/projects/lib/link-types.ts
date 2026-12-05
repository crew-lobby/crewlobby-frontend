import {
  FileText,
  FlaskConical,
  GitBranch,
  Globe,
  HardDrive,
  Link2,
  Palette,
  type LucideIcon,
} from "lucide-react";

import type { ProjectLinkType } from "@/features/projects/types/project";

/** Every link type: its label and its icon. Order here is the order shown on the page. */
export const projectLinkTypes: {
  value: ProjectLinkType;
  label: string;
  icon: LucideIcon;
}[] = [
  { value: "production", label: "Production", icon: Globe },
  { value: "staging", label: "Staging", icon: FlaskConical },
  { value: "repository", label: "Repository", icon: GitBranch },
  { value: "drive", label: "Drive", icon: HardDrive },
  { value: "docs", label: "Docs", icon: FileText },
  { value: "design", label: "Design", icon: Palette },
  { value: "other", label: "Other", icon: Link2 },
];

export const projectLinkTypeValues = projectLinkTypes.map((type) => type.value) as [
  ProjectLinkType,
  ...ProjectLinkType[],
];

export function getLinkType(value: ProjectLinkType) {
  return projectLinkTypes.find((type) => type.value === value) ?? projectLinkTypes[6];
}

/** Only http(s) links are ever rendered as clickable. */
export function isSafeUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** `github.com/org/repo` style text for showing a URL compactly. */
export function displayUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  } catch {
    return url;
  }
}
