import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarClock,
  CalendarRange,
  Camera,
  Check,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Eye,
  Fingerprint,
  KeyRound,
  LayoutDashboard,
  Lock,
  MapPin,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Tag,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Photo } from "@/components/brand/photo";
import { SectionHeading } from "@/components/layout/section-heading";
import { Button } from "@/components/ui/button";
import { DemoRequestForm } from "@/features/leads/components/demo-request-form";
import { db } from "@/lib/db";
import { PHOTOS } from "@/lib/photos";

export const metadata = {
  title: "For venues",
  description:
    "Online booking, PayNow and card payments, a live front-desk schedule and multi-venue management for pickleball venues in Singapore. Secure by design, built with the PDPA in mind.",
};

const PROOF = [
  { value: "24/7", label: "Online booking, even while you sleep" },
  { value: "0", label: "Double bookings — blocked by the database itself" },
  { value: "PayNow", label: "Plus cards & GrabPay, paid upfront via HitPay" },
  { value: "No app store", label: "Players install it straight from the browser" },
];

const WINS = [
  {
    icon: Wallet,
    title: "Get paid before they play",
    body: "Players pay when they book. Unpaid slots are held for 15 minutes, then released automatically — no more no-shows on reserved courts. Payouts go straight to your own HitPay account.",
  },
  {
    icon: CalendarClock,
    title: "One schedule, zero clashes",
    body: "Online bookings, walk-ins, phone bookings and maintenance blocks share a single live schedule. Overlaps are rejected at the database level, so two people can never hold the same court.",
  },
  {
    icon: Camera,
    title: "A venue page that sells",
    body: "Photo gallery, court photos, peak and off-peak prices, programs and directions — on one link you can drop into Instagram, WhatsApp or Google Maps.",
  },
];

const PLAYER_FEATURES = [
  { icon: CalendarRange, text: "Live availability across every court, with multi-slot and back-to-back booking" },
  { icon: CreditCard, text: "Pay with PayNow, cards or GrabPay — confirmed instantly" },
  { icon: Bell, text: "Booking confirmations and a reminder an hour before play, as push notifications" },
  { icon: Smartphone, text: "Installs to the home screen like an app; works on any modern phone" },
  { icon: Users, text: "One account for every PickArena venue" },
  { icon: Trophy, text: "Discover clinics, socials and tournaments at your venue" },
];

const TEAM_FEATURES = [
  { icon: LayoutDashboard, text: "Dashboard with today's timeline, bookings and revenue at a glance" },
  { icon: CalendarClock, text: "Front-desk schedule: walk-ins, counter payments and court blocks" },
  { icon: Tag, text: "Pricing rules by day and hour — peak, off-peak, weekend" },
  { icon: MapPin, text: "Run several venues and courts from one organization" },
  { icon: UserCheck, text: "Owner, Manager and Staff roles — everyone sees only what they need" },
  { icon: ClipboardList, text: "Cancellations with refund tracking, and instant new-booking alerts" },
];

const STEPS = [
  { title: "We set up your organization", body: "Tell us about your venue. We create your account and invite your team." },
  { title: "Add courts, prices and photos", body: "Opening hours, slot length, pricing rules and your gallery — a few minutes per venue." },
  { title: "Share your link, take bookings", body: "Players book and pay online. You watch the schedule fill up." },
];

const SECURITY = [
  {
    icon: CreditCard,
    title: "Card data never touches us",
    body: "Payments run on HitPay's hosted checkout. PickArena never sees or stores card numbers, and every payment webhook is verified with an HMAC signature.",
  },
  { icon: Lock, title: "Encrypted in transit", body: "Every connection uses HTTPS, enforced with HSTS. Sessions use secure, HTTP-only cookies that scripts can't read." },
  {
    icon: KeyRound,
    title: "Strong sign-in",
    body: "Passwords are hashed with bcrypt — never stored in plain text. Repeated failed sign-ins are rate-limited to stop guessing attacks.",
  },
  {
    icon: Fingerprint,
    title: "Instant revocation",
    body: "Changing a password or role, or suspending an account, signs that person out on every device immediately.",
  },
  {
    icon: ShieldCheck,
    title: "Least-privilege access",
    body: "Each organization sees only its own venues, bookings and customers. Staff can't touch pricing or settings; only owners manage payouts.",
  },
  {
    icon: ScrollText,
    title: "Audit trail",
    body: "Account, role and access changes are logged with who did it, when, and from where.",
  },
];

