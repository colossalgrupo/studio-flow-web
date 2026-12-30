"use client";

import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { formatarCpfCnpj, validarCpfCnpj } from "@/lib/documento";
import { formatarTelefone } from "@/lib/telefone";
import { criarContaRecebimento } from "@/services/hours";

/** Aparece para quem ficou sem conta de recebimento no cadastro. */
export function ContaRecebimento({ motivo, onCriada }: { motivo?: string | null; onCriada: () => void }) {
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [companyType, setCompanyType] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // CPF (11) e documento inválido não têm tipo de empresa.
  const ehCnpj = cpfCnpj.replace(/[^0-9A-Z]/g, "").length === 14 && validarCpfCnpj(cpfCnpj);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (cpfCnpj && !validarCpfCnpj(cpfCnpj)) {
      setErro("CPF ou CNPJ inválido.");
      return;
    }
    setErro(null);
    setSalvando(true);
    try {
      await criarContaRecebimento({
        cpfCnpj,
        dataNascimento: dataNascimento || undefined,
        companyType: ehCnpj ? companyType : "",
        email,
        telefone,
      });
      onCriada();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível criar a conta.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Card className="mb-6">
      <CardContent>
        <form onSubmit={onSubmit}>
          <h3 className="text-sm font-semibold">Conta de recebimento</h3>
          <p className="mb-3 mt-1 text-sm text-muted">
            Este estabelecimento ainda não pode receber pagamentos pelo app. Deixe em branco o que quiser aproveitar do
            cadastro. O CPF/CNPJ e o e-mail não podem estar em outra conta Asaas.
          </p>
          {motivo && <p className="mb-3 text-sm text-danger">A conta não foi criada no cadastro. {motivo}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="CPF ou CNPJ">
              <Input value={cpfCnpj} maxLength={18} onChange={(e) => setCpfCnpj(formatarCpfCnpj(e.target.value))} />
            </Field>
            <Field label="E-mail">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Data de nascimento (CPF)">
              <Input type="date" value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} />
            </Field>
            {ehCnpj && (
              <Field label="Tipo de empresa">
                <Select value={companyType} onChange={(e) => setCompanyType(e.target.value)}>
                  <option value="">Usar o do cadastro</option>
                  <option value="MEI">MEI</option>
                  <option value="LIMITED">Sociedade limitada</option>
                  <option value="INDIVIDUAL">Empresário individual</option>
                  <option value="ASSOCIATION">Associação</option>
                </Select>
              </Field>
            )}
            <Field label="Celular">
              <Input value={telefone} maxLength={15} onChange={(e) => setTelefone(formatarTelefone(e.target.value))} />
            </Field>
          </div>
          {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}
          <div className="mt-4 flex justify-end">
            <Button type="submit" disabled={salvando}>
              {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
              Criar conta de recebimento
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
