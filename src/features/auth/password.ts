import "server-only";
import bcrypt from "bcryptjs";

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** A real hash of a random string, so failed lookups cost the same bcrypt time as real ones. */
export const DUMMY_HASH = bcrypt.hashSync(crypto.randomUUID(), 10);

/** Strong random password for admin resets and invites (no look-alike characters). */
export function generatePassword(length = 16) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const max = 256 - (256 % alphabet.length); // rejection sampling: no modulo bias
  let out = "";
  while (out.length < length) {
    for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (b < max && out.length < length) out += alphabet[b % alphabet.length];
    }
  }
  return out;
}
