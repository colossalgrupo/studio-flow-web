"use client";

import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { salvarInteressado, type DadosInteressado, type Interessado } from "@/services/platform";
import { STATUS } from "./status";

const UFS_DO_NORDESTE = ["BA", "AL", "CE", "MA", "PB", "PE", "PI", "RN", "SE"];
const OUTRAS_UFS = ["AC", "AM", "AP", "DF", "ES", "GO", "MG", "MS", "MT", "PA", "PR", "RJ", "RO", "RR", "RS", "SC", "SP", "TO"];

const VAZIO: DadosInteressado = {
  telefone: "",
  nome: "",
  negocio: "",
  cidade: "",
  uf: "",
  observacoes: "",
  status: "NOVO",
};

/** Cadastro manual (`interessado` nulo) ou edição. Monte com `key` para reiniciar o formulário. */
export function InteressadoModal({
  interessado,
  onClose,
  onSalvo,
}: {
  interessado: Interessado | null;
  onClose: () => void;
  onSalvo: () => void;
}) {
  const [dados, setDados] = useState<DadosInteressado>(interessado ?? VAZIO);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const campo = (nome: keyof DadosInteressado) => ({
    value: dados[nome],
    onChange: (e: { target: { value: string } }) => setDados((atual) => ({ ...atual, [nome]: e.target.value })),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const { telefone, nome, negocio, cidade, uf, observacoes, status } = dados;
      await salvarInteressado(interessado?.id ?? null, { telefone, nome, negocio, cidade, uf, observacoes, status });
      onSalvo();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar.");
      setEnviando(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={interessado ? "Editar interessado" : "Novo interessado"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome">
            <Input maxLength={120} {...campo("nome")} />
          </Field>
          <Field label="WhatsApp (com DDD)">
            <Input
              required
              type="tel"
              maxLength={30}
              readOnly={interessado?.origem === "WHATSAPP"}
              {...campo("telefone")}
            />
          </Field>
        </div>
        <Field label="Negócio">
          <Input maxLength={120} placeholder="Ex.: Barbearia do João, 3 profissionais" {...campo("negocio")} />
        </Field>
        <div className="grid grid-cols-[1fr_6rem] gap-4">
          <Field label="Cidade">
            <Input maxLength={80} {...campo("cidade")} />
          </Field>
          <Field label="UF">
            <Select {...campo("uf")} required={Boolean(dados.cidade.trim())}>
              <option value="">—</option>
              {[...UFS_DO_NORDESTE, ...OUTRAS_UFS].map((uf) => (
                <option key={uf}>{uf}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Situação">
          <Select {...campo("status")}>
            {Object.entries(STATUS).map(([valor, { label }]) => (
              <option key={valor} value={valor}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Observações">
          <Textarea rows={3} maxLength={2000} {...campo("observacoes")} />
        </Field>
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={enviando}>
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
