"use client";

import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { descreverEstabelecimentos } from "@/lib/planos";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";
import type { PlanoId } from "@/lib/types";
import { listarPlanos, obterPlanoAtual, trocarPlano } from "@/services/plans";
import { obterAssinatura, type Assinatura } from "@/services/subscription";
import { AssinaturaCard } from "./assinatura-card";
import { Carregando } from "@/components/mascote/carregando";
import { FalhaAoCarregar } from "@/components/mascote/falha";
import { useCarregamento } from "@/lib/use-carregamento";

function buscar() {
  return Promise.all([listarPlanos(), obterPlanoAtual(), obterAssinatura()]);
}

export default function PlanoPage() {
  const { dados, setDados, carregando, falha, recarregar } = useCarregamento(buscar);
  const [trocando, setTrocando] = useState<PlanoId | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [planos, planoAtual, assinatura] = dados ?? [[], null, null];
  const setAssinatura = (nova: Assinatura | null) => setDados((d) => d && [d[0], d[1], nova]);

  async function onTrocarPlano(id: PlanoId) {
    setTrocando(id);
    setErro(null);
    try {
      const novo = await trocarPlano(id);
      // Recarrega para o menu mostrar o que o novo plano permite.
      if (novo.limiteEstabelecimentos !== planoAtual?.limiteEstabelecimentos) window.location.reload();
      const minha = await obterAssinatura();
      setDados((d) => d && [d[0], novo, minha]);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível trocar de plano.");
    }
    setTrocando(null);
  }

  if (carregando) return <Carregando className="h-96" />;
  if (falha || !planoAtual) return <FalhaAoCarregar erro={falha} onTentarDeNovo={recarregar} />;

  // Quem tem pagamento a resolver vê a assinatura no topo; quem está em dia vê primeiro o plano.
  const precisaPagar = Boolean(
    assinatura && (assinatura.bloqueada || !(assinatura.pixAutorizado || assinatura.cartaoCadastrado)),
  );
  const cartaoDaAssinatura = assinatura?.cobrancaAtiva && (
    <AssinaturaCard assinatura={assinatura} onMudar={setAssinatura} />
  );

  return (
    <div>
      <PageHeader title="Plano de assinatura" description="Compare e troque de plano quando quiser" />

      {assinatura?.fundador && assinatura.status === "EM_TESTE" && assinatura.fimTeste && (
        <p className="mb-4 rounded-lg bg-accent/10 p-3 text-sm text-foreground">
          Você é um dos estabelecimentos fundadores: sem mensalidade até{" "}
          {assinatura.fimTeste.split("-").reverse().join("/")}. A taxa por agendamento pago continua valendo.
        </p>
      )}

      {precisaPagar && cartaoDaAssinatura}

      <Card className="mb-6 border-accent/40">
        <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-muted">Seu plano atual</p>
            <div className="mt-1 flex items-center gap-2">
              <h2 className="text-xl font-semibold">{planoAtual.nome}</h2>
              {!assinatura?.cobrancaAtiva && <Badge tone="accent">Ativo</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted">
              {formatCurrency(planoAtual.precoMensal)}/mês · taxa da plataforma de{" "}
              {formatPercent(planoAtual.taxaPlataforma)} ·{" "}
              {planoAtual.limiteProfissionais ? `até ${planoAtual.limiteProfissionais} profissionais` : "profissionais ilimitados"}
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {planoAtual.beneficios.map((b) => (
                <li key={b} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 shrink-0 text-accent" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {erro && (
        <p role="alert" className="mb-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">
          {erro}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {planos.map((plano) => {
          const atual = plano.id === planoAtual.id;
          return (
            <Card
              key={plano.id}
              className={cn(
                "relative flex flex-col",
                plano.destaque && !atual && "border-gold ring-1 ring-gold",
                atual && "border-accent ring-1 ring-accent",
              )}
            >
              {plano.destaque && (
                <span className="absolute -top-3 left-5 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-gold-foreground">
                  Mais popular
                </span>
              )}
              <CardContent className="flex flex-1 flex-col">
                <h3 className="text-lg font-semibold">{plano.nome}</h3>
                <p className="mt-2 text-3xl font-semibold tracking-tight">
                  {formatCurrency(plano.precoMensal)}
                  <span className="text-sm font-normal text-muted">/mês</span>
                </p>
                <p className="mt-1 text-sm text-muted">
                  Taxa da plataforma: <span className="font-medium text-foreground">{formatPercent(plano.taxaPlataforma)}</span>
                </p>
                <p className="text-sm text-muted">
                  {plano.limiteProfissionais ? `Até ${plano.limiteProfissionais} profissionais por estabelecimento` : "Profissionais ilimitados"}
                </p>
                <p className="text-sm text-muted">{descreverEstabelecimentos(plano.limiteEstabelecimentos)}</p>

                <ul className="mt-4 flex-1 space-y-2">
                  {plano.beneficios.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="mt-6 w-full"
                  variant={atual ? "outline" : plano.destaque ? "secondary" : "primary"}
                  disabled={atual || trocando === plano.id}
                  onClick={() => onTrocarPlano(plano.id)}
                >
                  {trocando === plano.id && <Loader2 className="h-4 w-4 animate-spin" />}
                  {atual ? "Plano atual" : "Trocar para este plano"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!precisaPagar && <div className="mt-6">{cartaoDaAssinatura}</div>}
    </div>
  );
}
