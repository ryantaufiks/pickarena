export async function register() {
  // The NEXT_RUNTIME check must wrap the import so the edge bundle drops it.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.NODE_ENV === "production" || process.env.REMINDERS_IN_DEV === "true") {
      const { startReminderLoop } = await import("./features/notifications/scheduler");
      startReminderLoop();
    }
  }
}
