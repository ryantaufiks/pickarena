export class BookingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingError";
  }
}

/**
 * True when Postgres rejected a write because court time is already taken:
 * the booking_no_overlap / court_block_no_overlap constraints or the court_time_guard trigger.
 */
export function isOverlapViolation(error: unknown): boolean {
  const text = error instanceof Error ? error.message : String(error);
  return /booking_no_overlap|court_block_no_overlap|court_blocked|court_has_bookings|23P01/.test(text);
}
