import { PlatformHeader } from "@/features/admin/components/platform-header";
import { requireUser } from "@/features/auth/session";

/** Shell for platform-level pages (organization list, user management). */
export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/admin");
  return (
    <>
      <PlatformHeader user={{ name: user.name, email: user.email, isSuperAdmin: user.isSuperAdmin }} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">{children}</main>
    </>
  );
}
