"use server";

/**
 * Server Actions: every change to data goes through here. Each action
 * 1) checks who is calling, 2) validates input with zod, 3) writes to the DB,
 * 4) refreshes the affected pages.
 */
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, deleteSession, getCurrentUser, requireUser } from "./auth";
import { db } from "./db";
import { CATEGORIES, PRIORITIES, ROLES, STATUSES } from "./labels";
import { canComment, canManageTicket, canViewTicket, isAdmin } from "./permissions";

export type FormState = { error?: string; ok?: string } | undefined;

// ---------- Auth ----------

const loginSchema = z.object({
  email: z.email("Enter a valid email.").transform((s) => s.toLowerCase().trim()),
  password: z.string().min(1, "Enter your password."),
});

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // Same message for "no such user" and "wrong password", so attackers
  // can't use the form to discover which emails exist.
  const valid = user && user.active && (await bcrypt.compare(parsed.data.password, user.passwordHash));
  if (!valid) return { error: "Wrong email or password." };

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

// ---------- Tickets ----------

const ticketSchema = z.object({
  title: z.string().trim().min(5, "Title should be at least 5 characters.").max(120),
  description: z.string().trim().min(10, "Describe the problem in a bit more detail.").max(5000),
  category: z.enum(CATEGORIES),
  priority: z.enum(PRIORITIES),
});

export async function createTicket(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = ticketSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const ticket = await db.ticket.create({
    data: {
      ...parsed.data,
      requesterId: user.id,
      activities: { create: { action: "created", actorId: user.id } },
    },
  });
  revalidatePath("/", "layout");
  redirect(`/tickets/${ticket.id}`);
}

const updateSchema = z.object({
  ticketId: z.coerce.number().int(),
  field: z.enum(["status", "priority", "assignee"]),
  value: z.string(),
});

/** Change one field of a ticket and record it in the activity log. Staff only. */
export async function updateTicket(form: FormData) {
  const user = await requireUser();
  if (!canManageTicket(user)) throw new Error("Not allowed.");
  const { ticketId, field, value } = updateSchema.parse(Object.fromEntries(form));

  const ticket = await db.ticket.findUniqueOrThrow({
    where: { id: ticketId },
    include: { assignee: { select: { name: true } } },
  });

  if (field === "status") {
    const status = z.enum(STATUSES).parse(value);
    if (status === ticket.status) return;
    const finished = status === "RESOLVED" || status === "CLOSED";
    await db.ticket.update({
      where: { id: ticketId },
      data: {
        status,
        // Keep the first resolution time; clear it if the ticket is reopened.
        resolvedAt: finished ? (ticket.resolvedAt ?? new Date()) : null,
        activities: {
          create: { action: "status", fromValue: ticket.status, toValue: status, actorId: user.id },
        },
      },
    });
  } else if (field === "priority") {
    const priority = z.enum(PRIORITIES).parse(value);
    if (priority === ticket.priority) return;
    await db.ticket.update({
      where: { id: ticketId },
      data: {
        priority,
        activities: {
          create: { action: "priority", fromValue: ticket.priority, toValue: priority, actorId: user.id },
        },
      },
    });
  } else {
    // "" means unassigned. Only active staff can be assigned.
    const assignee = value
      ? await db.user.findFirst({
          where: { id: value, active: true, role: { in: ["TECH", "ADMIN"] } },
          select: { id: true, name: true },
        })
      : null;
    if (value && !assignee) throw new Error("That person can't be assigned.");
    if ((assignee?.id ?? null) === ticket.assigneeId) return;
    await db.ticket.update({
      where: { id: ticketId },
      data: {
        assigneeId: assignee?.id ?? null,
        // Picking up an open ticket moves it to In progress.
        ...(assignee && ticket.status === "OPEN" ? { status: "IN_PROGRESS" as const } : {}),
        activities: {
          create: [
            { action: "assignee", fromValue: ticket.assignee?.name, toValue: assignee?.name ?? "Unassigned", actorId: user.id },
            ...(assignee && ticket.status === "OPEN"
              ? [{ action: "status", fromValue: "OPEN", toValue: "IN_PROGRESS", actorId: user.id }]
              : []),
          ],
        },
      },
    });
  }
  revalidatePath("/", "layout");
}

const commentSchema = z.object({
  ticketId: z.coerce.number().int(),
  body: z.string().trim().min(1, "Write something first.").max(5000),
  internal: z.literal("on").optional(),
});

export async function addComment(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = commentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { ticketId, body, internal } = parsed.data;

  const ticket = await db.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket || !canComment(user, ticket)) return { error: "Not allowed." };

  await db.comment.create({
    data: {
      ticketId,
      body,
      authorId: user.id,
      // Only staff can write internal notes.
      internal: internal === "on" && canManageTicket(user),
    },
  });
  // A reply from the requester on a "Waiting" ticket puts it back in the queue.
  if (ticket.requesterId === user.id && ticket.status === "WAITING") {
    await db.ticket.update({
      where: { id: ticketId },
      data: {
        status: "IN_PROGRESS",
        activities: {
          create: { action: "status", fromValue: "WAITING", toValue: "IN_PROGRESS", actorId: user.id },
        },
      },
    });
  }
  revalidatePath(`/tickets/${ticketId}`);
  return { ok: "Comment added." };
}

/** Requester confirms the fix (Resolved → Closed) or reopens it. */
export async function respondToResolution(form: FormData) {
  const user = await requireUser();
  const ticketId = z.coerce.number().int().parse(form.get("ticketId"));
  const reopen = form.get("decision") === "reopen";
  const ticket = await db.ticket.findUniqueOrThrow({ where: { id: ticketId } });
  if (!canViewTicket(user, ticket) || ticket.status !== "RESOLVED") throw new Error("Not allowed.");

  const status = reopen ? "IN_PROGRESS" : "CLOSED";
  await db.ticket.update({
    where: { id: ticketId },
    data: {
      status,
      resolvedAt: reopen ? null : ticket.resolvedAt,
      activities: {
        create: { action: "status", fromValue: "RESOLVED", toValue: status, actorId: user.id },
      },
    },
  });
  revalidatePath("/", "layout");
}

// ---------- Users (admin) ----------

const newUserSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(80),
  email: z.email("Enter a valid email.").transform((s) => s.toLowerCase().trim()),
  role: z.enum(ROLES),
  department: z.string().trim().max(60).optional(),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export async function createUser(_: FormState, form: FormData): Promise<FormState> {
  const me = await getCurrentUser();
  if (!me || !isAdmin(me)) return { error: "Only admins can add users." };
  const parsed = newUserSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { password, ...data } = parsed.data;
  if (await db.user.findUnique({ where: { email: data.email } })) {
    return { error: "A user with that email already exists." };
  }
  await db.user.create({
    data: { ...data, department: data.department || null, passwordHash: await bcrypt.hash(password, 10) },
  });
  revalidatePath("/users");
  return { ok: `${data.name} was added.` };
}

const userUpdateSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(ROLES).optional(),
  active: z.enum(["true", "false"]).optional(),
});

export async function updateUser(form: FormData) {
  const me = await requireUser();
  if (!isAdmin(me)) throw new Error("Not allowed.");
  const { userId, role, active } = userUpdateSchema.parse(Object.fromEntries(form));
  // Admins can't demote or deactivate themselves, so there is always an admin.
  if (userId === me.id) throw new Error("You can't change your own role or status.");

  await db.user.update({
    where: { id: userId },
    data: { ...(role ? { role } : {}), ...(active ? { active: active === "true" } : {}) },
  });
  revalidatePath("/users");
}
