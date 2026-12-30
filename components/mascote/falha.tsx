"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { Mascote } from "./mascote";
import s from "./mascote.module.css";

/** Erros do servidor (5xx) trazem texto técnico; os demais já vêm escritos para a pessoa. */
function explicar(erro: unknown): string {
  if (erro instanceof ApiError && erro.status < 500) return erro.message;
  return "Tivemos um tropeço do nosso lado. Espere um instante e tente de novo.";
}

/** Visão de erro com a Folhinha, para quando uma tela não consegue carregar. */
export function FalhaAoCarregar({
  erro,
  onTentarDeNovo,
  className,
}: {
  erro?: unknown;
  onTentarDeNovo: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex min-h-96 items-center justify-center p-6", className)}>
      <div className={cn(s.entrada, "flex max-w-md flex-col items-center gap-3 text-center")}>
        <Mascote triste className="w-64 max-w-full" />
        <h2 className="text-lg font-semibold">Ops, algo deu errado</h2>
        <p className="text-sm text-muted">{explicar(erro)}</p>
        <Button className="mt-2" onClick={onTentarDeNovo}>
          <RotateCw className="h-4 w-4" />
          Tentar de novo
        </Button>
      </div>
    </div>
  );
}
