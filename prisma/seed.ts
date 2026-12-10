/**
 * Fills an EMPTY database with demo data (see src/lib/demo-seed.ts).
 * Safe to run on every deploy: it does nothing if users already exist.
 *
 *   npm run db:seed            seed if empty
 *   npm run db:seed -- --reset wipe everything and seed again
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedDemo } from "../src/lib/demo-seed";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

seedDemo(db, { reset: process.argv.includes("--reset") })
  .then((r) =>
    console.log(r.skipped ? "Seed skipped: database already has users." : `Seeded ${r.users} users and ${r.tickets} tickets.`),
  )
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
