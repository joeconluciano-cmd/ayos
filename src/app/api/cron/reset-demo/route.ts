/**
 * Nightly demo reset. The "reset-demo" Vercel Schedule (vercel.json) calls
 * this and sends "Authorization: Bearer <CRON_SECRET>". Anyone else gets a 401.
 * Safe to run more than once: every run ends with the same demo data.
 */
import { db } from "@/lib/db";
import { seedDemo } from "@/lib/demo-seed";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  const result = await seedDemo(db, { reset: true });
  return Response.json({ ok: true, ...result, ms: Date.now() - started });
}
