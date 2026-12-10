type CustomerSource = {
  user: { name: string; email?: string; phone?: string | null } | null;
  guestName?: string | null;
  guestPhone?: string | null;
};

/** Display name + contact for an order: the account holder, or the walk-in guest. */
export function customerOf(order: CustomerSource): { name: string; contact: string; isWalkIn: boolean } {
  if (order.user) {
    return { name: order.user.name, contact: order.user.phone ?? order.user.email ?? "", isWalkIn: false };
  }
  return { name: order.guestName ?? "Walk-in", contact: order.guestPhone ?? "", isWalkIn: true };
}
