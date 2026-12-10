"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Bell, BellOff, BellRing, Loader2, Send, Share, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { removeSubscriptionAction, saveSubscriptionAction, sendTestPushAction } from "../actions";

type Status = "loading" | "unavailable" | "unsupported" | "ios-install" | "denied" | "off" | "on";

function keyBytes(base64url: string) {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function sameKey(a: ArrayBuffer | null | undefined, b: Uint8Array) {
  if (!a) return false;
  const x = new Uint8Array(a);
  return x.length === b.length && x.every((v, i) => v === b[i]);
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration();
  if (existing) return existing;
  if (process.env.NODE_ENV !== "production") return null;
  return navigator.serviceWorker.register("/sw.js");
}

/** Reads this device's push state and keeps the server's copy in sync. */
function usePush(publicKey: string) {
  const [status, setStatus] = useState<Status>("loading");
  const [pending, startTransition] = useTransition();

  const refresh = useCallback(async () => {
    if (!publicKey) return setStatus("unavailable");
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    if (!supported) return setStatus(isIos() && !isStandalone() ? "ios-install" : "unsupported");
    if (Notification.permission === "denied") return setStatus("denied");
    const reg = await registration();
    if (!reg) return setStatus("unsupported");
    let sub = await reg.pushManager.getSubscription();
    if (sub && !sameKey(sub.options.applicationServerKey, keyBytes(publicKey))) {
      await sub.unsubscribe(); // server keys rotated
      sub = null;
    }
    if (sub && Notification.permission === "granted") {
      await saveSubscriptionAction(sub.toJSON()); // re-link if another account signed in on this device
      return setStatus("on");
    }
    setStatus("off");
  }, [publicKey]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const enable = () =>
    startTransition(async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setStatus(permission === "denied" ? "denied" : "off");
          return;
        }
        const reg = await registration();
        if (!reg) throw new Error("Service worker unavailable");
        await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
        const res = await saveSubscriptionAction(sub.toJSON());
        if (res.error) throw new Error(res.error);
        setStatus("on");
        toast.success(res.message);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Couldn't turn on notifications");
        void refresh();
      }
    });

  const disable = () =>
    startTransition(async () => {
      const reg = await registration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removeSubscriptionAction(sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("off");
      toast.success("Notifications off for this device");
    });

  const test = () =>
    startTransition(async () => {
      const res = await sendTestPushAction();
      if (res.error) toast.error(res.error);
      else toast.success(res.message);
    });

  return { status, pending, enable, disable, test };
}

const HINT: Partial<Record<Status, string>> = {
  unavailable: "Notifications aren't set up on this server yet.",
  unsupported: "This browser doesn't support notifications. Try Chrome, Edge, Firefox or Safari.",
  denied: "Notifications are blocked for this site. Allow them in your browser's site settings, then reload.",
};

/** Settings card for the account page. */
export function NotificationSettings({ publicKey }: { publicKey: string }) {
  const { status, pending, enable, disable, test } = usePush(publicKey);
  const on = status === "on";
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 ring-1 ring-border">
      <div className="flex items-start gap-4">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", on ? "bg-brand text-ink" : "bg-secondary text-muted-foreground")}>
          {on ? <BellRing className="size-5" /> : <Bell className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Notifications</h2>
          <p className="text-sm text-muted-foreground">
            Booking confirmations, a reminder an hour before you play, and cancellations or refunds. Venue teams also get new bookings.
          </p>
        </div>
      </div>

      {status === "loading" && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Checking this device…</p>}
      {HINT[status] && <p className="rounded-xl bg-secondary/70 px-3 py-2 text-sm text-muted-foreground">{HINT[status]}</p>}
      {status === "ios-install" && (
        <p className="flex items-start gap-2 rounded-xl bg-secondary/70 px-3 py-2 text-sm text-muted-foreground">
          <Share className="mt-0.5 size-4 shrink-0" />
          On iPhone, tap Share → <b className="font-semibold text-ink">Add to Home Screen</b>, open PickArena from there, then turn notifications on.
        </p>
      )}
      {status === "off" && (
        <Button onClick={enable} disabled={pending} className="h-11 w-fit rounded-xl px-5">
          {pending ? <Loader2 className="animate-spin" /> : <Bell />} Turn on for this device
        </Button>
      )}
      {on && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={test} disabled={pending} className="h-11 rounded-xl px-5">
            {pending ? <Loader2 className="animate-spin" /> : <Send />} Send a test
          </Button>
          <Button variant="ghost" onClick={disable} disabled={pending} className="h-11 rounded-xl px-5 text-muted-foreground">
            <BellOff /> Turn off
          </Button>
        </div>
      )}
    </section>
  );
}

/** Compact, dismissible nudge shown after a booking is confirmed. Hidden unless it can help. */
export function NotificationPrompt({ publicKey }: { publicKey: string }) {
  const { status, pending, enable } = usePush(publicKey);
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => setDismissed(localStorage.getItem("pa:push-prompt") === "dismissed"), []);
  if (dismissed || status !== "off") return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-ink p-4 text-white">
      <BellRing className="size-5 shrink-0 text-brand" />
      <p className="flex-1 text-sm">Get a reminder an hour before you play.</p>
      <Button onClick={enable} disabled={pending} className="h-9 rounded-xl bg-brand px-4 text-ink hover:bg-brand/90">
        {pending && <Loader2 className="animate-spin" />} Notify me
      </Button>
      <button
        aria-label="Dismiss"
        className="grid size-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
        onClick={() => {
          localStorage.setItem("pa:push-prompt", "dismissed");
          setDismissed(true);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
