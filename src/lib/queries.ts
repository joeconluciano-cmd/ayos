/**
 * Read-only database queries. Each one takes the current user and applies
 * the visibility rules here, so a page can never forget them.
 */
import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Category, Priority, Status } from "@/generated/prisma/enums";
import type { CurrentUser } from "./auth";
import { db } from "./db";
import { CATEGORIES, PRIORITIES, STATUSES } from "./labels";
import { canManageTicket, isStaff } from "./permissions";

/** Employees only ever see tickets they filed. */
const visibleTo = (user: CurrentUser): Prisma.TicketWhereInput =>
  isStaff(user) ? {} : { requesterId: user.id };

export const ACTIVE_STATUSES: Status[] = ["OPEN", "IN_PROGRESS", "WAITING"];
export const PAGE_SIZE = 20;

export type TicketFilters = {
  q?: string;
  status?: string; // "active" (default) | "all" | a Status
  priority?: string;
  category?: string;
  assignee?: string; // "me" | "unassigned" | a user id
  sort?: string; // "updated" (default) | "newest" | "priority"
  page?: string;
};

const oneOf = <T extends string>(list: readonly T[], v?: string) =>
  list.includes(v as T) ? (v as T) : undefined;

export async function listTickets(user: CurrentUser, f: TicketFilters) {
  const status = f.status ?? "active";
  const q = f.q?.trim();
  const refNumber = q?.match(/^(?:ay-?)?(\d+)$/i)?.[1]; // "AY-1042" or "1042"

  const where: Prisma.TicketWhereInput = {
    AND: [
      visibleTo(user),
      status === "active" ? { status: { in: ACTIVE_STATUSES } } : {},
      oneOf(STATUSES, status) ? { status: status as Status } : {},
      oneOf(PRIORITIES, f.priority) ? { priority: f.priority as Priority } : {},
      oneOf(CATEGORIES, f.category) ? { category: f.category as Category } : {},
      f.assignee === "me" ? { assigneeId: user.id } : {},
      f.assignee === "unassigned" ? { assigneeId: null } : {},
      f.assignee && !["me", "unassigned"].includes(f.assignee) ? { assigneeId: f.assignee } : {},
      q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
              { requester: { name: { contains: q, mode: "insensitive" } } },
              ...(refNumber ? [{ id: Number(refNumber) - 1000 }] : []),
            ],
          }
        : {},
    ],
  };

  // Urgent first, then by last update. Prisma sorts enums by declaration order.
  const orderBy: Prisma.TicketOrderByWithRelationInput[] =
    f.sort === "priority"
      ? [{ priority: "desc" }, { updatedAt: "desc" }]
      : f.sort === "newest"
        ? [{ createdAt: "desc" }]
        : [{ updatedAt: "desc" }];

  const page = Math.max(1, Number(f.page) || 1);
  const [tickets, total] = await Promise.all([
    db.ticket.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        requester: { select: { name: true } },
        assignee: { select: { name: true } },
        _count: { select: { comments: true } },
      },
    }),
    db.ticket.count({ where }),
  ]);
  return { tickets, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** A single ticket with everything the detail page needs, or null if not visible. */
export async function getTicket(user: CurrentUser, id: number) {
  if (!Number.isInteger(id)) return null;
  return db.ticket.findFirst({
    where: { AND: [{ id }, visibleTo(user)] },
    include: {
      requester: { select: { id: true, name: true, email: true, department: true } },
      assignee: { select: { id: true, name: true } },
      // Employees never receive internal notes, not even hidden in the HTML.
      comments: {
        where: canManageTicket(user) ? {} : { internal: false },
        orderBy: { createdAt: "asc" },
        include: { author: { select: { name: true, role: true } } },
      },
      activities: {
        orderBy: { createdAt: "asc" },
        include: { actor: { select: { name: true } } },
      },
    },
  });
}

/** Active techs and admins, for the assignee dropdown. */
export function listStaff() {
  return db.user.findMany({
    where: { active: true, role: { in: ["TECH", "ADMIN"] } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
