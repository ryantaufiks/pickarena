import "server-only";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatDate, formatTime } from "@/lib/time";
import { sendPush } from "./push";

const REMINDER_LEAD_MIN = 60;

async function loadOrder(orderId: string) {
  return db.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      reference: true,
      userId: true,
      guestName: true,
      totalCents: true,
      user: { select: { name: true } },
      venue: { select: { name: true, timezone: true, orgId: true, org: { select: { slug: true } } } },
      bookings: { select: { startAt: true, endAt: true, court: { select: { name: true } } }, orderBy: { startAt: "asc" } },
    },
  });
}
type OrderInfo = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

/** "Sat 13 Dec, 7:00 PM · Court 2" (+ "& 1 more" when several slots). */
function when(o: OrderInfo) {
  const first = o.bookings[0];
  if (!first) return "";
  const tz = o.venue.timezone;
  const more = o.bookings.length > 1 ? ` & ${o.bookings.length - 1} more` : "";
  return `${formatDate(first.startAt, tz, "EEE d MMM")}, ${formatTime(first.startAt, tz)} · ${first.court.name}${more}`;
}

/** Player: payment went through. Venue team: a new booking landed. */
export async function notifyOrderConfirmed(orderId: string) {
  const o = await loadOrder(orderId);
  if (!o) return;
  const jobs: Promise<unknown>[] = [];
  if (o.userId) {
    jobs.push(
      sendPush([o.userId], {
        title: "Booking confirmed ✅",
        body: `${o.venue.name} — ${when(o)}`,
        url: `/bookings/${o.id}`,
        tag: `order-${o.id}`,
      }),
    );
  }
  const team = await db.orgMember.findMany({ where: { orgId: o.venue.orgId }, select: { userId: true } });
  const recipients = team.map((m) => m.userId).filter((id) => id !== o.userId);
  jobs.push(
    sendPush(recipients, {
      title: `New booking · ${formatMoney(o.totalCents)}`,
      body: `${o.user?.name ?? o.guestName ?? "Guest"} — ${when(o)}`,
      url: `/admin/o/${o.venue.org.slug}/bookings`,
      tag: `admin-order-${o.id}`,
    }),
  );
  await Promise.all(jobs);
}

/** Paid, but the slot was taken after the hold expired. */
export async function notifyRefundRequired(orderId: string) {
  const o = await loadOrder(orderId);
  if (!o?.userId) return;
  await sendPush([o.userId], {
    title: "Slot no longer available",
    body: `Your payment for ${o.venue.name} went through after the hold expired. The venue will refund you.`,
    url: `/bookings/${o.id}`,
    tag: `order-${o.id}`,
  });
}

export async function notifyCancelledByVenue(orderId: string, refundDue: boolean) {
  const o = await loadOrder(orderId);
  if (!o?.userId) return;
  await sendPush([o.userId], {
    title: "Booking cancelled by the venue",
    body: `${o.venue.name} — ${when(o)}.${refundDue ? " You'll be refunded." : ""}`,
    url: `/bookings/${o.id}`,
    tag: `order-${o.id}`,
  });
}

export async function notifyRefunded(orderId: string) {
  const o = await loadOrder(orderId);
  if (!o?.userId) return;
  await sendPush([o.userId], {
    title: "Refund issued",
    body: `${formatMoney(o.totalCents)} for ${o.venue.name} (${o.reference}) has been refunded.`,
    url: `/bookings/${o.id}`,
    tag: `order-${o.id}`,
  });
}

/**
 * "Your game starts soon" for paid orders whose first slot begins within the
 * lead time. Claimed with a conditional update so each order is sent once,
 * even if two runs overlap.
 */
export async function sendDueReminders(now = new Date()) {
  const horizon = new Date(now.getTime() + REMINDER_LEAD_MIN * 60_000);
  const due = await db.order.findMany({
    where: {
      status: "PAID",
      userId: { not: null },
      reminderSentAt: null,
      bookings: { some: { status: "CONFIRMED", startAt: { gt: now, lte: horizon } } },
      // Skip orders that already started (an earlier slot is in the past).
      NOT: { bookings: { some: { startAt: { lte: now } } } },
    },
    select: { id: true },
    take: 200,
  });

  let sent = 0;
  for (const { id } of due) {
    const { count } = await db.order.updateMany({ where: { id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (!count) continue;
    const o = await loadOrder(id);
    if (!o?.userId) continue;
    const mins = Math.max(1, Math.round((o.bookings[0].startAt.getTime() - now.getTime()) / 60_000));
    await sendPush([o.userId], {
      title: `Game on in ${mins} min 🏓`,
      body: `${o.venue.name} — ${when(o)}`,
      url: `/bookings/${o.id}`,
      tag: `reminder-${o.id}`,
    });
    sent++;
  }
  return sent;
}
