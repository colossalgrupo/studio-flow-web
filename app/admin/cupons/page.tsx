"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Table, Tbody, Td, Th, Thead, Tr } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import { excluirCupom, listarCupons, type Cupom } from "@/services/platform";
import { CupomModal } from "./cupom-modal";
import { Carregando } from "@/components/mascote/carregando";
import { FalhaAoCarregar } from "@/components/mascote/falha";

const desconto = (c: Cupom) => (c.tipo === "PERCENTUAL" ? `${c.valor.toLocaleString("pt-BR")}%` : formatCurrency(c.valor));
const duracao = (meses: number | null) => (meses === null ? "Todas" : meses === 1 ? "1 mensalidade" : `${meses} mensalidades`);

export default function CuponsPage() {
  const [cupons, setCupons] = useState<Cupom[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  /** `undefined` = fechado; `null` = novo cupom. */
  const [editando, setEditando] = useState<Cupom | null | undefined>(undefined);
  const [excluindo, setExcluindo] = useState<Cupom | null>(null);

  const carregar = useCallback(async () => {
    try {
      setCupons(await listarCupons());
      setErro(null);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível carregar.");
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function excluir(codigo: string) {
    setExcluindo(null);
    try {
      await excluirCupom(codigo);
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível excluir.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Cupons"
        description="Descontos na mensalidade que os estabelecimentos aplicam na tela do plano"
        action={
          <Button onClick={() => setEditando(null)}>
            <Plus className="h-4 w-4" />
            Novo cupom
          </Button>
        }
      />

      {erro && cupons && <p className="mb-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">{erro}</p>}

      {!cupons ? (
        erro ? (
          <FalhaAoCarregar
            onTentarDeNovo={() => {
              setErro(null);
              void carregar();
            }}
          />
        ) : (
          <Carregando />
        )
      ) : (
        <Card>
          <CardContent className="p-0">
            {cupons.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">Nenhum cupom criado ainda.</p>
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Código</Th>
                    <Th>Desconto</Th>
                    <Th>Vale para</Th>
                    <Th>Planos</Th>
                    <Th>Validade</Th>
                    <Th>Resgates</Th>
                    <Th>
                      <span className="sr-only">Ações</span>
                    </Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {cupons.map((c) => (
                    <Tr key={c.codigo}>
                      <Td>
                        <span className="font-mono font-medium">{c.codigo}</span>
                      </Td>
                      <Td>{desconto(c)}</Td>
                      <Td>
                        {duracao(c.meses)}
                        {c.somenteNovos && <span className="block text-xs text-muted">Só assinante novo</span>}
                      </Td>
                      <Td>{c.planos?.length ? c.planos.join(", ") : "Todos"}</Td>
                      <Td>
                        <span className="mr-2">{c.validade.split("-").reverse().join("/")}</span>
                        <Badge tone={c.vencido ? "danger" : "success"}>{c.vencido ? "Vencido" : "Ativo"}</Badge>
                      </Td>
                      <Td>{c.usos}</Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => setEditando(c)}
                            aria-label={`Editar ${c.codigo}`}
                            title="Editar"
                            className="cursor-pointer rounded-md p-2 hover:bg-background"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setExcluindo(c)}
                            aria-label={`Excluir ${c.codigo}`}
                            title="Excluir"
                            className="cursor-pointer rounded-md p-2 text-danger hover:bg-background"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {editando !== undefined && (
        <CupomModal
          key={editando?.codigo ?? "novo"}
          cupom={editando}
          onClose={() => setEditando(undefined)}
          onSalvo={() => {
            setEditando(undefined);
            void carregar();
          }}
        />
      )}

      {excluindo && (
        <Modal open onClose={() => setExcluindo(null)} title={`Excluir ${excluindo.codigo}?`}>
          <p className="text-sm text-muted">
            Ninguém mais poderá usar este código. Quem já resgatou mantém o desconto que recebeu.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setExcluindo(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => excluir(excluindo.codigo)}>
              Excluir
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
