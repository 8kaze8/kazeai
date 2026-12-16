import type { Metadata } from "next";
import { getProfile } from "@/features/admin/server/queries";
import { ProfileEditor } from "@/features/admin/ui/editors/profile";
import { PageHeader } from "@/features/admin/ui/primitives";
import { env } from "@/lib/env";
import { requireAdmin } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { supabase } = await requireAdmin();
  const profile = await getProfile(supabase);
  return (
    <>
      <PageHeader
        title="Profile"
        description="Who Kaze is: name, role, motto and the Desk's intro, per language."
      />
      <ProfileEditor
        base={profile.base}
        translations={profile.translations}
        siteUrl={env.NEXT_PUBLIC_SITE_URL}
      />
    </>
  );
}
