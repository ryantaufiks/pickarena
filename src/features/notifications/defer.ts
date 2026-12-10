import "server-only";
import { after } from "next/server";

/** Runs side work after the response is sent; falls back to fire-and-forget outside a request. */
export function defer(task: () => Promise<unknown>) {
  const run = () => task().catch((error) => console.error("[notify]", error));
  try {
    after(run);
  } catch {
    void run();
  }
}
