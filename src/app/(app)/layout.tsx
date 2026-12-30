import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell/AppShell";
import { requireServerSession } from "@/lib/session";

/** Verifies the server session and passes user profile fields into the authenticated AppShell. */
async function AuthenticatedLayoutContent({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireServerSession();

  return (
    <AppShell
      user={{
        firstName: session.user.firstName,
        lastName: session.user.lastName,
        name: session.user.name,
        email: session.user.email,
      }}
    >
      {children}
    </AppShell>
  );
}

/** Route-group layout protecting all authenticated application screens. */
export default function AuthenticatedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AuthenticatedLayoutContent>{children}</AuthenticatedLayoutContent>
    </Suspense>
  );
}
