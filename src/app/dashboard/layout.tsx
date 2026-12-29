import Link from "next/link";
import { Logo } from "@/components/logo";
import { MobileBottomNav, SidebarNav } from "@/components/dashboard/sidebar-nav";
import { SupportWidget } from "@/components/dashboard/support-widget";
import { UsageMeter } from "@/components/dashboard/usage-meter";
import { UserMenu } from "@/components/dashboard/user-menu";
import { isUserAdmin } from "@/lib/admin";
import { getCurrentUser } from "@/lib/current-user";
import { getUsage } from "@/lib/usage";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const usage = getUsage(user);
  const admin = isUserAdmin(user);

  return (
    <div className="min-h-dvh bg-muted/30 lg:grid lg:grid-cols-[248px_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-background p-3 lg:flex">
        <div className="px-2 py-2">
          <Logo href="/dashboard/propostas/nova" />
        </div>
        <div className="mt-6 flex-1">
          <SidebarNav isAdmin={admin} />
        </div>
        <UsageMeter plan={usage.plan} used={usage.used} limit={usage.limit} className="mb-3" />
        <UserMenu name={user.name} email={user.email} image={user.image ?? undefined} />
      </aside>

      {/* Topbar enxuta (mobile) */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          <Logo href="/dashboard/propostas/nova" />
          <div className="flex items-center gap-2">
            {usage.plan === "free" && usage.limit !== null && (
              <Link
                href="/dashboard/plano"
                className="inline-flex shrink-0 items-center rounded-full border border-brand/25 bg-brand/5 px-2.5 py-1 text-[11px] font-medium text-brand"
              >
                {usage.used}/{usage.limit} grátis
              </Link>
            )}
            <div className="w-36 sm:w-44">
              <UserMenu name={user.name} email={user.email} image={user.image ?? undefined} />
            </div>
          </div>
        </div>
      </header>

      <main className="min-w-0 pb-28 lg:pb-12">{children}</main>
      <MobileBottomNav />
      <SupportWidget userEmail={user.email} />
    </div>
  );
}
