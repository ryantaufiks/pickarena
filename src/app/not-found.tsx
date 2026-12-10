import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CourtPattern } from "@/components/brand/court-pattern";

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-4 overflow-hidden bg-ink px-8 text-center text-white">
      <CourtPattern className="-z-10 opacity-60" />
      <p className="eyebrow text-brand">Fault</p>
      <h1 className="display text-[8rem] leading-none sm:text-[12rem]">Out!</h1>
      <p className="max-w-sm text-white/70">That ball landed outside the lines — we couldn&apos;t find this page.</p>
      <Link href="/" className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-ink">
        <ArrowLeft className="size-4" /> Back to courts
      </Link>
    </main>
  );
}
