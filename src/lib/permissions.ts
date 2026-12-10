/**
 * Who may do what. Plain functions (no database calls) so they are easy to
 * read and can be used on both server and client for showing/hiding UI.
 * The server always re-checks before changing anything.
 */
import type { Role } from "@/generated/prisma/enums";

type Who = { id: string; role: Role };

/** Techs and admins work tickets; employees only file and follow their own. */
export const isStaff = (u: Who) => u.role === "TECH" || u.role === "ADMIN";
export const isAdmin = (u: Who) => u.role === "ADMIN";

export const canViewTicket = (u: Who, t: { requesterId: string }) =>
  isStaff(u) || t.requesterId === u.id;

/** Change status, priority, assignee; see internal notes. */
export const canManageTicket = (u: Who) => isStaff(u);

export const canComment = (u: Who, t: { requesterId: string }) => canViewTicket(u, t);
