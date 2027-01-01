"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Carregando } from "@/components/mascote/carregando";
import { FalhaAoCarregar } from "@/components/mascote/falha";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Table, Tbody, Td, Th, Thead, Tr } from "@/components/ui/table";
import { telefoneLegivel } from "@/lib/telefone";
import { formatDate } from "@/lib/utils";
import { listarTestadores, marcarConvite, type Testador, type TipoTestador } from "@/services/platform";

const TIPOS: Record<TipoTestador, string> = {
  CLIENTE: "Cliente",
  PROFISSIONAL: "Profissional",
  AMBOS: "Cliente e profissional",
};

const mensagemDe = (err: unknown, padrao: string) => (err instanceof Error ? err.message : padrao);

export default function TestadoresPage() {
  const [testadores, setTestadores] = useState<Testador[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  /** "" = todos; senão, quem vai testar aquele app. */
  const [app, setApp] = useState<"" | "CLIENTE" | "PROFISSIONAL">("");
  const [copiado, setCopiado] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setTestadores(await listarTestadores());
      setErro(null);
    } catch (err) {
      setErro(mensagemDe(err, "Não foi possível carregar."));
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const termo = busca.trim().toLowerCase();
  const filtrados = (testadores ?? []).filter(
    (t) =>
      (!app || t.tipo === app || t.tipo === "AMBOS") &&
      (!termo || [t.nome, t.email, t.telefone].some((v) => v.toLowerCase().includes(termo))),
  );
  const total = (tipo: TipoTestador) =>
    (testadores ?? []).filter((t) => t.tipo === tipo || t.tipo === "AMBOS").length;

  async function alternarConvite(testador: Testador) {
    try {
      const salvo = await marcarConvite(testador.id, !testador.convidado);
      setTestadores((atuais) => atuais?.map((t) => (t.id === salvo.id ? salvo : t)) ?? null);
      setErro(null);
    } catch (err) {
      setErro(mensagemDe(err, "Não foi possível salvar."));
    }
  }

  /** Lista separada por vírgulas, como o campo de testadores da Google Play aceita. */
  async function copiarEmails() {
    try {
      await navigator.clipboard.writeText(filtrados.map((t) => t.email).join(", "));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setErro("O navegador não deixou copiar. Selecione os e-mails na tabela.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Testadores"
        description="Quem pediu à Ana para testar os apps"
        action={
          <Button onClick={copiarEmails} disabled={filtrados.length === 0}>
            {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiado ? "Copiado" : "Copiar e-mails"}
          </Button>
        }
      />

      {erro && testadores && <p className="mb-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">{erro}</p>}

      {!testadores ? (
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
          <p className="mb-3 text-sm text-muted">
            App do cliente: {total("CLIENTE")} · App do profissional: {total("PROFISSIONAL")}
          </p>

          <div className="mb-3 flex flex-col gap-3 sm:flex-row">
            <Input
              className="sm:max-w-xs"
              placeholder="Buscar nome, e-mail ou número"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            <Select className="sm:max-w-52" value={app} onChange={(e) => setApp(e.target.value as typeof app)}>
              <option value="">Os dois apps</option>
              <option value="CLIENTE">App do cliente</option>
              <option value="PROFISSIONAL">App do profissional</option>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              {filtrados.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted">Nenhum testador por aqui ainda.</p>
              ) : (
                <Table>
                  <Thead>
                    <Tr>
                      <Th>Nome</Th>
                      <Th>E-mail</Th>
                      <Th>Telefone</Th>
                      <Th>Quer testar como</Th>
                      <Th>Cadastro</Th>
                      <Th>Convite</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {filtrados.map((t) => (
                      <Tr key={t.id}>
                        <Td className="font-medium">{t.nome}</Td>
                        <Td>{t.email}</Td>
                        <Td>
                          <a
                            href={`https://wa.me/${t.telefone}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir no WhatsApp"
                            className="inline-flex items-center gap-2 whitespace-nowrap hover:underline"
                          >
                            <MessageCircle className="h-4 w-4" />
                            {telefoneLegivel(t.telefone)}
                          </a>
                        </Td>
                        <Td>{TIPOS[t.tipo]}</Td>
                        <Td>{formatDate(t.criadoEm)}</Td>
                        <Td>
                          <button
                            onClick={() => void alternarConvite(t)}
                            title={t.convidado ? "Marcar como pendente" : "Marcar como enviado"}
                            className="cursor-pointer"
                          >
                            <Badge tone={t.convidado ? "success" : "gold"}>{t.convidado ? "Enviado" : "Pendente"}</Badge>
                          </button>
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
    </div>
  );
}
