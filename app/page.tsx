"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth/context";

export default function Home() {
  const { usuario, autenticado, carregando } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (carregando) return;
    router.replace(!autenticado ? "/login" : usuario?.admin ? "/admin" : "/dashboard");
  }, [carregando, autenticado, usuario, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-muted">
      Carregando…
    </div>
  );
}
