import Link from "next/link";
import { FileWarning } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";

/**
 * Privacy Policy — DRAFT.
 * Fill in LEGAL, have it reviewed (ideally by a Singapore lawyer), then set PUBLISHED = true.
 * While unpublished the page shows a draft notice, is excluded from search engines and isn't linked.
 */
const PUBLISHED = false;

const LEGAL = {
  /** Registered name of the company that operates PickArena. */
  entity: null as string | null,
  /** Singapore UEN, if registered in Singapore. */
  uen: null as string | null,
  /** Registered or mailing address. */
  address: null as string | null,
  /** Data Protection Officer contact email (required under the PDPA). */
  dpoEmail: null as string | null,
  /** Date this version takes effect, e.g. "1 January 2027". */
  effectiveDate: null as string | null,
};

const missing = Object.entries(LEGAL)
  .filter(([, v]) => !v)
  .map(([k]) => k);

function v(value: string | null, placeholder: string) {
  return value ?? <mark className="rounded bg-amber-200 px-1 text-amber-950">[{placeholder}]</mark>;
}

export const metadata = {
  title: "Privacy Policy",
  robots: PUBLISHED ? undefined : { index: false, follow: false },
};

const SECTIONS = [
  { id: "who", title: "Who we are" },
  { id: "collect", title: "Personal data we collect" },
  { id: "use", title: "How we use it" },
  { id: "share", title: "Who we share it with" },
  { id: "transfer", title: "Transfers outside Singapore" },
  { id: "retention", title: "How long we keep it" },
  { id: "security", title: "How we protect it" },
  { id: "cookies", title: "Cookies and device storage" },
  { id: "rights", title: "Your choices and rights" },
  { id: "minors", title: "Children" },
  { id: "breach", title: "Data breaches" },
  { id: "changes", title: "Changes to this policy" },
  { id: "contact", title: "Contact us" },
];

