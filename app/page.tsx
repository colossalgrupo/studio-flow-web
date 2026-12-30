"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth/context";
import { TelaCarregando } from "@/components/mascote/carregando";

export default function Home() {
  const { usuario, autenticado, carregando } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (carregando) return;
    router.replace(!autenticado ? "/login" : usuario?.admin ? "/admin" : "/dashboard");
  }, [carregando, autenticado, usuario, router]);

  return <TelaCarregando />;
}
