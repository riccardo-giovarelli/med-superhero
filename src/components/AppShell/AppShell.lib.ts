import type { NavItem } from "./AppShell.type";

export const NAV_ITEMS: readonly NavItem[] = [
  { key: "dashboard", href: "/dashboard" },
  { key: "medications", href: "/medications" },
  { key: "therapies", href: "/therapies" },
  { key: "settings", href: "/settings" },
] as const;

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getUserInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}
