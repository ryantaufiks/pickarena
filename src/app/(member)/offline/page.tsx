import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
      <WifiOff strokeWidth={1.4} className="size-12 text-brand" />
      <h1 className="text-xl font-medium">You&apos;re offline</h1>
      <p className="text-sm text-muted-foreground">Reconnect to check live court availability and your bookings.</p>
    </main>
  );
}
