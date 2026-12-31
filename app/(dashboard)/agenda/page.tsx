"use client";

import { Ban, Clock, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatTime } from "@/lib/utils";
import { statusAgendamentoLabel, statusAgendamentoTone } from "@/lib/status";
import type { Agendamento, BloqueioAgenda } from "@/lib/types";
import { listarHorariosExtras, removerHorarioExtra, type HorarioExtra } from "@/services/hours";
import { listarProfissionais } from "@/services/professionals";
import { listarAgendamentos, listarBloqueios, removerBloqueio } from "@/services/schedule";
import { listarServicos } from "@/services/services";
import { HorarioExtraModal } from "./horario-extra-modal";
import { NovoBloqueioModal } from "./novo-bloqueio-modal";
import { PedidosBloqueio } from "./pedidos-bloqueio";
import { Carregando } from "@/components/mascote/carregando";
import { FalhaAoCarregar } from "@/components/mascote/falha";
import { useCarregamento } from "@/lib/use-carregamento";

type ItemAgenda =
  | { tipo: "agendamento"; inicio: string; fim: string; dados: Agendamento }
  | { tipo: "bloqueio"; inicio: string; fim: string; dados: BloqueioAgenda }
  | { tipo: "extra"; inicio: string; fim: string; dados: HorarioExtra };

function buscar() {
  return Promise.all([listarProfissionais(), listarServicos(), listarAgendamentos(), listarBloqueios(), listarHorariosExtras()]);
}

