import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { SettingsForm } from "@/components/settings/settings-form";
import { toCompanyValues } from "@/lib/company";
import { getCurrentUser } from "@/lib/current-user";
import type { Tone } from "@/lib/plans";
import { deriveBrandSlug } from "@/lib/slug";

export const metadata: Metadata = { title: "Conta e marca" };

export default async function SettingsPage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title="Conta e marca"
        description="Tudo opcional: coloque sua logo, cor e dados da empresa quando quiser."
      />
      <SettingsForm
        initialName={user.name || ""}
        email={user.email}
        initialBrandSlug={
          user.brandSlug || deriveBrandSlug(user.company?.name, user.name, user.email)
        }
        initialCompany={toCompanyValues(user.company)}
        initialLogo={user.company?.logo ?? ""}
        initialBrandColor={user.company?.brandColor || "#4f46e5"}
        initialTone={(user.preferences?.tone as Tone) ?? "consultivo"}
      />
    </div>
  );
}
