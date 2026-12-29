import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/RegisterForm/RegisterForm";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Create account",
};

async function RegisterContent() {
  let session = null;
  try {
    session = await getServerSession();
  } catch {
    session = null;
  }

  if (session) {
    redirect("/dashboard");
  }

  return <RegisterForm />;
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterContent />
    </Suspense>
  );
}
