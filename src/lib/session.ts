import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Reads and validates the current user session from request headers via Better Auth. */
export async function getServerSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

/** Ensures an authenticated session exists, redirecting unauthenticated callers to `/login`. */
export async function requireServerSession() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export type AuthSession = NonNullable<
  Awaited<ReturnType<typeof getServerSession>>
>;
