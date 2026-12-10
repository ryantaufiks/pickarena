import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/session";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { safeNext } from "@/features/auth/schemas";

export const metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return <AuthScreen mode="login" next={next} />;
}
