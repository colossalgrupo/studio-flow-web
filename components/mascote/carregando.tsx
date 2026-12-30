"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Mascote } from "./mascote";
import s from "./mascote.module.css";

const FRASES = ["Abrindo o seu painel…", "Arrumando a agenda…", "Afiando as tesouras…", "Quase lá…"];

/** Carregamento de tela inteira: a Folhinha com o cenário e frases que se revezam. */
export function TelaCarregando() {
  const [frase, setFrase] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setFrase((atual) => (atual + 1) % FRASES.length), 1800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div role="status" className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className={cn(s.entrada, "flex flex-col items-center gap-3")}>
        <Mascote className="w-72 max-w-full" />
        <p key={frase} aria-hidden="true" className={cn(s.entrada, "text-sm font-medium text-muted")}>
          {FRASES[frase]}
        </p>
        <span className="sr-only">Carregando painel</span>
      </div>
    </div>
  );
}

/** Carregamento dentro de uma página: só a mascote, pequena. */
export function Carregando({ className }: { className?: string }) {
  return (
    <div role="status" className={cn("flex h-40 items-center justify-center", className)}>
      <Mascote comCenario={false} className={cn(s.entrada, "h-24 w-auto")} />
      <span className="sr-only">Carregando</span>
    </div>
  );
}
