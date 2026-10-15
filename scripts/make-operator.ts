// Makes (or promotes) an operator on a host: `npx tsx scripts/make-operator.ts ops@example.com` prints a one-time password.
// Run it as a Render one-off job against the service's environment; the person signs in and changes the password at once.
import { randomBytes } from "node:crypto";
import { db } from "../src/core/db/client";
import { uuidv7 } from "../src/core/ids";
import { hashPassword } from "../src/core/secret";

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.error("usage: npx tsx scripts/make-operator.ts <email>"); process.exit(2); }
const password = randomBytes(18).toString("base64url"); // 24 characters, shown once
const existing = await db().selectFrom("persons").select("id").where("email", "=", email).executeTakeFirst();
if (existing) {
  await db().updateTable("persons").set({ is_operator: true, verified_at: new Date(), password_hash: await hashPassword(password) }).where("id", "=", existing.id).execute();
  console.log(`${email} is now an operator; the password was reset.`);
} else {
  await db().insertInto("persons").values({ id: uuidv7(), email, password_hash: await hashPassword(password), verified_at: new Date(), is_operator: true, name: "Operator" }).execute();
  console.log(`${email} created as an operator.`);
}
console.log(`one-time password: ${password}`);
console.log("Sign in at /enter, then change it under Settings → Security.");
process.exit(0);
