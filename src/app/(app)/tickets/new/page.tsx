import type { Metadata } from "next";
import { PageHeader } from "@/components/badges";
import { requireUser } from "@/lib/auth";
import { NewTicketForm } from "./new-ticket-form";

export const metadata: Metadata = { title: "New ticket" };

export default async function NewTicketPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="New ticket" subtitle="Tell IT what's wrong. The more detail, the faster the fix." />
      <NewTicketForm />
    </>
  );
}
