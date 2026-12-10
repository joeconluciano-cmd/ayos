import type { Metadata } from "next";
import { PageHeader } from "@/components/badges";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, roleLabel } from "@/lib/labels";
import { NewUserForm, UserRowControls } from "./users-client";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const me = await requireRole("ADMIN");
  const users = await db.user.findMany({
    orderBy: [{ active: "desc" }, { role: "desc" }, { name: "asc" }],
    select: {
      id: true, name: true, email: true, role: true, department: true, active: true, createdAt: true,
      _count: { select: { requested: true, assigned: true } },
    },
  });

  return (
    <>
      <PageHeader title="Users" subtitle={`${users.filter((u) => u.active).length} active of ${users.length}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-line text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-normal">Name</th>
                <th className="px-4 py-3 font-normal">Role</th>
                <th className="px-4 py-3 font-normal">Tickets</th>
                <th className="px-4 py-3 font-normal">Joined</th>
                <th className="px-4 py-3 font-normal"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id} className={u.active ? "" : "opacity-50"}>
                  <td className="px-4 py-3">
                    <span className="block font-medium">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-muted">(you)</span>}</span>
                    <span className="block text-xs text-muted">{u.email}{u.department && ` · ${u.department}`}</span>
                  </td>
                  <td className="px-4 py-3">
                    {u.id === me.id ? roleLabel[u.role] : <UserRowControls userId={u.id} role={u.role} active={u.active} part="role" />}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted tabular-nums">
                    {u.role === "EMPLOYEE" ? `${u._count.requested} filed` : `${u._count.assigned} assigned`}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== me.id && <UserRowControls userId={u.id} role={u.role} active={u.active} part="active" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <NewUserForm />
      </div>
    </>
  );
}
