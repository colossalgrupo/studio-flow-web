"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/context";
import { definirEstabelecimentoAtivo } from "@/lib/auth/storage";
import { buscarCep, formatarCep } from "@/lib/cep";
import { formatarCpfCnpj, validarCpfCnpj } from "@/lib/documento";
import { formatarTelefone } from "@/lib/telefone";
import { criarEstabelecimento } from "@/services/establishment";
import { obterGestao } from "@/services/hours";
import { obterAssinatura } from "@/services/subscription";
import type { CategoriaEstabelecimento, TipoEmpresa } from "@/lib/types";

const CATEGORIAS: { value: CategoriaEstabelecimento; label: string }[] = [
  { value: "BARBEARIA", label: "Barbearia" },
  { value: "MANICURE", label: "Manicure" },
  { value: "PODOLOGIA", label: "Podologia" },
  { value: "MASSOTERAPIA", label: "Massoterapia" },
  { value: "TRANCISTA", label: "Trancista" },
  { value: "PERSONAL_TRAINER", label: "Personal trainer" },
  { value: "ESTUDIO_PILATES", label: "Estúdio de pilates" },
  { value: "OUTRO", label: "Outro" },
];

const TIPOS_EMPRESA: { value: TipoEmpresa; label: string }[] = [
  { value: "MEI", label: "MEI (Microempreendedor Individual)" },
  { value: "INDIVIDUAL", label: "Empresário individual" },
  { value: "LIMITED", label: "Sociedade limitada" },
  { value: "ASSOCIATION", label: "Associação/Cooperativa" },
];

const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB",
  "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

export default function OnboardingPage() {
  // useSearchParams precisa de um limite de Suspense na página pré-renderizada.
  return (
    <Suspense>
      <Onboarding />
    </Suspense>
  );
}

