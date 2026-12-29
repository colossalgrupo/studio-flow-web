"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SemanaEditor } from "@/components/semana-editor";
import { BancoInput } from "@/components/ui/banco-input";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Modal } from "@/components/ui/modal";
import type { Periodicidade, Profissional, StatusProfissional } from "@/lib/types";
import {
  atualizarProfissional,
  consultarCpf,
  criarProfissional,
  type ConsultaCpf,
} from "@/services/professionals";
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
  // No cadastro, os outros campos só abrem depois da consulta do CPF.
  const [consulta, setConsulta] = useState<ConsultaCpf | null>(null);
  const [consultando, setConsultando] = useState(false);
  const [consultaFalhou, setConsultaFalhou] = useState(false);
  const cpfAtual = useRef(cpf);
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

  const jaCadastrado = consulta?.situacao === "JA_CADASTRADO";
  const liberado = !!profissional || consultaFalhou || (!!consulta && !jaCadastrado);
  const protegidos = profissional?.dadosBancariosProtegidos ?? consulta?.dadosBancariosProtegidos ?? false;

  function preencher(c: ConsultaCpf | null) {
    setNome(c?.nome ?? "");
    setEmail(c?.email ?? "");
    setTelefone(c?.telefone ?? "");
    setDataNascimento(c?.dataNascimento ?? "");
    setBanco(c?.contaBancaria?.banco ?? "");
    setAgencia(c?.contaBancaria?.agencia ?? "");
    setConta(c?.contaBancaria?.conta ?? "");
    setChavePix(c?.contaBancaria?.chavePix ?? "");
  }

  async function onCpfChange(valor: string) {
    const novo = formatarCpfCnpj(valor);
    setCpf(novo);
    setErroCpf(null);
    if (profissional || novo === cpfAtual.current) return;
    cpfAtual.current = novo;
    // Dados trazidos para um CPF não podem ficar no formulário de outro.
    if (consulta?.situacao === "SEUS_DADOS") preencher(null);
    setConsulta(null);
    setConsultaFalhou(false);
    setConsultando(false);
    if (!validarCpfCnpj(novo)) {
      if (novo.replace(/[^0-9A-Z]/g, "").length === 11) setErroCpf("CPF inválido.");
      return;
    }
    setConsultando(true);
    try {
      const resposta = await consultarCpf(novo);
      if (cpfAtual.current !== novo) return;
      setConsulta(resposta);
      if (resposta.situacao === "SEUS_DADOS") preencher(resposta);
    } catch {
      if (cpfAtual.current === novo) setConsultaFalhou(true);
    } finally {
      if (cpfAtual.current === novo) setConsultando(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!liberado) return;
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
      dadosBancariosProtegidos: protegidos,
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
        <Field label="CPF ou CNPJ" error={erroCpf ?? undefined}>
          <Input
            required
            autoFocus={!profissional}
            value={cpf}
            disabled={profissional?.temContaDePagamento}
            onChange={(e) => onCpfChange(e.target.value)}
            maxLength={18}
            placeholder="000.000.000-00 ou 00.000.000/0001-00"
          />
        </Field>
        {!profissional && <AvisoCpf consulta={consulta} consultando={consultando} falhou={consultaFalhou} />}

        <fieldset disabled={!liberado} className="min-w-0 space-y-4 disabled:opacity-50">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nome completo">
            <Input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Ana Paula Souza" />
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

        {protegidos ? (
          <p className="text-sm text-muted">
            Os dados bancários e a chave Pix são os da conta de pagamento que este profissional já tem. Por segurança,
            eles não aparecem aqui e não podem ser alterados.
          </p>
        ) : (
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
        )}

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

        </fieldset>

        {erro && <p className="text-sm text-danger">{erro}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando || !liberado}>
            {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
            {profissional ? "Salvar alterações" : "Salvar profissional"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** O que a consulta do CPF encontrou. */
function AvisoCpf({
  consulta,
  consultando,
  falhou,
}: {
  consulta: ConsultaCpf | null;
  consultando: boolean;
  falhou: boolean;
}) {
  if (consultando) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Consultando o CPF...
      </p>
    );
  }
  let texto = "Informe o CPF para liberar os outros campos.";
  if (falhou) texto = "Não foi possível consultar o CPF agora. Pode preencher: a conferência é refeita ao salvar.";
  if (consulta?.situacao === "NOVO") texto = "CPF sem cadastro. Preencha os dados abaixo.";
  if (consulta?.situacao === "JA_CADASTRADO") texto = "Este CPF já está cadastrado neste estabelecimento.";
  if (consulta?.situacao === "SEUS_DADOS") texto = "Cadastro encontrado. Confira os dados preenchidos.";
  if (consulta?.situacao === "CONTA_EXISTENTE") {
    texto = consulta.temContaDePagamento
      ? "Este CPF já tem conta de pagamento e ela será usada. Preencha os dados abaixo com a mesma data de nascimento."
      : "CPF sem conta de pagamento. Preencha os dados abaixo.";
  }
  if (consulta?.temContaDePagamento && !consulta.repassePeloPainel) {
    texto += " O repasse pelo painel não fica disponível para essa conta.";
  }
  return (
    <p role="status" className="text-sm text-muted">
      {texto}
    </p>
  );
}
