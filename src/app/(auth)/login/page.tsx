import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm/LoginForm";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sign in",
};

interface LoginPageProps {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}

/** Redirects authenticated users to `/dashboard`, otherwise renders the login form with `callbackUrl`. */
async function LoginContent({ searchParams }: LoginPageProps) {
  let session = null;
  try {
    session = await getServerSession();
  } catch {
    session = null;
  }

  if (session) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const callbackUrl =
    typeof params.callbackUrl === "string" ? params.callbackUrl : undefined;

  return <LoginForm callbackUrl={callbackUrl} />;
}

/** Sign-in route (`/login`) wrapped in Suspense for dynamic session and query param reads. */
export default function LoginPage(props: LoginPageProps) {
  return (
    <Suspense fallback={null}>
      <LoginContent {...props} />
    </Suspense>
  );
}
