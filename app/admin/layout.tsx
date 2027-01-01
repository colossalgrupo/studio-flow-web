"use client";

import Image from "next/image";
import { LogOut, Smartphone, TicketPercent, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth/context";
import { cn } from "@/lib/utils";
import { TelaCarregando } from "@/components/mascote/carregando";

/** Áreas do painel da plataforma. Novas seções entram aqui. */
const SECOES = [
  { href: "/admin", label: "Interessados", icon: Users },
  { href: "/admin/testadores", label: "Testadores", icon: Smartphone },
  { href: "/admin/cupons", label: "Cupons", icon: TicketPercent },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { usuario, carregando, autenticado, sair } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Só organiza a navegação: quem protege os dados é a API, que exige o perfil ADMIN.
  useEffect(() => {
    if (carregando) return;
    if (!autenticado) router.replace("/login");
    else if (!usuario?.admin) router.replace("/dashboard");
  }, [carregando, autenticado, usuario, router]);

  if (carregando || !usuario?.admin) {
    return (
      <TelaCarregando />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border bg-surface px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <Image src="/brand/mark.svg" alt="" width={38} height={32} />
          <span className="font-semibold tracking-tight">Gestão da plataforma</span>
        </div>
        <nav className="flex gap-1">
          {SECOES.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                pathname === href ? "bg-accent text-accent-foreground" : "hover:bg-background",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:block">{usuario.email}</span>
          <ThemeToggle />
          <button
            aria-label="Sair"
            onClick={() => sair().then(() => router.replace("/login"))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-background"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>
      <main className="p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
