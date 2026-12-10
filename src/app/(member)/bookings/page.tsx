import Link from "next/link";
import { CalendarX } from "lucide-react";
import { EmptyState } from "@/components/mobile/empty-state";
import { PageBanner } from "@/components/layout/page-banner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireUser } from "@/features/auth/session";
import { OrderCard } from "@/features/booking/components/order-card";
import { listOrdersForUser, type UserOrder } from "@/features/booking/queries";

export const metadata = { title: "My bookings" };
export const dynamic = "force-dynamic";

function isUpcoming(order: UserOrder, now: number) {
  const lastEnd = order.bookings.at(-1)?.endAt.getTime() ?? 0;
  return lastEnd > now && ["PAID", "PENDING"].includes(order.status);
}

export default async function MyBookingsPage() {
  const user = await requireUser("/bookings");
  const orders = await listOrdersForUser(user.id);
  const now = Date.now();
  const upcoming = orders.filter((o) => isUpcoming(o, now)).reverse();
  const past = orders.filter((o) => !isUpcoming(o, now));
  const triggerCls =
    "rounded-full px-5 py-2 text-sm text-white/60 data-[state=active]:bg-brand data-[state=active]:text-ink data-[state=active]:shadow-none";

  return (
    <Tabs defaultValue="upcoming">
      <PageBanner eyebrow={`Hey ${user.name.split(" ")[0]}`} title="My bookings">
        <TabsList className="h-auto w-fit gap-1 rounded-full bg-white/10 p-1">
          <TabsTrigger value="upcoming" className={triggerCls}>Upcoming · {upcoming.length}</TabsTrigger>
          <TabsTrigger value="past" className={triggerCls}>History · {past.length}</TabsTrigger>
        </TabsList>
      </PageBanner>
      <div className="container-page pt-8">
        <TabsContent value="upcoming" className="grid gap-4 lg:grid-cols-2">
          {upcoming.length === 0 ? (
            <div className="lg:col-span-2">
              <EmptyState icon={CalendarX} title="No games lined up">
                <Link href="/" className="font-semibold text-ink underline underline-offset-4">Find a court</Link>
              </EmptyState>
            </div>
          ) : (
            upcoming.map((o) => <OrderCard key={o.id} order={o} />)
          )}
        </TabsContent>
        <TabsContent value="past" className="grid gap-4 lg:grid-cols-2">
          {past.length === 0 ? (
            <div className="lg:col-span-2"><EmptyState icon={CalendarX} title="Nothing here yet" /></div>
          ) : (
            past.map((o) => <OrderCard key={o.id} order={o} />)
          )}
        </TabsContent>
      </div>
    </Tabs>
  );
}