const PDPA = [
  {
    icon: Eye,
    title: "Purpose & consent",
    body: "We only ask for what a booking needs: name, email and an optional mobile number. No advertising or analytics trackers — the only cookie keeps you signed in.",
  },
  {
    icon: UserCheck,
    title: "Access & correction",
    body: "Players view and update their own profile at any time. Administrators can correct records on request.",
  },
  {
    icon: ShieldCheck,
    title: "Protection",
    body: "The safeguards above — encryption, hashed passwords, role-based access and audit logs. Uploaded photos are stripped of hidden metadata such as GPS location.",
  },
  {
    icon: Trash2,
    title: "Retention",
    body: "Accounts without booking history can be deleted outright; booking records are kept for your financial records. Enquiries can be deleted once they're no longer needed.",
  },
  {
    icon: ClipboardList,
    title: "Accountability",
    body: "Each team member has their own login and role, and account, role and access changes are logged against a named person — so you can show who had access and who changed it.",
  },
];

const FAQ = [
  {
    q: "Do players need to download an app?",
    a: "No. PickArena runs in the browser and can be installed to the home screen in one tap on Android and iPhone — no app store, no update prompts.",
  },
  {
    q: "Which payment methods are supported?",
    a: "PayNow, credit and debit cards and GrabPay through HitPay. You can connect your own HitPay account so payouts go directly to you.",
  },
  {
    q: "Can I still take walk-ins and phone bookings?",
    a: "Yes. Your team adds them on the live schedule, records counter payments, and blocks courts for maintenance or private events — all on the same calendar as online bookings.",
  },
  {
    q: "How do cancellations and refunds work?",
    a: "Managers can cancel any booking. Unpaid bookings are released immediately; paid ones are flagged for refund so nothing slips through, and the player is notified.",
  },
  {
    q: "We have several venues. Does that work?",
    a: "Yes. One organization can run multiple venues, each with its own courts, hours, pricing, photos and programs, with team access controlled by role.",
  },
  {
    q: "How is my customers' data protected?",
    a: "See the security and PDPA sections above. We're happy to go through data protection in detail during your demo.",
  },
  {
    q: "How much does it cost?",
    a: "Pricing depends on the number of venues and courts. Request a demo and we'll put together a quote for your setup.",
  },
];

