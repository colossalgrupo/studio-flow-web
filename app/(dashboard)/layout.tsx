"use client";

import Image from "next/image";
import { LogOut, Menu, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { DashboardNav } from "@/components/dashboard-nav";
import { EstabelecimentoSwitcher } from "@/components/estabelecimento-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth/context";
import { obterAssinatura } from "@/services/subscription";
import { Carregando, TelaCarregando } from "@/components/mascote/carregando";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { usuario, carregando, autenticado, sair } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuAberto, setMenuAberto] = useState(false);
  const [acessoConferido, setAcessoConferido] = useState(false);

  useEffect(() => {
    if (!carregando && !autenticado) {
      router.replace("/login");
      return;
    }
    if (!carregando && usuario?.admin) {
      router.replace("/admin");
      return;
    }
    if (!carregando && usuario && !usuario.negocio) {
      router.replace("/onboarding");
    }
  }, [carregando, autenticado, usuario, router]);

  // Com o acesso pausado, só a página do plano funciona.
  const temNegocio = Boolean(usuario?.negocio);
  useEffect(() => {
    if (!temNegocio || pathname === "/plano") return;
    let cancelado = false;
    obterAssinatura().then((assinatura) => {
      if (cancelado) return;
      if (assinatura?.bloqueada) router.replace("/plano");
      else setAcessoConferido(true);
    });
    return () => {
      cancelado = true;
    };
  }, [temNegocio, pathname, router]);

  if (carregando || !autenticado || !usuario || !usuario.negocio) {
    return (
      <TelaCarregando />
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar - desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <BrandHeader negocio={usuario.negocio} />
        <EstabelecimentoSwitcher />
        <DashboardNav />
      </aside>

      {/* Sidebar - mobile */}
      {menuAberto && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            aria-label="Fechar menu"
            className="fixed inset-0 bg-black/40"
            onClick={() => setMenuAberto(false)}
          />
          <aside className="relative flex w-64 flex-col border-r border-border bg-surface">
            <div className="flex items-center justify-between p-4">
              <BrandHeader negocio={usuario.negocio} compact />
              <button onClick={() => setMenuAberto(false)} aria-label="Fechar menu" className="p-1 text-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <EstabelecimentoSwitcher />
            <DashboardNav onNavigate={() => setMenuAberto(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
          <button
            aria-label="Abrir menu"
            className="p-1 text-foreground lg:hidden"
            onClick={() => setMenuAberto(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden items-center gap-2 sm:flex">
              <Avatar nome={usuario.nome} size={32} />
              <div className="text-sm">
                <p className="font-medium leading-tight">{usuario.nome}</p>
                <p className="leading-tight text-muted">{usuario.email}</p>
              </div>
            </div>
            <button
              aria-label="Sair"
              onClick={() => sair().then(() => router.replace("/login"))}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground hover:bg-background"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {acessoConferido || pathname === "/plano" ? children : <Carregando className="h-96" />}
        </main>
      </div>
    </div>
  );
}

function BrandHeader({ negocio, compact = false }: { negocio: string; compact?: boolean }) {
  return (
    <div className={compact ? "" : "p-5"}>
      <div className="flex items-center gap-2">
        <Image src="/brand/mark.svg" alt="" width={38} height={32} />
        <span className="text-lg font-semibold tracking-tight">Studio Schedulle</span>
      </div>
      <p className="mt-1 truncate text-xs text-muted">{negocio}</p>
    </div>
  );
}
