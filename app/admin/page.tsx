"use client";

import { MessageCircle, MessagesSquare, Pencil, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Table, Tbody, Td, Th, Thead, Tr } from "@/components/ui/table";
import { formatarTelefone } from "@/lib/telefone";
import { formatDate } from "@/lib/utils";
import { listarInteressados, obterResumo, type Interessado, type Resumo } from "@/services/platform";
import { ConversaModal } from "./conversa-modal";
import { InteressadoModal } from "./interessado-modal";
import { Metas } from "./metas";
import { STATUS } from "./status";
import { Carregando } from "@/components/mascote/carregando";
import { FalhaAoCarregar } from "@/components/mascote/falha";

const telefoneLegivel = (telefone: string) =>
  telefone.startsWith("55") && telefone.length >= 12 ? formatarTelefone(telefone.slice(2)) : `+${telefone}`;

export default function InteressadosPage() {
  const [dados, setDados] = useState<{ interessados: Interessado[]; resumo: Resumo } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("");
  /** `undefined` = fechado; `null` = novo cadastro. */
  const [editando, setEditando] = useState<Interessado | null | undefined>(undefined);
  const [conversa, setConversa] = useState<Interessado | null>(null);

  const carregar = useCallback(async () => {
    try {
      // A lista vem primeiro: é ela que inclui quem falou com a Ana.
      const interessados = await listarInteressados();
      const resumo = await obterResumo();
      setDados({ interessados, resumo });
      setErro(null);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível carregar.");
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const termo = busca.trim().toLowerCase();
  const filtrados = (dados?.interessados ?? []).filter(
    (i) =>
      (!status || i.status === status) &&
      (!termo || [i.nome, i.negocio, i.cidade, i.telefone].some((v) => v.toLowerCase().includes(termo))),
  );

  return (
    <div>
      <PageHeader
        title="Interessados"
        description="Quem falou com a Ana no WhatsApp e quem você cadastrar"
        action={
          <Button onClick={() => setEditando(null)}>
            <Plus className="h-4 w-4" />
            Novo interessado
          </Button>
        }
      />

      {erro && dados && <p className="mb-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">{erro}</p>}

      {!dados ? (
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
        <>
          <Metas resumo={dados.resumo} />

          <div className="mb-3 flex flex-col gap-3 sm:flex-row">
            <Input
              className="sm:max-w-xs"
              placeholder="Buscar nome, negócio, cidade ou número"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            <Select className="sm:max-w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Todas as situações</option>
              {Object.entries(STATUS).map(([valor, { label }]) => (
                <option key={valor} value={valor}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              {filtrados.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted">Nenhum interessado por aqui ainda.</p>
              ) : (
                <Table>
                  <Thead>
                    <Tr>
                      <Th>Contato</Th>
                      <Th>Negócio</Th>
                      <Th>Cidade</Th>
                      <Th>Origem</Th>
                      <Th>Situação</Th>
                      <Th>Último contato</Th>
                      <Th>
                        <span className="sr-only">Ações</span>
                      </Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {filtrados.map((i) => (
                      <Tr key={i.id}>
                        <Td>
                          <p className="font-medium">{i.nome || "Sem nome"}</p>
                          <p className="text-muted">{telefoneLegivel(i.telefone)}</p>
                        </Td>
                        <Td>{i.negocio || "—"}</Td>
                        <Td>{i.cidade ? `${i.cidade}${i.uf ? `, ${i.uf}` : ""}` : "—"}</Td>
                        <Td>{i.origem === "WHATSAPP" ? "WhatsApp" : "Manual"}</Td>
                        <Td>
                          <Badge tone={STATUS[i.status].tone}>{STATUS[i.status].label}</Badge>
                        </Td>
                        <Td>{formatDate(i.ultimaConversaEm ?? i.criadoEm)}</Td>
                        <Td>
                          <div className="flex justify-end gap-1">
                            <a
                              href={`https://wa.me/${i.telefone}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Abrir no WhatsApp"
                              title="Abrir no WhatsApp"
                              className="rounded-md p-2 hover:bg-background"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </a>
                            {i.ultimaConversaEm && (
                              <button
                                onClick={() => setConversa(i)}
                                aria-label="Ver conversa com a Ana"
                                title="Ver conversa com a Ana"
                                className="cursor-pointer rounded-md p-2 hover:bg-background"
                              >
                                <MessagesSquare className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              onClick={() => setEditando(i)}
                              aria-label="Editar"
                              title="Editar"
                              className="cursor-pointer rounded-md p-2 hover:bg-background"
                            >
                              <Pencil className="h-4 w-4" />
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
        </>
      )}

      {editando !== undefined && (
        <InteressadoModal
          key={editando?.id ?? "novo"}
          interessado={editando}
          onClose={() => setEditando(undefined)}
          onSalvo={() => {
            setEditando(undefined);
            void carregar();
          }}
        />
      )}
      {conversa && <ConversaModal interessado={conversa} onClose={() => setConversa(null)} />}
    </div>
  );
}