export default function PrivacyPage() {
  const entity = v(LEGAL.entity, "Company legal name");
  const dpo = LEGAL.dpoEmail ? (
    <a href={`mailto:${LEGAL.dpoEmail}`} className="font-medium text-court underline underline-offset-4">{LEGAL.dpoEmail}</a>
  ) : (
    v(null, "DPO email")
  );

  return (
    <>
      <PageBanner eyebrow="Legal" title="Privacy Policy" />
      <div className="container-page pt-8">
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[14rem_1fr]">
          <nav aria-label="On this page" className="hidden lg:block">
            <ol className="sticky top-24 flex flex-col gap-2 text-sm text-muted-foreground">
              {SECTIONS.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="hover:text-ink">{i + 1}. {s.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="flex max-w-2xl flex-col gap-10 text-[15px] leading-relaxed text-foreground/85 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_p+p]:mt-3 [&_strong]:text-ink [&_ul]:mt-3 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
            {!PUBLISHED && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <FileWarning className="mt-0.5 size-5 shrink-0" />
                <div>
                  <p className="font-semibold">Draft — not yet in effect</p>
                  <p className="mt-1">
                    This policy is being finalised and has not been legally reviewed.
                    {missing.length > 0 && <> Still to fill in: {missing.join(", ")}.</>}
                  </p>
                </div>
              </div>
            )}

            <div>
              <p className="text-sm text-muted-foreground">Effective {v(LEGAL.effectiveDate, "effective date")}</p>
              <p className="mt-4 text-lg">
                This policy explains how PickArena collects, uses, shares and protects personal data when you book courts, run a venue, or contact
                us — and the choices you have. We follow Singapore&apos;s Personal Data Protection Act 2012 (&quot;PDPA&quot;).
              </p>
            </div>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="who">1. Who we are</h2>
              <p>
                PickArena (&quot;we&quot;, &quot;us&quot;) is an online platform for booking pickleball courts, operated by {entity}
                {" "}(UEN {v(LEGAL.uen, "UEN")}), {v(LEGAL.address, "address")}.
              </p>
              <p>
                Venues listed on PickArena (&quot;venues&quot;) are independent businesses. When you book with a venue, that venue also receives your
                booking details and is responsible for its own use of them under the PDPA.
              </p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="collect">2. Personal data we collect</h2>
              <p><strong>Information you give us</strong></p>
              <ul>
                <li><strong>Account details:</strong> your name, email address, optional mobile number, and a password (which we store only as a one-way hash).</li>
                <li><strong>Bookings:</strong> the venue, courts, dates and times you book, amounts, booking references and status, cancellations and refunds.</li>
                <li><strong>Demo requests:</strong> if you ask about PickArena for your venue — your name, work email, optional phone, company, number of courts, your message, and when you agreed to be contacted.</li>
                <li><strong>Venue team accounts:</strong> for owners, managers and staff, the organisation and role they belong to.</li>
                <li><strong>Venue content:</strong> photos and details venues upload. We remove hidden metadata, including GPS location, from uploaded photos.</li>
              </ul>
              <p className="mt-4"><strong>Information others give us</strong></p>
              <ul>
                <li><strong>Venue staff</strong> may record a name and phone number for walk-in or phone bookings.</li>
                <li><strong>Our payment provider</strong> tells us whether a payment succeeded, with its reference and status. We never receive your card number.</li>
              </ul>
              <p className="mt-4"><strong>Information collected automatically</strong></p>
              <ul>
                <li><strong>Security records:</strong> the IP address and time of each sign-in, and a record of account, role and access changes made by administrators.</li>
                <li><strong>Notifications:</strong> if you turn on notifications, a technical address for your device&apos;s push service and your browser type.</li>
              </ul>
              <p className="mt-4">We do not use advertising or analytics trackers, and we do not sell personal data.</p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="use">3. How we use it</h2>
              <ul>
                <li>To create and secure your account, and let you sign in.</li>
                <li>To take and manage bookings, process payments and refunds, and show your booking history.</li>
                <li>To send booking confirmations, reminders and changes — by email from our payment provider and, if you turn them on, by push notification.</li>
                <li>To let venues run their operations: schedules, walk-ins, cancellations and revenue reporting.</li>
                <li>To protect the platform: preventing fraud and abuse, limiting sign-in attempts, and investigating security issues.</li>
                <li>To respond to demo requests and support enquiries.</li>
                <li>To keep records required by law, such as tax and accounting records.</li>
              </ul>
              <p className="mt-3">
                We collect and use your data with your consent, which you give when you create an account, make a booking or submit a form, or where
                the PDPA otherwise permits. We will ask again before using it for any new purpose.
              </p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="share">4. Who we share it with</h2>
              <ul>
                <li><strong>The venue you book with</strong> — your name, email, mobile number and booking details, so they can host you.</li>
                <li><strong>HitPay</strong>, our payment provider — your name, email, the amount and booking reference, to process payment and email your receipt. Card details go directly to HitPay.</li>
                <li><strong>Service providers</strong> that run our infrastructure — for example Cloudflare for secure network delivery, and the push services operated by your browser or device maker (such as Google, Apple or Mozilla) to deliver notifications.</li>
                <li><strong>Authorities</strong>, where required by law or to protect the rights and safety of users and the public.</li>
              </ul>
              <p className="mt-3">Service providers may only use the data to provide their service to us.</p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="transfer">5. Transfers outside Singapore</h2>
              <p>
                Some of our service providers process data outside Singapore. When personal data leaves Singapore, we take steps to ensure it
                receives a standard of protection comparable to the PDPA, for example through contractual safeguards.
              </p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="retention">6. How long we keep it</h2>
              <ul>
                <li><strong>Accounts</strong> are kept while they are active. You can ask us to delete yours at any time (see section 9).</li>
                <li><strong>Booking and payment records</strong> are kept for as long as needed for tax and accounting purposes — generally at least five years in Singapore — even if you close your account.</li>
                <li><strong>Demo requests</strong> are deleted once they are no longer needed.</li>
                <li><strong>Security records</strong> are kept for as long as needed to keep the platform secure.</li>
              </ul>
              <p className="mt-3">When we no longer need personal data, we delete it or anonymise it.</p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="security">7. How we protect it</h2>
              <p>We use safeguards appropriate to the data we hold, including:</p>
              <ul>
                <li>HTTPS encryption for every connection.</li>
                <li>Passwords stored only as bcrypt hashes, and limits on repeated sign-in attempts.</li>
                <li>Sessions that are signed out on every device when a password, role or account status changes.</li>
                <li>Role-based access, so each venue sees only its own customers and staff see only what their role needs.</li>
                <li>Records of administrative changes to accounts and access.</li>
              </ul>
              <p className="mt-3">No system is completely secure, but we work to protect your data and review our safeguards regularly.</p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="cookies">8. Cookies and device storage</h2>
              <ul>
                <li><strong>One essential cookie</strong> keeps you signed in. It can&apos;t be read by scripts and is only sent over HTTPS.</li>
                <li><strong>Local storage</strong> remembers small preferences on your device, such as dismissing the notifications prompt.</li>
                <li><strong>Offline cache:</strong> if you install PickArena, your browser stores app files so it loads quickly and can show an offline page. Booking data is not cached.</li>
              </ul>
              <p className="mt-3">Venue and event photos may be loaded from image services, which can see your IP address when delivering them.</p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="rights">9. Your choices and rights</h2>
              <ul>
                <li><strong>Access:</strong> ask what personal data we hold about you and how it has been used in the past year.</li>
                <li><strong>Correction:</strong> update your name and mobile number any time in <Link href="/account/security" className="text-court underline underline-offset-4">Account → Profile &amp; security</Link>, or ask us to correct anything else.</li>
                <li><strong>Withdraw consent:</strong> you can withdraw consent at any time. We will tell you what that means — for example, we can&apos;t take bookings without your contact details.</li>
                <li><strong>Deletion:</strong> ask us to delete your account. We&apos;ll remove what we can and keep only records the law requires.</li>
                <li><strong>Notifications:</strong> turn push notifications on or off per device in <Link href="/account" className="text-court underline underline-offset-4">Account</Link>.</li>
              </ul>
              <p className="mt-3">
                Contact our Data Protection Officer at {dpo}. We may need to verify your identity, and we aim to respond within 30 days. If you&apos;re
                not satisfied, you may contact the Personal Data Protection Commission (PDPC).
              </p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="minors">10. Children</h2>
              <p>
                Junior programs may be listed by venues, but accounts are meant for adults. If you are under 13, a parent or guardian should create the
                account and make bookings on your behalf.
              </p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="breach">11. Data breaches</h2>
              <p>
                If a data breach is likely to cause significant harm to you, or is of a significant scale, we will notify the PDPC and, where
                required, the people affected, as the PDPA requires.
              </p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="changes">12. Changes to this policy</h2>
              <p>
                We may update this policy as PickArena changes. We&apos;ll post the new version here with its effective date, and tell you about
                significant changes before they apply.
              </p>
            </section>

            <section>
              <h2 className="display mb-3 scroll-mt-24 text-3xl text-ink" id="contact">13. Contact us</h2>
              <p>
                Data Protection Officer, {entity}
                <br />
                {v(LEGAL.address, "address")}
                <br />
                Email: {dpo}
              </p>
            </section>
          </article>
        </div>
      </div>
    </>
  );
}
