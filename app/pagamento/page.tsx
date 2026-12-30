"use client";

// Primeiro pagamento: vem depois da confirmação do e-mail e antes do cadastro do estabelecimento.
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AssinaturaCard } from "@/app/(dashboard)/plano/assinatura-card";
import { CartaoCampos, CARTAO_VAZIO, lerCartao } from "@/components/cartao-campos";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/context";
import { buscarCep, formatarCep } from "@/lib/cep";
import { formatarCpfCnpj, validarCpfCnpj } from "@/lib/documento";
import { formatarTelefone } from "@/lib/telefone";
import { cn, formatCurrency } from "@/lib/utils";
import type { Plano } from "@/lib/types";
import { listarPlanos } from "@/services/plans";
import {
  alterarPlanoDaConta,
  aplicarCupom,
  gerarPix,
  obterAssinatura,
  pagarComCartao,
  salvarDadosCobranca,
  type Assinatura,
  type DadosCobranca,
} from "@/services/subscription";

const VAZIO: DadosCobranca = { cpfCnpj: "", telefone: "", cep: "", logradouro: "", numero: "", bairro: "" };
const INTERVALO_DA_CONSULTA = 5000;

export default function PagamentoPage() {
  const { usuario, carregando, autenticado, sair } = useAuth();
  const router = useRouter();
  const [forma, setForma] = useState<"cartao" | "pix">("cartao");
  const [cartao, setCartao] = useState(CARTAO_VAZIO);
  const [assinatura, setAssinatura] = useState<Assinatura | null>(null);
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [dados, setDados] = useState<DadosCobranca>(VAZIO);
  // Último CEP digitado: a resposta de um anterior, que chegue atrasada, é descartada.
  const cepAtual = useRef("");
  const [codigo, setCodigo] = useState("");
  const [executando, setExecutando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  // Marca quem chegou devendo: ao ser liberado, segue sozinho para o cadastro do negócio.
  const [devia, setDevia] = useState(false);

  useEffect(() => {
    if (!carregando && !autenticado) router.replace("/login?redirect=/pagamento");
  }, [carregando, autenticado, router]);

  useEffect(() => {
    if (!autenticado) return;
    let cancelado = false;
    Promise.all([obterAssinatura(), listarPlanos()]).then(([a, p]) => {
      if (cancelado) return;
      if (!a?.cobrancaAtiva) {
        router.replace(usuario?.negocio ? "/dashboard" : "/onboarding");
        return;
      }
      setPlanos(p);
      setAssinatura(a);
      setDevia(a.bloqueada);
      const salvos = a.dadosCobranca;
      if (salvos) {
        setDados({ ...salvos, cpfCnpj: formatarCpfCnpj(salvos.cpfCnpj), telefone: formatarTelefone(salvos.telefone), cep: formatarCep(salvos.cep) });
      }
    });
    return () => {
      cancelado = true;
    };
  }, [autenticado, usuario, router]);

  // O pagamento é confirmado pelo aviso da empresa de pagamentos, então a tela consulta até liberar.
  const aguardando = Boolean(assinatura?.bloqueada && (assinatura.pix || assinatura.cartaoCadastrado));
  useEffect(() => {
    if (!aguardando) return;
    const consulta = setInterval(() => {
      obterAssinatura().then((a) => a && setAssinatura(a));
    }, INTERVALO_DA_CONSULTA);
    return () => clearInterval(consulta);
  }, [aguardando]);

  useEffect(() => {
    if (devia && assinatura && !assinatura.bloqueada) {
      router.replace(usuario?.negocio ? "/dashboard" : "/onboarding");
    }
  }, [devia, assinatura, usuario, router]);

  async function executar(nome: string, acao: () => Promise<void>) {
    setExecutando(nome);
    setErro(null);
    try {
      await acao();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível concluir. Tente novamente.");
    }
    setExecutando(null);
  }

  async function pagar(e: FormEvent) {
    e.preventDefault();
    if (!validarCpfCnpj(dados.cpfCnpj)) {
      setErro("CPF ou CNPJ inválido.");
      return;
    }
    const lido = forma === "cartao" ? lerCartao(cartao) : null;
    if (typeof lido === "string") {
      setErro(lido);
      return;
    }
    await executar("pagar", async () => {
      await salvarDadosCobranca(dados);
      if (lido) {
        setAssinatura(await pagarComCartao(lido, usuario!.email));
        setCartao(CARTAO_VAZIO);
      } else {
        setAssinatura(await gerarPix());
      }
    });
  }

  async function mudarCep(valor: string) {
    const novo = formatarCep(valor);
    setDados((d) => ({ ...d, cep: novo }));
    if (novo === cepAtual.current) return;
    cepAtual.current = novo;
    const endereco = await buscarCep(novo);
    if (!endereco || cepAtual.current !== novo) return;
    setDados((d) => ({ ...d, logradouro: endereco.logradouro || d.logradouro, bairro: endereco.bairro || d.bairro }));
  }

  const campo = (nome: keyof DadosCobranca, formatar: (v: string) => string = (v) => v) => ({
    required: true,
    value: dados[nome],
    onChange: (e: { target: { value: string } }) => setDados((d) => ({ ...d, [nome]: formatar(e.target.value) })),
  });

  const carregandoIcone = (nome: string) => executando === nome && <Loader2 className="h-4 w-4 animate-spin" />;

  if (!assinatura) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  const pix = assinatura.pix;

  return (
    <div className="flex min-h-screen items-start justify-center bg-background px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src="/brand/mark.svg" alt="" width={58} height={48} className="mx-auto mb-3" />
          <h1 className="text-2xl font-semibold tracking-tight">
            {assinatura.bloqueada ? "Pague o primeiro mês" : "Sua assinatura"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {assinatura.bloqueada
              ? "Depois do pagamento você cadastra o seu negócio. Cancelando em até 7 dias, devolvemos o valor inteiro."
              : "Seu pagamento está em dia."}
          </p>
        </div>

        {!assinatura.bloqueada ? (
          <>
            <AssinaturaCard assinatura={assinatura} onMudar={setAssinatura} />
            <Button className="w-full" onClick={() => router.replace(usuario?.negocio ? "/dashboard" : "/onboarding")}>
              {usuario?.negocio ? "Ir para o painel" : "Cadastrar meu estabelecimento"}
            </Button>
          </>
        ) : (
          <div className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-sm">
            {assinatura.cartaoCadastrado && !pix && (
              <p role="status" className="flex items-center gap-2 rounded-lg bg-accent/10 p-3 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                Confirmando o pagamento no cartão. Isso leva alguns instantes.
              </p>
            )}

            <div>
              <p className="mb-2 text-sm font-medium">Plano</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {planos.map((plano) => (
                  <button
                    key={plano.id}
                    type="button"
                    aria-pressed={plano.nome === assinatura.plano}
                    disabled={executando !== null}
                    onClick={() => executar("plano", async () => setAssinatura(await alterarPlanoDaConta(plano.id)))}
                    className={cn(
                      "rounded-lg border p-3 text-left text-sm",
                      plano.nome === assinatura.plano ? "border-accent ring-1 ring-accent" : "border-border",
                    )}
                  >
                    <span className="block font-semibold">{plano.nome}</span>
                    <span className="text-muted">{formatCurrency(plano.precoMensal)}/mês</span>
                  </button>
                ))}
              </div>
            </div>

            {assinatura.cupom ? (
              <p className="text-sm font-medium text-accent">
                {assinatura.cupom.valeNoPlanoAtual === false
                  ? `O cupom ${assinatura.cupom.codigo} não vale para este plano.`
                  : `Cupom ${assinatura.cupom.codigo} aplicado.`}
              </p>
            ) : (
              <form
                className="flex max-w-sm gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  executar("cupom", async () => setAssinatura(await aplicarCupom(codigo)));
                }}
              >
                <Input
                  aria-label="Cupom de desconto"
                  placeholder="Cupom de desconto"
                  maxLength={30}
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                />
                <Button type="submit" variant="outline" disabled={!codigo.trim() || executando !== null}>
                  {carregandoIcone("cupom")}
                  Aplicar
                </Button>
              </form>
            )}

            <form className="space-y-4" onSubmit={pagar}>
              <p className="text-sm font-medium">Dados de cobrança</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="CPF ou CNPJ">
                  <Input {...campo("cpfCnpj", formatarCpfCnpj)} maxLength={18} />
                </Field>
                <Field label="Celular com DDD">
                  <Input {...campo("telefone", formatarTelefone)} type="tel" autoComplete="tel-national" maxLength={15} />
                </Field>
                <Field label="CEP">
                  <Input
                    {...campo("cep")}
                    onChange={(e) => mudarCep(e.target.value)}
                    autoComplete="postal-code"
                    inputMode="numeric"
                    placeholder="00000-000"
                    maxLength={9}
                  />
                </Field>
                <Field label="Número">
                  <Input {...campo("numero")} />
                </Field>
                <Field label="Logradouro">
                  <Input {...campo("logradouro")} autoComplete="address-line1" />
                </Field>
                <Field label="Bairro">
                  <Input {...campo("bairro")} />
                </Field>
              </div>

              <p className="text-sm font-medium">Forma de pagamento</p>
              <div className="grid grid-cols-2 gap-2">
                {(["cartao", "pix"] as const).map((opcao) => (
                  <button
                    key={opcao}
                    type="button"
                    aria-pressed={forma === opcao}
                    onClick={() => setForma(opcao)}
                    className={cn(
                      "rounded-lg border p-3 text-sm font-semibold",
                      forma === opcao ? "border-accent ring-1 ring-accent" : "border-border",
                    )}
                  >
                    {opcao === "cartao" ? "Cartão de crédito" : "Pix Automático"}
                  </button>
                ))}
              </div>

              {forma === "cartao" && <CartaoCampos cartao={cartao} onMudar={setCartao} />}

              <p className="text-base">
                Hoje você paga <strong>{formatCurrency(assinatura.valor)}</strong>
                {assinatura.valorCheio && assinatura.valorCheio !== assinatura.valor
                  ? ` (em vez de ${formatCurrency(assinatura.valorCheio)})`
                  : ""}
                .
              </p>
              <p className="text-xs text-muted">
                {forma === "cartao"
                  ? "O cartão é cifrado antes do envio e o número não fica guardado. "
                  : "Ao pagar o primeiro QR Code, você autoriza o débito dos meses seguintes. "}
                A mensalidade se renova todo mês. Ao pagar, você concorda com os{" "}
                <a href="https://www.studioschedulle.com.br/termos" target="_blank" rel="noreferrer" className="underline">
                  Termos de Uso
                </a>
                .
              </p>
              <Button type="submit" className="w-full" disabled={executando !== null}>
                {carregandoIcone("pagar")}
                {forma === "cartao" ? "Pagar com cartão" : "Gerar QR Code"}
              </Button>
            </form>

            {erro && (
              <div role="alert" className="flex items-start gap-2 rounded-lg bg-danger/10 p-3 text-sm text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{erro}</span>
              </div>
            )}

            {pix && (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-border p-4 text-center">
                {pix.imagemBase64 && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`data:image/png;base64,${pix.imagemBase64}`} alt="QR Code Pix" width={220} height={220} />
                )}
                <p className="text-sm text-muted">
                  {pix.automatico === false
                    ? "Este QR Code paga o primeiro mês. Avisamos por e-mail antes do próximo vencimento."
                    : "Ao pagar, você autoriza também as mensalidades seguintes pelo Pix Automático."}
                </p>
                <p className="max-w-full break-all font-mono text-xs">{pix.payload}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigator.clipboard.writeText(pix.payload).then(() => setCopiado(true))}
                >
                  {copiado ? "Copiado" : "Copiar código"}
                </Button>
                <p role="status" className="flex items-center gap-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Aguardando o pagamento
                </p>
              </div>
            )}
          </div>
        )}

        <p className="mt-4 text-center text-sm">
          <Link href="/login" onClick={() => sair()} className="text-muted hover:underline">
            Sair
          </Link>
        </p>
      </div>
    </div>
  );
}
