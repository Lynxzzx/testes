"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CreditCard,
  FileText,
  Kanban,
  Plus,
  Settings,
  ShieldCheck,
  Tag,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV = [
  { href: "/dashboard/propostas/nova", label: "Criar proposta", icon: Plus, exact: true },
  { href: "/dashboard", label: "Propostas enviadas", icon: FileText, exact: true },
  { href: "/dashboard/servicos", label: "Meus serviços", icon: Tag },
  { href: "/dashboard/crm", label: "Funil de vendas", icon: Kanban },
  { href: "/dashboard/configuracoes", label: "Conta e marca", icon: Settings },
  { href: "/dashboard/plano", label: "Plano", icon: CreditCard },
];

export const MOBILE_BOTTOM_NAV = [
  { href: "/dashboard/propostas/nova", label: "Criar", icon: Plus, exact: true },
  { href: "/dashboard", label: "Enviadas", icon: FileText, exact: true },
  { href: "/dashboard/servicos", label: "Serviços", icon: Tag },
  { href: "/dashboard/configuracoes", label: "Conta", icon: User },
];

function checkActive(pathname: string, href: string, exact?: boolean) {
  if (href === "/dashboard" && exact) {
    return (
      pathname === "/dashboard" ||
      (pathname.startsWith("/dashboard/propostas/") && pathname !== "/dashboard/propostas/nova")
    );
  }
  if (!exact) return pathname.startsWith(href);
  return pathname === href;
}

export function SidebarNav({
  orientation = "vertical",
  isAdmin = false,
}: {
  orientation?: "vertical" | "horizontal";
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const items = isAdmin
    ? [...NAV, { href: "/dashboard/admin", label: "Painel Admin", icon: ShieldCheck, exact: false }]
    : NAV;

  return (
    <nav className={cn(orientation === "vertical" ? "flex flex-col gap-1" : "flex gap-1 overflow-x-auto")}>
      {items.map((item) => {
        const active = checkActive(pathname, item.href, item.exact);
        const isAdminLink = item.href === "/dashboard/admin";
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              active && "bg-brand/10 font-semibold text-brand hover:bg-brand/15 hover:text-brand",
              isAdminLink && !active && "text-brand hover:text-brand"
            )}
          >
            <item.icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-background/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      {MOBILE_BOTTOM_NAV.map((item) => {
        const active = checkActive(pathname, item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex min-h-[52px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors",
              active ? "text-brand" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full transition-colors",
                active && "bg-brand/10"
              )}
            >
              <item.icon className="size-4" />
            </span>
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
