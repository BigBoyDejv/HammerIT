import type { Metadata } from "next";
import AuthFlow, { type UserRole } from "../components/AuthFlow";

export const metadata: Metadata = {
  title: "Prihlásenie",
  description: "Prihláste sa do svojho účtu Majstruj.",
};

type PageProps = {
  searchParams: Promise<{
    role?: string;
    craft?: string;
    next?: string;
    error?: string;
  }>;
};

export default async function PrihlaseniePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const initialRole: UserRole =
    params.role === "craftsman" ? "craftsman" : "homeowner";

  return (
    <AuthFlow
      initialMode="login"
      initialRole={initialRole}
      initialCraft={params.craft}
      initialNext={params.next}
      initialError={params.error}
    />
  );
}
