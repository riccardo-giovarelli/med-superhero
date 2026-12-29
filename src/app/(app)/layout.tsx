import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell/AppShell";
import { requireServerSession } from "@/lib/session";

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
