import { sendDueReminders } from "./events";

const EVERY_MS = 60_000;
let started = false;

/** In-process reminder loop (single instance). For multiple instances, call sendDueReminders from one cron instead. */
export function startReminderLoop() {
  if (started) return;
  started = true;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const sent = await sendDueReminders();
      if (sent) console.log(`[reminders] sent ${sent}`);
    } catch (error) {
      console.error("[reminders] run failed", error);
    } finally {
      running = false;
    }
  };
  setInterval(tick, EVERY_MS).unref();
  void tick();
  console.log("[reminders] scheduler started");
}
