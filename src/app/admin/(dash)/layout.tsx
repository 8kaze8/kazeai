import { AdminNav } from "@/features/admin/ui/AdminNav";
import { buttonClass } from "@/features/admin/ui/primitives";
import { AdminProviders } from "@/features/admin/ui/providers";
import { requireAdmin } from "@/server/auth/admin";
import { adminBase } from "@/features/admin/server/base";
import { logout } from "../login/actions";

export default async function DashboardLayout({
  children,
}: LayoutProps<"/admin">) {
  const { claims } = await requireAdmin();
  // "" on the admin host (admin.kazeai.dev/quests), "/admin" elsewhere.
  const base = await adminBase();
  const email = typeof claims.email === "string" ? claims.email : "";
  return (
    <AdminProviders base={base}>
      <div className="flex min-h-dvh flex-col bg-bg text-ink">
        <a
          href="#admin-main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-accent focus:px-3 focus:py-1 focus:text-accent-ink"
        >
          Skip to content
        </a>
        <header className="flex items-center justify-between gap-3 border-b border-line bg-surface px-3 py-2 md:px-4">
          <span className="text-sm font-bold tracking-[0.1em] text-accent">
            KAZEOS ADMIN
          </span>
          <form action={logout} className="flex min-w-0 items-center gap-3">
            <span className="hidden truncate text-xs text-muted sm:inline">
              {email}
            </span>
            <button type="submit" className={buttonClass("ghost", true)}>
              Sign out
            </button>
          </form>
        </header>
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <aside className="border-b border-line bg-surface md:w-52 md:shrink-0 md:border-r md:border-b-0">
            <AdminNav />
          </aside>
          <main
            id="admin-main"
            className="min-w-0 flex-1 px-3 py-4 md:px-6 md:py-6"
          >
            <div className="mx-auto max-w-[96rem]">{children}</div>
          </main>
        </div>
      </div>
    </AdminProviders>
  );
}
