import type { AppShellUser, NavItem } from "./AppShell.type";

export const NAV_ITEMS: readonly NavItem[] = [
  { key: "dashboard", href: "/dashboard" },
  { key: "medications", href: "/medications" },
  { key: "therapies", href: "/therapies" },
  { key: "settings", href: "/settings" },
] as const;

/** Returns `true` when `pathname` matches `href` or sits under its nested route segment. */
export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Derives up to two uppercase avatar initials from `firstName`/`lastName`, falling back to `name`. */
export function getUserInitials(
  user: Pick<AppShellUser, "firstName" | "lastName" | "name">
): string {
  const first = user.firstName.trim();
  const last = user.lastName.trim();

  if (first && last) {
    return `${first[0]}${last[0]}`.toUpperCase();
  }

  const parts = user.name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}
