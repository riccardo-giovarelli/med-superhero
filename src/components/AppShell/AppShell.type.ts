import type { ReactNode } from "react";

export type NavItemKey = "dashboard" | "medications" | "therapies" | "settings";

export interface NavItem {
  key: NavItemKey;
  href: string;
}

export interface AppShellUser {
  name: string;
  email: string;
}

export interface AppShellProps {
  user: AppShellUser;
  children: ReactNode;
}
