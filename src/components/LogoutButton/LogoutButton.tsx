"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import type { LogoutButtonProps } from "./LogoutButton.type";

/** Button that signs out the current Better Auth session and redirects to `/login`. */
export function LogoutButton({ className, compact = false }: LogoutButtonProps) {
  const t = useTranslations("Common.auth");
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  /** Terminates the active session via Better Auth and refreshes router state. */
  async function handleLogout() {
    if (isPending) return;

    setIsPending(true);
    try {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon-sm" : "sm"}
      onClick={handleLogout}
      disabled={isPending}
      aria-label={isPending ? t("signingOut") : t("signOut")}
      className={className}
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="size-4" aria-hidden="true" />
      )}
      {compact ? null : (
        <span>{isPending ? t("signingOut") : t("signOut")}</span>
      )}
    </Button>
  );
}
