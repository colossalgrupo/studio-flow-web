"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Select } from "@/components/ui/input";
import { definirEstabelecimentoAtivo, getEstabelecimentoAtivo } from "@/lib/auth/storage";
import type { Estabelecimento } from "@/lib/types";
import { listarMeusEstabelecimentos } from "@/services/establishment";
import { obterPlanoAtual } from "@/services/plans";

/** Escolhe qual estabelecimento gerenciar e leva ao cadastro de outro, se o plano permitir. */
export function EstabelecimentoSwitcher() {
  const [lista, setLista] = useState<Estabelecimento[]>([]);
  const [podeAdicionar, setPodeAdicionar] = useState(false);

  useEffect(() => {
    let cancelado = false;
    Promise.all([listarMeusEstabelecimentos(), obterPlanoAtual()])
      .then(([estabelecimentos, plano]) => {
        if (cancelado) return;
        setLista(estabelecimentos);
        const limite = plano.limiteEstabelecimentos;
        setPodeAdicionar(estabelecimentos.length > 0 && (limite === null || estabelecimentos.length < limite));
      })
      // Com o acesso pausado o plano não carrega; o menu segue sem o seletor.
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, []);

  if (lista.length < 2 && !podeAdicionar) return null;

  return (
    <div className="space-y-2 px-3 pt-3">
      {lista.length > 1 && (
        <Select
          aria-label="Estabelecimento"
          value={getEstabelecimentoAtivo() ?? lista[0].id}
          onChange={(e) => {
            definirEstabelecimentoAtivo(e.target.value);
            // Recarrega para todas as telas buscarem os dados do escolhido.
            window.location.assign("/dashboard");
          }}
        >
          {lista.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </Select>
      )}
      {podeAdicionar && (
        <Link href="/onboarding?novo=1" className="flex items-center gap-2 px-1 text-sm font-medium text-accent">
          <Plus className="h-4 w-4" />
          Adicionar estabelecimento
        </Link>
      )}
    </div>
  );
}