function Onboarding() {
  const { usuario, carregando, autenticado, atualizarUsuario } = useAuth();
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState<CategoriaEstabelecimento>("BARBEARIA");
  const [logradouro, setLogradouro] = useState("");
  const [numero, setNumero] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("SP");
  const [cep, setCep] = useState("");
  // Último CEP digitado: a resposta de um anterior, que chegue atrasada, é descartada.
  const cepAtual = useRef("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [telefone, setTelefone] = useState("");
  const [erroCpfCnpj, setErroCpfCnpj] = useState<string | null>(null);
  const [faturamentoMensal, setFaturamentoMensal] = useState(0);
  const [dataNascimento, setDataNascimento] = useState("");
  const [companyType, setCompanyType] = useState<TipoEmpresa>("MEI");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // "?novo=1": quem já tem um negócio cadastrando outro, dentro do limite do plano.
  const adicionando = useSearchParams().has("novo");

  const [cobranca, setCobranca] = useState(false);

  // Com a cobrança ligada o estabelecimento só é cadastrado depois do primeiro pagamento.
  useEffect(() => {
    if (!autenticado) return;
    let cancelado = false;
    obterAssinatura().then((a) => {
      if (cancelado || !a) return;
      if (a.cobrancaAtiva && a.bloqueada) {
        router.replace("/pagamento");
        return;
      }
      setCobranca(a.cobrancaAtiva);
      const dados = a.dadosCobranca;
      if (!dados) return;
      // Aproveita o que já foi informado no pagamento.
      setCpfCnpj((v) => v || formatarCpfCnpj(dados.cpfCnpj));
      setTelefone((v) => v || formatarTelefone(dados.telefone));
      setCep((v) => v || formatarCep(dados.cep));
      setLogradouro((v) => v || dados.logradouro);
      setNumero((v) => v || dados.numero);
      setBairro((v) => v || dados.bairro);
      // O pagamento não pede cidade nem estado: vêm do CEP, se nada foi digitado aqui.
      buscarCep(dados.cep).then((endereco) => {
        if (cancelado || !endereco || cepAtual.current) return;
        setCidade((v) => v || endereco.cidade);
        setEstado(endereco.estado);
      });
    });
    return () => {
      cancelado = true;
    };
  }, [autenticado, router]);

  const documento = cpfCnpj.replace(/\D/g, "");
  const ehCnpj = documento.length > 11;

  useEffect(() => {
    if (!carregando && !autenticado) router.replace("/login");
    if (!carregando && usuario?.admin) router.replace("/admin");
  }, [carregando, autenticado, usuario, router]);

  useEffect(() => {
    // Durante o envio quem decide o destino é o onSubmit.
    if (!carregando && !enviando && !adicionando && usuario?.negocio) router.replace("/dashboard");
  }, [carregando, enviando, adicionando, usuario, router]);

  async function mudarCep(valor: string) {
    const novo = formatarCep(valor);
    setCep(novo);
    if (novo === cepAtual.current) return;
    cepAtual.current = novo;
    const endereco = await buscarCep(novo);
    if (!endereco || cepAtual.current !== novo) return;
    setLogradouro((v) => endereco.logradouro || v);
    setBairro((v) => endereco.bairro || v);
    setCidade(endereco.cidade);
    setEstado(endereco.estado);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validarCpfCnpj(cpfCnpj)) {
      setErroCpfCnpj("CPF ou CNPJ inválido.");
      return;
    }
    setErroCpfCnpj(null);
    setErro(null);
    setEnviando(true);
    try {
      const criado = await criarEstabelecimento({
        nome,
        categoria,
        endereco: { logradouro, numero, bairro, cidade, estado, cep },
        cpfCnpj,
        faturamentoMensal,
        dataNascimento: ehCnpj ? undefined : dataNascimento,
        companyType: ehCnpj ? companyType : undefined,
        telefone,
      });
      if (adicionando) definirEstabelecimentoAtivo(criado.id);
      // Sem conta de recebimento, abre direto na tela que mostra o motivo e permite tentar de novo.
      const semConta = await obterGestao().then(
        (g) => g.contaRecebimento === false,
        () => false,
      );
      const destino = semConta ? "/estabelecimento" : "/dashboard";
      if (adicionando) {
        window.location.assign(destino);
        return;
      }
      await atualizarUsuario();
      router.replace(destino);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível criar o estabelecimento.");
      setEnviando(false);
    }
  }

  if (carregando || !autenticado) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        Carregando…
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src="/brand/mark.svg" alt="" width={58} height={48} className="mx-auto mb-3" />
          <h1 className="text-2xl font-semibold tracking-tight">
            {adicionando ? "Novo estabelecimento" : "Vamos cadastrar seu negócio"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {adicionando
              ? "Ele entra na sua conta e no plano que você já tem."
              : "Só falta isso pra você começar a usar o Studio Schedulle. Leva menos de 2 minutos."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nome do estabelecimento">
              <Input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Studio Ana Paula" />
            </Field>
            <Field label="Categoria">
              <Select value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaEstabelecimento)}>
                {CATEGORIAS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Celular com DDD">
            <Input
              required
              type="tel"
              autoComplete="tel-national"
              value={telefone}
              onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
              placeholder="(11) 98765-4321"
              maxLength={15}
              pattern="\(\d{2}\) \d{4,5}-\d{4}"
            />
          </Field>

          <p className="pt-2 text-sm font-medium text-foreground">Endereço</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="CEP">
              <Input
                required
                value={cep}
                onChange={(e) => mudarCep(e.target.value)}
                autoComplete="postal-code"
                inputMode="numeric"
                placeholder="00000-000"
                maxLength={9}
              />
            </Field>
            <Field label="Número">
              <Input required value={numero} onChange={(e) => setNumero(e.target.value)} />
            </Field>
            <Field label="Bairro">
              <Input required value={bairro} onChange={(e) => setBairro(e.target.value)} />
            </Field>
          </div>
          <Field label="Logradouro">
            <Input
              required
              value={logradouro}
              onChange={(e) => setLogradouro(e.target.value)}
              placeholder="Rua, avenida..."
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Cidade">
              <Input required value={cidade} onChange={(e) => setCidade(e.target.value)} />
            </Field>
            <Field label="Estado">
              <Select value={estado} onChange={(e) => setEstado(e.target.value)}>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <p className="pt-2 text-sm font-medium text-foreground">Dados de pagamento</p>
          <p className="-mt-2 text-xs text-muted">
            Usados só pra abrir a conta que recebe automaticamente a parte do estabelecimento em cada pagamento.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="CPF ou CNPJ" error={erroCpfCnpj ?? undefined}>
              <Input
                required
                value={cpfCnpj}
                onChange={(e) => {
                  setCpfCnpj(formatarCpfCnpj(e.target.value));
                  if (erroCpfCnpj) setErroCpfCnpj(null);
                }}
                maxLength={18}
                placeholder="000.000.000-00 ou 00.000.000/0001-00"
              />
            </Field>
            <Field label="Faturamento mensal (R$)">
              <Input
                required
                type="number"
                min={0.01}
                step="0.01"
                value={faturamentoMensal || ""}
                onChange={(e) => setFaturamentoMensal(Number(e.target.value))}
                placeholder="Ex.: 8000"
              />
            </Field>
          </div>

          {ehCnpj ? (
            <Field label="Tipo de empresa">
              <Select value={companyType} onChange={(e) => setCompanyType(e.target.value as TipoEmpresa)}>
                {TIPOS_EMPRESA.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <Field label="Data de nascimento">
              <Input required type="date" value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} />
            </Field>
          )}

          {erro && (
            <div className="flex items-start gap-2 rounded-lg bg-danger/10 p-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={enviando}>
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar estabelecimento
          </Button>
          {cobranca && !adicionando && (
            <p className="text-center text-sm">
              <Link href="/pagamento" className="text-accent hover:underline">
                Ver minha assinatura ou cancelar
              </Link>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