/** Decorative, product-accurate mini schedule for the hero. */
function SchedulePreview() {
  const courts = ["Court 1", "Court 2", "Court 3", "Court 4"];
  const blocks: Record<string, { from: number; span: number; tone: "paid" | "walkin" | "block"; label: string }[]> = {
    "Court 1": [{ from: 0, span: 2, tone: "paid", label: "Alex L." }, { from: 3, span: 1, tone: "walkin", label: "Walk-in" }],
    "Court 2": [{ from: 1, span: 2, tone: "paid", label: "Priya N." }],
    "Court 3": [{ from: 0, span: 1, tone: "block", label: "Maintenance" }, { from: 2, span: 2, tone: "paid", label: "Clinic" }],
    "Court 4": [{ from: 1, span: 1, tone: "walkin", label: "Walk-in" }, { from: 3, span: 1, tone: "paid", label: "Marcus T." }],
  };
  const tone = { paid: "bg-brand text-ink", walkin: "bg-white text-ink", block: "bg-white/10 text-white/70 [background-image:repeating-linear-gradient(45deg,transparent,transparent_6px,rgba(255,255,255,.08)_6px,rgba(255,255,255,.08)_12px)]" };
  return (
    <div className="rounded-3xl bg-white/5 p-4 ring-1 ring-white/10 backdrop-blur" aria-hidden>
      <div className="mb-3 flex items-center justify-between text-xs text-white/60">
        <span className="eyebrow text-[9px] text-brand">Today · live schedule</span>
        <span>6 PM – 10 PM</span>
      </div>
      <div className="grid grid-cols-[4.5rem_repeat(4,1fr)] gap-1.5 text-[11px]">
        <span />
        {["6", "7", "8", "9"].map((h) => <span key={h} className="text-white/40">{h} PM</span>)}
        {courts.map((c) => (
          <div key={c} className="contents">
            <span className="self-center text-white/70">{c}</span>
            <div className="relative col-span-4 grid h-9 grid-cols-4 gap-1.5">
              {blocks[c].map((b) => (
                <span
                  key={b.from}
                  style={{ gridColumn: `${b.from + 1} / span ${b.span}` }}
                  className={`flex items-center truncate rounded-lg px-2 font-medium ${tone[b.tone]}`}
                >
                  {b.label}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-white/60">
        <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-brand" />Paid online</span>
        <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-white" />Walk-in</span>
        <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-white/20" />Blocked</span>
      </div>
    </div>
  );
}

export default async function ForVenuesPage() {
  const sample = await db.venue.findFirst({ where: { isPublished: true }, orderBy: { createdAt: "asc" }, select: { slug: true } });

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <Photo src={PHOTOS.indoorNet} width={1920} height={1080} priority className="-z-10 opacity-35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
        <div className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-white/80">
              <BadgeCheck className="size-3.5 text-brand" /> For venue owners & operators
            </p>
            <h1 className="display mt-5 text-[3.4rem] sm:text-[5rem] lg:text-[5.6rem]">
              Fill every court. <span className="text-brand">Skip the spreadsheet.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-white/75 sm:text-lg">
              PickArena is the booking and operations platform for pickleball venues in Singapore — online booking with PayNow and cards, a live
              schedule for your front desk, and everything you need to run one venue or ten.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="h-12 rounded-xl bg-brand px-6 text-ink hover:bg-brand/90">
                <a href="#demo">Request a demo <ArrowRight /></a>
              </Button>
              {sample && (
                <Button asChild variant="outline" className="h-12 rounded-xl border-white/25 bg-transparent px-6 text-white hover:bg-white/10 hover:text-white">
                  <Link href={`/v/${sample.slug}`}>See a live venue</Link>
                </Button>
              )}
            </div>
          </div>
          <SchedulePreview />
        </div>
      </section>

      {/* Proof strip */}
      <section className="border-b bg-card">
        <dl className="container-page grid grid-cols-2 gap-px py-2 lg:grid-cols-4">
          {PROOF.map((p) => (
            <div key={p.label} className="px-2 py-6 sm:px-4">
              <dt className="display text-3xl sm:text-4xl">{p.value}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{p.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="container-page flex flex-col gap-24 pt-20">
        {/* Why */}
        <section className="flex flex-col gap-8">
          <SectionHeading eyebrow="Why venues choose PickArena" title="Less admin. More play." />
          <div className="grid gap-4 md:grid-cols-3">
            {WINS.map(({ icon: Icon, title, body }) => (
              <article key={title} className="flex flex-col gap-4 rounded-3xl bg-card p-6 ring-1 ring-border">
                <span className="grid size-12 place-items-center rounded-2xl bg-brand text-ink"><Icon className="size-6" /></span>
                <h3 className="text-xl font-semibold">{title}</h3>
                <p className="text-muted-foreground">{body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="flex flex-col gap-8">
          <SectionHeading eyebrow="Everything in one place" title="Built for both sides of the net" />
          <div className="grid gap-4 lg:grid-cols-2">
            {[
              { title: "For your players", items: PLAYER_FEATURES, dark: false },
              { title: "For your team", items: TEAM_FEATURES, dark: true },
            ].map((col) => (
              <div key={col.title} className={col.dark ? "rounded-3xl bg-ink p-7 text-white" : "rounded-3xl bg-card p-7 ring-1 ring-border"}>
                <h3 className="display text-3xl">{col.title}</h3>
                <ul className="mt-6 flex flex-col gap-4">
                  {col.items.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-start gap-3">
                      <Icon className={col.dark ? "mt-0.5 size-5 shrink-0 text-brand" : "mt-0.5 size-5 shrink-0 text-court"} />
                      <span className={col.dark ? "text-white/80" : "text-foreground/85"}>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-secondary">
            <Photo src={PHOTOS.socialGroup} width={900} height={675} />
          </div>
          <div className="flex flex-col gap-8">
            <SectionHeading eyebrow="Getting started" title="Live in three steps" />
            <ol className="flex flex-col gap-6">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="display grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-2xl text-brand">{i + 1}</span>
                  <div>
                    <h3 className="font-semibold">{s.title}</h3>
                    <p className="text-muted-foreground">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      {/* Security */}
      <section id="security" className="mt-24 scroll-mt-20 bg-ink py-20 text-white">
        <div className="container-page flex flex-col gap-10">
          <div className="max-w-2xl">
            <p className="eyebrow mb-2 text-brand">Security</p>
            <h2 className="display text-4xl sm:text-5xl">Secure by design, not as an afterthought</h2>
            <p className="mt-4 text-white/70">Your revenue and your customers&apos; details deserve more than a password and a prayer. Here&apos;s what protects them.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SECURITY.map(({ icon: Icon, title, body }) => (
              <article key={title} className="flex flex-col gap-3 rounded-3xl bg-white/5 p-6 ring-1 ring-white/10">
                <Icon className="size-6 text-brand" />
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-white/65">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="container-page flex flex-col gap-24 pt-20">
        {/* PDPA */}
        <section id="pdpa" className="flex scroll-mt-20 flex-col gap-8">
          <div className="max-w-3xl">
            <SectionHeading eyebrow="Data protection" title="Built with Singapore's PDPA in mind" />
            <p className="mt-4 text-lg text-muted-foreground">
              The Personal Data Protection Act 2012 governs how organisations collect, use and protect personal data. PickArena is designed to help
              your venue meet those obligations — here&apos;s how each one maps to the product.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PDPA.map(({ icon: Icon, title, body }) => (
              <article key={title} className="flex flex-col gap-3 rounded-3xl bg-card p-6 ring-1 ring-border">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-court"><Icon className="size-5" /></span>
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{body}</p>
              </article>
            ))}
            <article className="flex flex-col gap-3 rounded-3xl bg-brand p-6 text-ink">
              <Check className="size-6" />
              <h3 className="font-semibold">Good to know</h3>
              <p className="text-sm text-ink/80">
                Under the PDPA your venue stays responsible for how it uses customer data and needs a Data Protection Officer contact. PickArena gives
                you the controls to do that well — and we&apos;ll walk you through them in your demo.
              </p>
            </article>
          </div>
        </section>

        {/* FAQ */}
        <section className="grid gap-8 lg:grid-cols-[1fr_1.6fr]">
          <SectionHeading eyebrow="FAQ" title="Questions venues ask" />
          <div className="divide-y rounded-3xl bg-card ring-1 ring-border">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {q}
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      {/* Demo */}
      <section id="demo" className="mt-24 scroll-mt-20">
        <div className="container-page">
          <div className="grid gap-10 overflow-hidden rounded-[2rem] bg-ink p-6 text-white sm:p-10 lg:grid-cols-[1fr_1.3fr] lg:p-14">
            <div className="flex flex-col gap-5">
              <p className="eyebrow text-brand">Request a demo</p>
              <h2 className="display text-5xl sm:text-6xl">See it with your own courts</h2>
              <p className="text-white/70">
                Tell us a little about your venue. We&apos;ll show you PickArena set up with your courts and prices, and answer anything about payments,
                security or data protection.
              </p>
              <ul className="mt-2 flex flex-col gap-2 text-sm text-white/80">
                {["Personal walkthrough, no obligation", "Set up with your courts, hours and prices", "Straight answers on payments, security and PDPA"].map((t) => (
                  <li key={t} className="flex items-center gap-2"><Check className="size-4 text-brand" />{t}</li>
                ))}
              </ul>
            </div>
            <DemoRequestForm />
          </div>
        </div>
      </section>
    </>
  );
}
