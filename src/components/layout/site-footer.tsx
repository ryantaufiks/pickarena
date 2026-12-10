import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ink text-white/60">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Logo tone="light" />
          <p className="max-w-xs text-sm">Singapore&apos;s home for pickleball. Find a court, lock it in, play — in under a minute.</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="eyebrow mb-2 text-white">Play</p>
          <Link href="/" className="hover:text-white">Find a court</Link>
          <Link href="/bookings" className="hover:text-white">My bookings</Link>
          <Link href="/register" className="hover:text-white">Create account</Link>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="eyebrow mb-2 text-white">For venues</p>
          <Link href="/for-venues" className="hover:text-white">Why PickArena</Link>
          <Link href="/for-venues#security" className="hover:text-white">Security &amp; PDPA</Link>
          <Link href="/for-venues#demo" className="hover:text-white">Request a demo</Link>
          <Link href="/admin" className="hover:text-white">Owner dashboard</Link>
          <span>Payments by HitPay</span>
          <span>Photos: Unsplash</span>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-6 text-xs">
          © {new Date().getFullYear()} PickArena · Powered by{" "}
          <a href="https://terapin.id" target="_blank" rel="noopener noreferrer" className="font-semibold text-white/80 hover:text-brand">
            terapin.id
          </a>
        </p>
      </div>
    </footer>
  );
}
