import { requireUser } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";

/**
 * Shell for every logged-in page: sidebar on the left, page on the right.
 * The (app) folder name is in parentheses so it doesn't appear in URLs.
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className="lg:grid lg:grid-cols-[240px_1fr]">
      <Sidebar user={user} />
      <main id="main" className="min-w-0 px-4 py-6 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
