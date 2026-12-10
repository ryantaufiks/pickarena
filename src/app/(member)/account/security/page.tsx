import { ShieldAlert } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { ChangePasswordForm, ProfileForm } from "@/features/auth/components/account-forms";
import { safeNext } from "@/features/auth/schemas";
import { requireUser } from "@/features/auth/session";

export const metadata = { title: "Profile & security" };

export default async function AccountSecurityPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await requireUser("/account/security");
  const { next } = await searchParams;
  const card = "flex flex-col gap-5 rounded-3xl bg-card p-6 ring-1 ring-border";

  return (
    <>
      <PageBanner eyebrow="Account" title="Profile & security" backHref="/account" />
      <div className="container-page pt-8">
        <div className="mx-auto flex max-w-2xl flex-col gap-4">
          {user.mustChangePassword && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <ShieldAlert className="mt-0.5 size-5 shrink-0" />
              <p>
                <strong>Choose a new password to continue.</strong> Your password was reset by an administrator. Use the temporary
                password you were given as your current password.
              </p>
            </div>
          )}
          <section className={card}>
            <div>
              <h2 className="font-semibold">Password</h2>
              <p className="text-sm text-muted-foreground">Changing it signs you out on every other device.</p>
            </div>
            <ChangePasswordForm next={next ? safeNext(next) : undefined} />
          </section>
          {!user.mustChangePassword && (
            <section className={card}>
              <div>
                <h2 className="font-semibold">Profile</h2>
                <p className="text-sm text-muted-foreground">Signed in as {user.email}. Ask an admin to change your email.</p>
              </div>
              <ProfileForm user={user} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
