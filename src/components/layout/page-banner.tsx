import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Dark title band used at the top of secondary member pages. */
export function PageBanner({
  eyebrow,
  title,
  backHref,
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  backHref?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <div className="bg-grain absolute inset-0 opacity-60" />
      <div className="container-page relative flex flex-col gap-6 py-8 md:py-12">
        <div className="flex items-center gap-4">
          {backHref && (
            <Link href={backHref} aria-label="Back" className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20">
              <ArrowLeft className="size-4" />
            </Link>
          )}
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow text-brand">{eyebrow}</p>}
            <h1 className="display mt-1 text-5xl md:text-6xl">{title}</h1>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
