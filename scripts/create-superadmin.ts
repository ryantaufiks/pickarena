/**
 * Create (or promote) a platform SUPER_ADMIN account.
 *
 *   pnpm user:superadmin --email you@example.com [--name "Your Name"]
 *
 * Password: taken from SUPERADMIN_PASSWORD if set, otherwise a strong one is
 * generated. Either way it is written to .superadmin-credentials (git-ignored,
 * mode 600) — never printed to the terminal.
 */
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const { values } = parseArgs({
  options: { email: { type: "string" }, name: { type: "string" } },
});

const email = values.email?.trim().toLowerCase() ?? "";
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: pnpm user:superadmin --email you@example.com [--name \"Your Name\"]");
  process.exit(1);
}
const name = values.name?.trim() || "Super Admin";
const password = process.env.SUPERADMIN_PASSWORD || randomBytes(12).toString("base64url");
if (password.length < 8) {
  console.error("SUPERADMIN_PASSWORD must be at least 8 characters.");
  process.exit(1);
}

const db = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await db.user.findUnique({ where: { email } });
  const user = await db.user.upsert({
    where: { email },
    update: { platformRole: "SUPER_ADMIN", passwordHash },
    create: { email, name, passwordHash, platformRole: "SUPER_ADMIN" },
  });

  writeFileSync(
    ".superadmin-credentials",
    `# Super admin login — keep private, delete after first sign-in\nemail=${user.email}\npassword=${password}\n`,
    { mode: 0o600 },
  );
  console.log(`${existing ? "Promoted" : "Created"} super admin ${user.email}.`);
  console.log("Credentials saved to .superadmin-credentials");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
