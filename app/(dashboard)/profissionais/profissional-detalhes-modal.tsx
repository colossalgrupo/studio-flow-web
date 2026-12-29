"use client";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { statusProfissionalLabel } from "@/lib/status";
import type { Profissional } from "@/lib/types";

export function ProfissionalDetalhesModal({
  profissional: p,
  onClose,
  onEditar,
}: {
  profissional: Profissional;
  onClose: () => void;
  onEditar: () => void;
}) {
  const dados: [string, string][] = [
    ["Nome completo", p.nome],
    ["CPF ou CNPJ", p.cpf],
    ["E-mail", p.email],
    ["Telefone", p.telefone],
    ["Data de nascimento", p.dataNascimento.split("-").reverse().join("/")],
    ["Especialidades", p.especialidades.join(", ")],
    ["Comissão", `${p.percentualComissao}%`],
    ["Repasse", p.periodicidadeRepasse === "semanal" ? "Semanal" : "Mensal"],
    ...((p.dadosBancariosProtegidos
      ? [["Dados bancários", "Protegidos (conta de pagamento já existente)"]]
      : [
          ["Banco", p.contaBancaria.banco],
          ["Agência", p.contaBancaria.agencia],
          ["Conta", p.contaBancaria.conta],
          ["Chave Pix", p.contaBancaria.chavePix],
        ]) as [string, string][]),
    ["Conta de pagamento", p.temContaDePagamento === false ? "Não criada: a comissão não é paga automaticamente" : "Ativa"],
    ["Status", statusProfissionalLabel(p.status)],
  ];

  return (
    <Modal open onClose={onClose} title="Dados do profissional" className="max-w-2xl">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {dados.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt className="text-xs text-muted">{rotulo}</dt>
            <dd className="break-words text-sm font-medium">{valor || "Não informado"}</dd>
          </div>
        ))}
      </dl>
      <div className="flex justify-end gap-2 pt-5">
        <Button variant="outline" onClick={onClose}>
          Fechar
        </Button>
        <Button onClick={onEditar}>Editar</Button>
      </div>
    </Modal>
  );
}
