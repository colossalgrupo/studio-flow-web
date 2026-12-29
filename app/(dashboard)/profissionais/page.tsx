"use client";

import { Ban, Clock, Eye, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/avatar";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, Tbody, Td, Th, Thead, Tr } from "@/components/ui/table";
import { statusProfissionalLabel, statusProfissionalTone } from "@/lib/status";
import type { Profissional } from "@/lib/types";
import { listarProfissionais } from "@/services/professionals";
import { HorarioExtraModal } from "../agenda/horario-extra-modal";
import { NovoBloqueioModal } from "../agenda/novo-bloqueio-modal";
import { ExcluirProfissionalModal } from "./excluir-profissional-modal";
import { ProfissionalDetalhesModal } from "./profissional-detalhes-modal";
import { ProfissionalFormModal } from "./profissional-form-modal";

type Acao =
  | { tipo: "novo" }
  | { tipo: "ver" | "editar" | "excluir" | "extra" | "bloquear"; profissional: Profissional };

export default function ProfissionaisPage() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [acao, setAcao] = useState<Acao | null>(null);

  function carregar() {
    setCarregando(true);
    listarProfissionais().then((data) => {
      setProfissionais(data);
      setCarregando(false);
    });
  }

  useEffect(carregar, []);

  // Referência estável: o modal de bloqueio reinicia o formulário quando a lista muda.
  const bloqueioDe = useMemo(() => (acao?.tipo === "bloquear" ? [acao.profissional] : []), [acao]);

  const filtrados = useMemo(
    () =>
      profissionais.filter(
        (p) =>
          p.nome.toLowerCase().includes(busca.toLowerCase()) ||
          p.especialidades.some((e) => e.toLowerCase().includes(busca.toLowerCase())),
      ),
    [profissionais, busca],
  );

  return (
    <div>
      <PageHeader
        title="Profissionais"
        description="Cadastro, especialidades, repasse e comissão da sua equipe"
        action={
          <Button onClick={() => setAcao({ tipo: "novo" })}>
            <Plus className="h-4 w-4" />
            Novo profissional
          </Button>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Buscar por nome ou especialidade"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {carregando ? (
            <div className="flex h-40 items-center justify-center text-muted">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : (
            <Table>
              <Thead>
                <Tr>
                  <Th>Profissional</Th>
                  <Th>Especialidades</Th>
                  <Th>Repasse</Th>
                  <Th>Chave Pix</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Ações</Th>
                </Tr>
              </Thead>
              <Tbody>
                {filtrados.map((p) => (
                  <Tr key={p.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar nome={p.nome} cor={p.avatarCor} />
                        <div>
                          <p className="font-medium">{p.nome}</p>
                          <p className="text-xs text-muted">{p.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {p.especialidades.slice(0, 2).map((e) => (
                          <Badge key={e} tone="accent">
                            {e}
                          </Badge>
                        ))}
                        {p.especialidades.length > 2 && (
                          <Badge tone="neutral">+{p.especialidades.length - 2}</Badge>
                        )}
                      </div>
                    </Td>
                    <Td className="capitalize">{p.periodicidadeRepasse}</Td>
                    <Td className="text-muted">{p.dadosBancariosProtegidos ? "Protegida" : p.contaBancaria.chavePix}</Td>
                    <Td>
                      <Badge tone={statusProfissionalTone(p.status)}>
                        {statusProfissionalLabel(p.status)}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Ver dados"
                          aria-label={`Ver dados de ${p.nome}`}
                          onClick={() => setAcao({ tipo: "ver", profissional: p })}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Editar"
                          aria-label={`Editar ${p.nome}`}
                          onClick={() => setAcao({ tipo: "editar", profissional: p })}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Horário extra"
                          aria-label={`Adicionar horário extra para ${p.nome}`}
                          onClick={() => setAcao({ tipo: "extra", profissional: p })}
                        >
                          <Clock className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Bloquear horário"
                          aria-label={`Bloquear horário de ${p.nome}`}
                          onClick={() => setAcao({ tipo: "bloquear", profissional: p })}
                        >
                          <Ban className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Excluir"
                          aria-label={`Excluir ${p.nome}`}
                          className="text-danger"
                          onClick={() => setAcao({ tipo: "excluir", profissional: p })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                ))}
                {filtrados.length === 0 && (
                  <Tr>
                    <Td colSpan={6} className="py-10 text-center text-muted">
                      Nenhum profissional encontrado.
                    </Td>
                  </Tr>
                )}
              </Tbody>
            </Table>
          )}
        </CardContent>
      </Card>

      {(acao?.tipo === "novo" || acao?.tipo === "editar") && (
        <ProfissionalFormModal
          profissional={acao.tipo === "editar" ? acao.profissional : undefined}
          onClose={() => setAcao(null)}
          onSalvo={() => {
            setAcao(null);
            carregar();
          }}
        />
      )}
      {acao?.tipo === "extra" && (
        <HorarioExtraModal
          profissionais={[acao.profissional]}
          onClose={() => setAcao(null)}
          onCriado={() => setAcao(null)}
        />
      )}
      {acao?.tipo === "bloquear" && (
        <NovoBloqueioModal
          open
          profissionais={bloqueioDe}
          onClose={() => setAcao(null)}
          onCriado={() => setAcao(null)}
        />
      )}
      {acao?.tipo === "ver" && (
        <ProfissionalDetalhesModal
          profissional={acao.profissional}
          onClose={() => setAcao(null)}
          onEditar={() => setAcao({ tipo: "editar", profissional: acao.profissional })}
        />
      )}
      {acao?.tipo === "excluir" && (
        <ExcluirProfissionalModal
          profissional={acao.profissional}
          onClose={() => setAcao(null)}
          onExcluido={() => {
            setAcao(null);
            carregar();
          }}
        />
      )}
    </div>
  );
}
