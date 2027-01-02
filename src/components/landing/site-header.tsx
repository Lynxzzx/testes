"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/demo", label: "Testar como cliente" },
  { href: "/#exemplos", label: "Exemplos" },
  { href: "/#precos", label: "Preços" },
  { href: "/#faq", label: "FAQ" },
  { href: "/originals", label: "Originals" },
];

export function SiteHeader({ loggedIn }: { loggedIn: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-5 text-sm text-muted-foreground lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="transition-colors hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {loggedIn ? (
            <Button asChild size="sm" variant="brand" className="min-h-10 sm:min-h-9">
              <Link href="/dashboard/propostas/nova">Criar proposta</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden min-h-9 sm:inline-flex">
                <Link href="/login">Entrar</Link>
              </Button>
              <Button asChild size="sm" variant="brand" className="min-h-10 sm:min-h-9">
                <Link href="/cadastro">Começar grátis</Link>
              </Button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuOpen}
            className="inline-flex size-11 items-center justify-center rounded-lg border text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Menu mobile acessível */}
      {menuOpen && (
        <nav
          aria-label="Menu mobile"
          className="border-t bg-background px-4 py-3 shadow-lg lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-foreground hover:bg-muted"
              >
                {l.label}
              </Link>
            ))}
            {!loggedIn && (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"
              >
                Entrar na minha conta
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
