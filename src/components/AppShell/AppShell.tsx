"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  CalendarClock,
  LayoutDashboard,
  Pill,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher/LanguageSwitcher";
import { LogoutButton } from "@/components/LogoutButton/LogoutButton";
import { cn } from "@/lib/utils";
import {
  NAV_ITEMS,
  getUserInitials,
  isNavItemActive,
} from "./AppShell.lib";
import type { AppShellProps, NavItemKey } from "./AppShell.type";
import "./AppShell.style.css";

const NAV_ICONS: Record<NavItemKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  medications: Pill,
  therapies: CalendarClock,
  settings: Settings,
};

/** Authenticated layout shell with desktop top navigation, mobile bottom bar, user badge, and logout control. */
export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const tCommon = useTranslations("Common");
  const initials = getUserInitials(user);
  const displayName =
    `${user.firstName} ${user.lastName}`.trim() || user.name;

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card/85 pt-safe backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="flex shrink-0 items-center gap-2.5"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Pill className="size-5" aria-hidden="true" />
              </span>
              <span className="font-heading text-base font-semibold tracking-tight text-foreground">
                {tCommon("appName")}
              </span>
            </Link>

            <nav
              aria-label={tCommon("appName")}
              className="hidden items-center gap-1 md:flex"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = NAV_ICONS[item.key];
                const isActive = isNavItemActive(pathname, item.href);

                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-secondary text-secondary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    <span>{tCommon(`navigation.${item.key}`)}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher className="hidden sm:inline-flex" />
            <span
              className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
              title={user.email}
              aria-label={displayName}
            >
              {initials}
            </span>
            <LogoutButton compact className="md:hidden" />
            <LogoutButton className="hidden md:inline-flex" />
          </div>
        </div>
      </header>

      <main className="app-shell__content mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      <nav
        aria-label={tCommon("appName")}
        className="app-shell__bottom-nav fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 pt-2 backdrop-blur-sm md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.key];
            const isActive = isNavItemActive(pathname, item.href);

            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium transition-colors",
                  isActive
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span className="truncate">
                  {tCommon(`navigation.${item.key}`)}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
