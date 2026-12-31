"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatTime } from "@/lib/utils";
import type { BloqueioAgenda, Profissional } from "@/lib/types";
import { responderPedidoBloqueio } from "@/services/schedule";

function quando(pedido: BloqueioAgenda) {
  const dia = new Date(pedido.inicio).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
  // Dia inteiro: de meia-noite à meia-noite seguinte.
  const diaInteiro =
    formatTime(pedido.inicio) === "00:00" &&
    formatTime(pedido.fim) === "00:00" &&
    pedido.inicio.slice(0, 10) !== pedido.fim.slice(0, 10);
  return diaInteiro ? `${dia}, o dia inteiro` : `${dia}, ${formatTime(pedido.inicio)} às ${formatTime(pedido.fim)}`;
}

/** Pedidos dos profissionais esperando resposta. */
export function PedidosBloqueio({
  pedidos,
  profissionais,
  onRespondido,
}: {
  pedidos: BloqueioAgenda[];
  profissionais: Profissional[];
  onRespondido: () => void;
}) {
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function responder(pedido: BloqueioAgenda, aprovar: boolean) {
    setErro(null);
    setEnviando(pedido.id);
    try {
      await responderPedidoBloqueio(pedido.id, aprovar, respostas[pedido.id]?.trim() || undefined);
      onRespondido();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível responder o pedido.");
    } finally {
      setEnviando(null);
    }
  }

  return (
    <section className="mb-6" aria-label="Pedidos de bloqueio">
      {erro && <p className="mb-3 text-sm text-danger">{erro}</p>}
      {pedidos.length > 0 && (
        <>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            Pedidos de bloqueio <Badge tone="warning">{pedidos.length}</Badge>
          </h2>
          <div className="space-y-3">
            {pedidos.map((pedido) => {
              const nome = profissionais.find((p) => p.id === pedido.profissionalId)?.nome ?? "Profissional";
              return (
                <Card key={pedido.id}>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {nome} · {quando(pedido)}
                      </p>
                      <p className="text-xs text-muted">{pedido.motivo} · sem clientes no período</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="min-w-52 flex-1">
                        <Input
                          aria-label={`Resposta para ${nome} (opcional)`}
                          placeholder="Resposta ao profissional (opcional)"
                          maxLength={300}
                          value={respostas[pedido.id] ?? ""}
                          onChange={(e) => setRespostas({ ...respostas, [pedido.id]: e.target.value })}
                        />
                      </div>
                      <Button variant="outline" disabled={enviando !== null} onClick={() => responder(pedido, false)}>
                        Recusar
                      </Button>
                      <Button disabled={enviando !== null} onClick={() => responder(pedido, true)}>
                        Aprovar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">
            Enquanto o pedido está pendente, o horário fica reservado. Se você recusar, ele volta a ficar livre.
          </p>
        </>
      )}
    </section>
  );
}
