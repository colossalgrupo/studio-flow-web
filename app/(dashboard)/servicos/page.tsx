"use client";

import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, Tbody, Td, Th, Thead, Tr } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import type { Servico } from "@/lib/types";
import { listarProfissionais } from "@/services/professionals";
import { listarServicos } from "@/services/services";
import { NovoServicoModal } from "./novo-servico-modal";
import { Carregando } from "@/components/mascote/carregando";
import { FalhaAoCarregar } from "@/components/mascote/falha";
import { useCarregamento } from "@/lib/use-carregamento";

function buscar() {
  return Promise.all([listarServicos(), listarProfissionais()]);
}

export default function ServicosPage() {
  const { dados, carregando, falha, recarregar } = useCarregamento(buscar);
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Servico | null>(null);

  if (carregando) return <Carregando className="h-96" />;
  if (falha || !dados) return <FalhaAoCarregar erro={falha} onTentarDeNovo={recarregar} />;
  const [servicos, profissionais] = dados;

  const nomesProfissionais = (ids: string[]) =>
    ids.map((id) => profissionais.find((p) => p.id === id)?.nome).filter(Boolean) as string[];

  return (
    <div>
      <PageHeader
        title="Catálogo de serviços"
        description="Duração, preço-base e profissionais vinculados"
        action={
          <Button
            onClick={() => {
              setEditando(null);
              setModalAberto(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Novo serviço
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0">
          <Table>
            <Thead>
              <Tr>
                <Th>Serviço</Th>
                <Th>Categoria</Th>
                <Th>Duração</Th>
                <Th>Preço-base</Th>
                <Th>Profissionais</Th>
                <Th>Status</Th>
                <Th>Ações</Th>
              </Tr>
            </Thead>
            <Tbody>
              {servicos.map((s) => (
                <Tr key={s.id}>
                  <Td className="font-medium">{s.nome}</Td>
                  <Td>
                    <Badge tone="rose">{s.categoria}</Badge>
                  </Td>
                  <Td>{s.duracaoMinutos} min</Td>
                  <Td>{formatCurrency(s.precoBase)}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {nomesProfissionais(s.profissionaisIds).map((n) => (
                        <Badge key={n} tone="accent">
                          {n}
                        </Badge>
                      ))}
                      {nomesProfissionais(s.profissionaisIds).length === 0 && (
                        <span className="text-muted">—</span>
                      )}
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={s.ativo ? "success" : "neutral"}>{s.ativo ? "Ativo" : "Inativo"}</Badge>
                  </Td>
                  <Td>
                    <Button
                      variant="outline"
                      title="Editar"
                      aria-label={`Editar ${s.nome}`}
                      onClick={() => {
                        setEditando(s);
                        setModalAberto(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </CardContent>
      </Card>

      <NovoServicoModal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        profissionais={profissionais}
        servico={editando}
        onCriado={() => {
          setModalAberto(false);
          recarregar();
        }}
      />
    </div>
  );
}
