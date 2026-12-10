/**
 * Demo data for Ayos: 10 users and ~80 realistic tickets spread over the last
 * 30 days. Used by prisma/seed.ts (on deploy) and by the nightly reset cron
 * (src/app/api/cron/reset-demo/route.ts).
 *
 * Relative imports on purpose: this file also runs under tsx, outside Next.js.
 */
import bcrypt from "bcryptjs";
import type { PrismaClient } from "../generated/prisma/client";
import type { Category, Priority, Status } from "../generated/prisma/enums";

export const DEMO_PASSWORD = "demo1234";

// Small deterministic random generator, so every seed produces the same data.
let state = 0;
const rand = () => ((state = (state * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
const weighted = <T,>(pairs: [T, number][]) => {
  let r = rand() * pairs.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of pairs) if ((r -= w) < 0) return v;
  return pairs[0][0];
};

const people = {
  admin: { name: "Joe Luciano", email: "admin@ayos.demo", role: "ADMIN", department: "IT" },
  techs: [
    { name: "Miguel Santos", email: "tech@ayos.demo", department: "IT" },
    { name: "Carla Reyes", email: "carla@ayos.demo", department: "IT" },
    { name: "Paolo Dizon", email: "paolo@ayos.demo", department: "IT" },
  ],
  employees: [
    { name: "Ana Cruz", email: "employee@ayos.demo", department: "Finance" },
    { name: "Ben Villanueva", email: "ben@ayos.demo", department: "Operations" },
    { name: "Isabel Garcia", email: "isabel@ayos.demo", department: "HR" },
    { name: "Rafael Lim", email: "rafael@ayos.demo", department: "Sales" },
    { name: "Liza Manalo", email: "liza@ayos.demo", department: "Marketing" },
    { name: "Nico Ramos", email: "nico@ayos.demo", department: "Customer Care" },
  ],
} as const;

const catalog: Record<Category, { title: string; description: string }[]> = {
  EMAIL: [
    { title: "Outlook stuck on 'Updating folder'", description: "Outlook has been syncing for over an hour and no new mail is coming in." },
    { title: "Shared mailbox not showing in Outlook", description: "I was added to the finance@ shared mailbox yesterday but it does not appear." },
    { title: "Emails to external clients bouncing", description: "Replies to clients come back with an 'undeliverable' message since this morning." },
  ],
  NETWORK: [
    { title: "VPN disconnects every few minutes", description: "GlobalProtect drops the connection every 5 to 10 minutes when working from home." },
    { title: "Wi-Fi very slow on 3rd floor", description: "Speed test shows under 2 Mbps near the pantry. Video calls keep freezing." },
    { title: "Cannot reach the HR portal", description: "The HR portal times out on my laptop but works on my phone." },
  ],
  ACCOUNT: [
    { title: "Locked out after password change", description: "I changed my password this morning and now my account keeps locking." },
    { title: "MFA prompts not arriving", description: "Authenticator app is not receiving sign-in approval requests on my new phone." },
    { title: "Need access to the Sales shared drive", description: "New role in Sales, need edit access to the team drive. Manager approved." },
  ],
  HARDWARE: [
    { title: "Laptop battery drains in an hour", description: "Battery health looks bad. Laptop dies quickly even with nothing open." },
    { title: "External monitor not detected", description: "Docking station shows power but the second monitor stays black." },
    { title: "Keyboard keys not working", description: "The E and R keys stopped working after a small coffee spill." },
  ],
  SOFTWARE: [
    { title: "Excel crashes when opening big files", description: "Excel freezes and closes when opening the monthly report (40 MB)." },
    { title: "Teams camera not detected", description: "Teams says no camera found, but the camera works in the Camera app." },
    { title: "Request to install Power BI Desktop", description: "Need Power BI Desktop for the new sales dashboard project." },
  ],
  PRINTER: [
    { title: "Printer offline on floor 3", description: "Floor 3 printer shows offline for everyone. 14 jobs stuck in queue." },
    { title: "Scanner not sending to email", description: "Scan-to-email fails with an SMTP error on the lobby copier." },
  ],
  OTHER: [
    { title: "New hire laptop setup for Monday", description: "Please prepare a laptop and accounts for a new hire in Operations starting Monday." },
    { title: "Conference room TV won't screen share", description: "Board room TV does not show the laptop screen through the HDMI adapter." },
  ],
};

const comments = {
  tech: [
    "Hi! I'm looking into this now.",
    "Can you try restarting and let me know if it still happens?",
    "I've pushed a fix remotely. Please check on your side.",
    "Ordered a replacement part, should arrive in 2 to 3 days.",
    "Fixed. Closing this unless it happens again.",
  ],
  internal: [
    "Same issue as last week on this model. Might be the driver update.",
    "Escalated to network vendor, ref #NV-2291.",
    "Cleared the cached credentials on the device.",
  ],
  employee: [
    "Thanks! It's working now.",
    "Still happening after restart, unfortunately.",
    "I'll be in the office tomorrow if you need the laptop.",
  ],
};

/** Fixed ids, so a visitor who is logged in stays logged in after a reset. */
const demoId = (email: string) => `demo-${email.split("@")[0]}`;

/**
 * Fills the database with demo data.
 * - reset: false → only if there are no users yet (safe on every deploy).
 * - reset: true  → wipes every table first, including users added by visitors.
 * Runs in one transaction, so visitors never see a half-filled database.
 */
export async function seedDemo(db: PrismaClient, { reset }: { reset: boolean }) {
  if (!reset && (await db.user.count()) > 0) return { skipped: true as const };

  state = 20261210; // same data every time
  await db.$transaction(
    async (tx) => {
      if (reset) {
        // RESTART IDENTITY: ticket numbers start again at AY-1001.
        await tx.$executeRawUnsafe(
          'TRUNCATE TABLE "Activity", "Comment", "Ticket", "User" RESTART IDENTITY CASCADE',
        );
      }
      const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
      const admin = await tx.user.create({ data: { ...people.admin, id: demoId(people.admin.email), role: "ADMIN", passwordHash } });
      const techs = await Promise.all(
        people.techs.map((t) => tx.user.create({ data: { ...t, id: demoId(t.email), role: "TECH", passwordHash } })),
      );
      const employees = await Promise.all(
        people.employees.map((e) => tx.user.create({ data: { ...e, id: demoId(e.email), role: "EMPLOYEE", passwordHash } })),
      );
      const staff = [...techs, admin];

      const now = Date.now();
      const HOUR = 3600_000;
      const DAY = 24 * HOUR;

      for (let i = 0; i < 82; i++) {
        const category = weighted<Category>([
          ["EMAIL", 18], ["NETWORK", 16], ["ACCOUNT", 20], ["HARDWARE", 14],
          ["SOFTWARE", 16], ["PRINTER", 9], ["OTHER", 7],
        ]);
        const { title, description } = pick(catalog[category]);
        const requester = pick(employees);
        // Skew creation toward recent days so the trend chart has a shape.
        const createdAt = new Date(now - Math.pow(rand(), 1.4) * 30 * DAY - rand() * 8 * HOUR);
        const ageDays = (now - createdAt.getTime()) / DAY;

        const priority = weighted<Priority>([["LOW", 20], ["MEDIUM", 45], ["HIGH", 25], ["URGENT", 10]]);
        // Older tickets are more likely to be finished.
        const status: Status =
          ageDays > 6
            ? weighted<Status>([["CLOSED", 55], ["RESOLVED", 30], ["IN_PROGRESS", 8], ["WAITING", 7]])
            : weighted<Status>([["OPEN", 30], ["IN_PROGRESS", 28], ["WAITING", 12], ["RESOLVED", 22], ["CLOSED", 8]]);
        const assignee = status === "OPEN" && rand() < 0.6 ? null : pick(staff);

        const hoursToResolve = { URGENT: 2, HIGH: 8, MEDIUM: 20, LOW: 40 }[priority] * (0.4 + rand() * 1.6);
        const done = status === "RESOLVED" || status === "CLOSED";
        const resolvedAt = done
          ? new Date(Math.min(createdAt.getTime() + hoursToResolve * HOUR, now - HOUR))
          : null;

        const ticket = await tx.ticket.create({
          data: {
            title, description, category, priority, status, createdAt,
            updatedAt: resolvedAt ?? new Date(createdAt.getTime() + rand() * 4 * HOUR),
            resolvedAt, requesterId: requester.id, assigneeId: assignee?.id ?? null,
          },
        });

        // Audit trail: created → assigned → status changes.
        const acts: { action: string; fromValue?: string; toValue?: string; actorId: string; createdAt: Date }[] = [
          { action: "created", actorId: requester.id, createdAt },
        ];
        const step = (h: number) => new Date(createdAt.getTime() + h * HOUR);
        if (assignee) acts.push({ action: "assignee", toValue: assignee.name, actorId: assignee.id, createdAt: step(0.3) });
        if (status !== "OPEN" && assignee) {
          acts.push({ action: "status", fromValue: "OPEN", toValue: "IN_PROGRESS", actorId: assignee.id, createdAt: step(0.5) });
          if (done) acts.push({ action: "status", fromValue: "IN_PROGRESS", toValue: "RESOLVED", actorId: assignee.id, createdAt: resolvedAt! });
          if (status === "CLOSED") acts.push({ action: "status", fromValue: "RESOLVED", toValue: "CLOSED", actorId: assignee.id, createdAt: new Date(resolvedAt!.getTime() + 2 * HOUR) });
          if (status === "WAITING") acts.push({ action: "status", fromValue: "IN_PROGRESS", toValue: "WAITING", actorId: assignee.id, createdAt: step(2) });
        }
        await tx.activity.createMany({ data: acts.map((a) => ({ ...a, ticketId: ticket.id })) });

        if (assignee) {
          const notes = [
            { body: pick(comments.tech), internal: false, authorId: assignee.id, createdAt: step(0.6) },
          ];
          if (rand() < 0.4) notes.push({ body: pick(comments.internal), internal: true, authorId: assignee.id, createdAt: step(0.8) });
          if (rand() < 0.5) notes.push({ body: pick(comments.employee), internal: false, authorId: requester.id, createdAt: step(1.5) });
          await tx.comment.createMany({
            data: notes
              .filter((n) => n.createdAt.getTime() < now)
              .map((n) => ({ ...n, ticketId: ticket.id })),
          });
        }
      }
    },
    { timeout: 120_000, maxWait: 10_000 },
  );

  return { skipped: false as const, users: await db.user.count(), tickets: await db.ticket.count() };
}
