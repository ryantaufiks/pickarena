export type NavItem = { href: string; label: string; match: (path: string) => boolean };

export function memberNav(showAdmin: boolean): NavItem[] {
  const items: NavItem[] = [
    { href: "/", label: "Venues", match: (p) => p === "/" || p.startsWith("/v/") },
    { href: "/bookings", label: "My bookings", match: (p) => p.startsWith("/bookings") },
  ];
  if (showAdmin) items.push({ href: "/admin", label: "Owner dashboard", match: (p) => p.startsWith("/admin") });
  else items.push({ href: "/for-venues", label: "For venues", match: (p) => p.startsWith("/for-venues") });
  return items;
}
