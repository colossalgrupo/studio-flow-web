"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { SemanaEditor } from "@/components/semana-editor";
import { BancoInput } from "@/components/ui/banco-input";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Modal } from "@/components/ui/modal";
import type { Periodicidade, Profissional, StatusProfissional } from "@/lib/types";
import { atualizarProfissional, criarProfissional } from "@/services/professionals";
import { formatarCpfCnpj, validarCpfCnpj } from "@/lib/documento";
import { formatarTelefone } from "@/lib/telefone";
import { erroDaSemana, type Intervalo } from "@/lib/horarios";
import { obterJornada, salvarJornada } from "@/services/hours";

const CORES = ["#0A7A33", "#B15A46", "#B8863A"];

export function ProfissionalFormModal({
  profissional,
  onClose,
  onSalvo,
}: {
  /** Preenchido na edição; vazio no cadastro. */
  profissional?: Profissional;
  onClose: () => void;
  onSalvo: () => void;
}) {
  const conta_ = profissional?.contaBancaria;
  const [nome, setNome] = useState(profissional?.nome ?? "");
  const [cpf, setCpf] = useState(profissional?.cpf ?? "");
  const [erroCpf, setErroCpf] = useState<string | null>(null);
  const [email, setEmail] = useState(profissional?.email ?? "");
  const [telefone, setTelefone] = useState(profissional?.telefone ?? "");
  const [especialidades, setEspecialidades] = useState(profissional?.especialidades.join(", ") ?? "");
  const [dataNascimento, setDataNascimento] = useState(profissional?.dataNascimento ?? "");
  const [banco, setBanco] = useState(conta_?.banco ?? "");
  const [agencia, setAgencia] = useState(conta_?.agencia ?? "");
  const [conta, setConta] = useState(conta_?.conta ?? "");
  const [chavePix, setChavePix] = useState(conta_?.chavePix ?? "");
  const [comissao, setComissao] = useState(profissional?.percentualComissao ?? 50);
  const [periodicidade, setPeriodicidade] = useState<Periodicidade>(profissional?.periodicidadeRepasse ?? "semanal");
  const [status, setStatus] = useState<StatusProfissional>(profissional?.status ?? "ativo");
  // Só se grava a jornada depois de lida, para não apagar a que já existe.
  const [jornadaLida, setJornadaLida] = useState(!profissional);
  const [horarioProprio, setHorarioProprio] = useState(false);
  const [jornada, setJornada] = useState<Intervalo[]>([]);
  // Se o cadastro passar e a jornada falhar, salvar de novo não pode criar outro profissional.
  const [criadoId, setCriadoId] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const idExistente = profissional?.id;
  useEffect(() => {
    if (!idExistente) return;
    obterJornada(idExistente)
      .then((semana) => {
        setJornada(semana);
        setHorarioProprio(semana.length > 0);
        setJornadaLida(true);
      })
      .catch(() => setErro("Não foi possível carregar o horário de trabalho."));
  }, [idExistente]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validarCpfCnpj(cpf)) {
      setErroCpf("CPF ou CNPJ inválido.");
      return;
    }
    setErroCpf(null);
    const erroJornada = horarioProprio
      ? jornada.length === 0
        ? "Marque ao menos um dia de trabalho."
        : erroDaSemana(jornada)
      : null;
    if (erroJornada) {
      setErro(erroJornada);
      return;
    }
    setErro(null);
    setSalvando(true);
    const dados = {
      nome,
      cpf,
      email,
      telefone,
      especialidades: especialidades
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      contaBancaria: { banco, agencia, conta, chavePix },
      percentualComissao: comissao,
      periodicidadeRepasse: periodicidade,
      status,
      dataNascimento,
    };
    try {
      let id = profissional?.id ?? criadoId;
      if (id) {
        await atualizarProfissional(id, dados);
      } else {
        const criado = await criarProfissional({
          ...dados,
          avatarCor: CORES[Math.floor(Math.random() * CORES.length)],
          comissoes: [],
        });
        id = criado.id;
        setCriadoId(id);
      }
      if (jornadaLida) await salvarJornada(id, horarioProprio ? jornada : []);
      onSalvo();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar o profissional.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={profissional ? "Editar profissional" : "Novo profissional"}
      className="max-w-2xl"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nome completo">
            <Input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Ana Paula Souza" />
          </Field>
          <Field label="CPF ou CNPJ" error={erroCpf ?? undefined}>
            <Input
              required
              value={cpf}
              onChange={(e) => {
                setCpf(formatarCpfCnpj(e.target.value));
                if (erroCpf) setErroCpf(null);
              }}
              maxLength={18}
              placeholder="000.000.000-00 ou 00.000.000/0001-00"
            />
          </Field>
          <Field label="E-mail">
            <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Telefone">
            <Input
              required
              value={telefone}
              onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
              maxLength={15}
              placeholder="(11) 90000-0000"
            />
          </Field>
        </div>

        <Field label="Especialidades (separadas por vírgula)">
          <Input
            required
            value={especialidades}
            onChange={(e) => setEspecialidades(e.target.value)}
            placeholder="Corte feminino, Coloração"
          />
        </Field>

        <Field label="Data de nascimento">
          <Input
            required
            type="date"
            value={dataNascimento}
            onChange={(e) => setDataNascimento(e.target.value)}
          />
        </Field>
        <p className="-mt-2 text-xs text-muted">
          A data de nascimento é exigida pra abrir a conta de pagamento do profissional (é o que recebe a comissão
          automaticamente a cada agendamento pago).
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Comissão do profissional</label>
              <span className="text-sm font-semibold text-accent">{comissao}%</span>
            </div>
            <Slider
              min={0}
              max={100}
              value={comissao}
              onChange={(e) => setComissao(Number(e.target.value))}
            />
          </div>
          <Field label="Periodicidade de repasse">
            <Select value={periodicidade} onChange={(e) => setPeriodicidade(e.target.value as Periodicidade)}>
              <option value="semanal">Semanal</option>
              <option value="mensal">Mensal</option>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Banco">
            <BancoInput value={banco} onChange={setBanco} />
          </Field>
          <Field label="Agência">
            <Input required value={agencia} onChange={(e) => setAgencia(e.target.value)} />
          </Field>
          <Field label="Conta">
            <Input required value={conta} onChange={(e) => setConta(e.target.value)} />
          </Field>
          <Field label="Chave Pix">
            <Input required value={chavePix} onChange={(e) => setChavePix(e.target.value)} />
          </Field>
        </div>

        <Field label="Horário de trabalho">
          <Select
            value={horarioProprio ? "proprio" : "estabelecimento"}
            disabled={!jornadaLida}
            onChange={(e) => setHorarioProprio(e.target.value === "proprio")}
          >
            <option value="estabelecimento">Mesmo horário do estabelecimento</option>
            <option value="proprio">Horário próprio</option>
          </Select>
        </Field>
        {horarioProprio && (
          <div>
            <SemanaEditor semana={jornada} onChange={setJornada} diaDesmarcado="Folga" />
            <p className="mt-1 text-xs text-muted">
              O que ficar fora do funcionamento do estabelecimento não aparece no app. Para abrir um dia específico
              fora dele, use Horário extra.
            </p>
          </div>
        )}

        {profissional && (
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as StatusProfissional)}>
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo (não recebe novos agendamentos)</option>
            </Select>
          </Field>
        )}

        {erro && <p className="text-sm text-danger">{erro}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando}>
            {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
            {profissional ? "Salvar alterações" : "Salvar profissional"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