export default function AgendaPage() {
  const { dados, carregando, falha, recarregar } = useCarregamento(buscar);
  const [extraAberto, setExtraAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [profissionalId, setProfissionalId] = useState<string>("todos");
  const [modalAberto, setModalAberto] = useState(false);

  async function remover(item: ItemAgenda) {
    const oque = item.tipo === "extra" ? "o horário extra" : "o bloqueio";
    if (!window.confirm(`Remover ${oque}?`)) return;
    setErro(null);
    try {
      await (item.tipo === "extra" ? removerHorarioExtra(item.dados.id) : removerBloqueio(item.dados.id));
      recarregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : `Não foi possível remover ${oque}.`);
    }
  }

  const porDia = useMemo(() => {
    if (!dados) return [];
    const [, , agendamentos, bloqueios, extras] = dados;
    const itens: ItemAgenda[] = [
      ...agendamentos
        .filter((a) => a.status !== "cancelado")
        .filter((a) => profissionalId === "todos" || a.profissionalId === profissionalId)
        .map((a): ItemAgenda => ({ tipo: "agendamento", inicio: a.inicio, fim: a.fim, dados: a })),
      // Pedido pendente fica no alto da página; recusado não bloqueia nada.
      ...bloqueios
        .filter((b) => (b.situacao ?? "APROVADO") === "APROVADO")
        .filter((b) => profissionalId === "todos" || b.profissionalId === profissionalId)
        .map((b): ItemAgenda => ({ tipo: "bloqueio", inicio: b.inicio, fim: b.fim, dados: b })),
      ...extras
        .filter((e) => profissionalId === "todos" || e.profissionalId === profissionalId)
        .map((e): ItemAgenda => ({ tipo: "extra", inicio: e.inicio, fim: e.fim, dados: e })),
    ].sort((a, b) => a.inicio.localeCompare(b.inicio));

    const grupos = new Map<string, ItemAgenda[]>();
    for (const item of itens) {
      const dia = item.inicio.slice(0, 10);
      grupos.set(dia, [...(grupos.get(dia) ?? []), item]);
    }
    return Array.from(grupos.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [dados, profissionalId]);

  if (carregando) return <Carregando className="h-96" />;
  if (falha || !dados) return <FalhaAoCarregar erro={falha} onTentarDeNovo={recarregar} />;
  const [profissionais, servicos, , bloqueios] = dados;
  const agora = new Date();
  const pedidos = bloqueios
    .filter((b) => b.situacao === "PENDENTE" && new Date(b.fim) > agora)
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  const nomeServico = (id: string) => servicos.find((s) => s.id === id)?.nome ?? "—";

  return (
    <div>
      <PageHeader
        title="Agenda"
        description="Agendamentos, bloqueios e horários extras por profissional"
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setExtraAberto(true)}>
              <Clock className="h-4 w-4" />
              Horário extra
            </Button>
            <Button onClick={() => setModalAberto(true)}>
              <Plus className="h-4 w-4" />
              Bloquear horário
            </Button>
          </div>
        }
      />

      <PedidosBloqueio pedidos={pedidos} profissionais={profissionais} onRespondido={recarregar} />

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => setProfissionalId("todos")}
          className={
            "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors " +
            (profissionalId === "todos"
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border bg-surface text-foreground hover:bg-background")
          }
        >
          Todos
        </button>
        {profissionais.map((p) => (
          <button
            key={p.id}
            onClick={() => setProfissionalId(p.id)}
            className={
              "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors " +
              (profissionalId === p.id
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border bg-surface text-foreground hover:bg-background")
            }
          >
            {p.nome}
          </button>
        ))}
      </div>

      {erro && <p className="mb-4 text-sm text-danger">{erro}</p>}

      <div className="space-y-6">
        {porDia.map(([dia, itens]) => (
          <Card key={dia}>
            <CardContent>
              <h3 className="mb-3 text-sm font-semibold capitalize text-muted">
                {new Date(`${dia}T00:00:00`).toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "2-digit",
                  month: "long",
                })}
              </h3>
              <div className="divide-y divide-border">
                {itens.map((item) => (
                  <div key={item.tipo + item.dados.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-20 shrink-0 text-sm font-medium">
                        {formatTime(item.inicio)}–{formatTime(item.fim)}
                      </div>
                      {item.tipo === "agendamento" ? (
                        <div>
                          <p className="text-sm font-medium">{item.dados.clienteNome}</p>
                          <p className="text-xs text-muted">
                            {nomeServico(item.dados.servicoId)} ·{" "}
                            {profissionais.find((p) => p.id === item.dados.profissionalId)?.nome}
                          </p>
                        </div>
                      ) : item.tipo === "extra" ? (
                        <div className="flex items-center gap-2 text-sm text-muted">
                          <Clock className="h-4 w-4" />
                          <span>
                            Horário extra · {profissionais.find((p) => p.id === item.dados.profissionalId)?.nome}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-sm text-muted">
                          <Ban className="h-4 w-4" />
                          <span>
                            Bloqueio · {item.dados.motivo} ·{" "}
                            {profissionais.find((p) => p.id === item.dados.profissionalId)?.nome}
                          </span>
                        </div>
                      )}
                    </div>
                    {item.tipo === "agendamento" ? (
                      <div className="flex items-center gap-3">
                        <span className="text-sm">{formatCurrency(item.dados.valor)}</span>
                        <Badge tone={statusAgendamentoTone(item.dados.status)}>
                          {statusAgendamentoLabel(item.dados.status)}
                        </Badge>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Badge tone={item.tipo === "extra" ? "accent" : "neutral"}>
                          {item.tipo === "extra" ? "Aberto" : "Bloqueado"}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Remover"
                          aria-label="Remover"
                          onClick={() => remover(item)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
        {porDia.length === 0 && (
          <div className="py-16 text-center text-muted">Nenhum item de agenda para este filtro.</div>
        )}
      </div>

      {extraAberto && (
        <HorarioExtraModal
          profissionais={profissionais}
          profissionalInicial={profissionalId === "todos" ? undefined : profissionalId}
          onClose={() => setExtraAberto(false)}
          onCriado={() => {
            setExtraAberto(false);
            recarregar();
          }}
        />
      )}
      <NovoBloqueioModal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        profissionais={profissionais}
        onCriado={() => {
          setModalAberto(false);
          recarregar();
        }}
      />
    </div>
  );
}
