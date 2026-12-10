import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/permissions";

/** "/" sends staff to the dashboard and employees to their tickets. */
export default async function Home() {
  const user = await requireUser();
  redirect(isStaff(user) ? "/dashboard" : "/tickets");
}
