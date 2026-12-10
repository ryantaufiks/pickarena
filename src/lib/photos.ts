/**
 * Curated Unsplash photos (Unsplash License — free to use).
 * Stored as base URLs; `photoUrl` adds size/crop params served by Unsplash's CDN.
 */
const base = (id: string) => `https://images.unsplash.com/photo-${id}`;

export const PHOTOS = {
  heroRally: base("1756477558468-b3e485757470"),
  indoorNet: base("1777382141987-0ced0ce64210"),
  outdoorSky: base("1737476997205-b3336182f215"),
  outdoorFence: base("1723004714201-cf224222b897"),
  socialGroup: base("1767128890948-0e3f70016b8f"),
  powerShot: base("1618551763300-dc7eb8ce3560"),
  motionBlur: base("1778273441231-bdb564373038"),
  nightGame: base("1761286753703-570ed91dd90e"),
  ballOnLine: base("1711996151738-657bd95b7cdb"),
  paddleBalls: base("1659318006095-4d44845f3a1b"),
  indoorPlayer: base("1777382141967-5b94de877ce3"),
} as const;

export function photoUrl(src: string, width: number, height?: number): string {
  // Uploaded images come in two sizes; use the small one for cards and thumbnails.
  if (src.startsWith("/media/")) return width <= 800 ? src.replace(/\.webp$/, "-sm.webp") : src;
  if (!src.startsWith("https://images.unsplash.com/")) return src;
  const params = new URLSearchParams({ w: String(width), q: "70", auto: "format", fit: "crop" });
  if (height) params.set("h", String(height));
  return `${src}?${params}`;
}
