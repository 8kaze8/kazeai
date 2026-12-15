import { requireAdmin } from "@/server/auth/admin";

export default async function AdminHome() {
  await requireAdmin();
  return (
    <p className="text-neutral-400">
      Content editors arrive in P8. Schema and data land in P2.
    </p>
  );
}
