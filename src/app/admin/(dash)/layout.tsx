import { requireAdmin } from "@/server/auth/admin";
import { logout } from "../login/actions";

export default async function DashboardLayout({
  children,
}: LayoutProps<"/admin">) {
  const { claims } = await requireAdmin();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-neutral-800 px-6 py-3">
        <span className="font-semibold">KazeOS Admin</span>
        <form action={logout} className="flex items-center gap-3 text-sm">
          <span className="text-neutral-400">{String(claims.email ?? "")}</span>
          <button type="submit" className="underline">
            Sign out
          </button>
        </form>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
