"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/context";
import { formatarTelefone } from "@/lib/telefone";
import { formatCurrency } from "@/lib/utils";
import {
  aplicarCupom,
  cancelarPlano,
  gerarPix,
  iniciarCartao,
  pausarPlano,
  retomarPlano,
  type Assinatura,
} from "@/services/subscription";

function data(iso: string | null): string {
  if (!iso) return "";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function situacao(a: Assinatura): string {
  const valor = formatCurrency(a.valor);
  switch (a.status) {
    case "EM_TESTE":
      if (a.cartaoCadastrado) {
        return `Período grátis. Em ${data(a.fimTeste)} a mensalidade de ${valor} é cobrada no cartão. Cancelando antes, nada é cobrado.`;
      }
      return `Período grátis até ${data(a.fimTeste)}. Para continuar depois, cadastre um cartão ou pague pelo Pix (${valor} por mês). Sem isso, o acesso é pausado e nada é debitado.`;
    case "ATIVA":
      if (a.pixAutorizado) return `Em dia. A próxima mensalidade sai pelo Pix Automático em ${data(a.proximaCobranca)}.`;
      if (a.cartaoCadastrado) return `Em dia. A próxima mensalidade é cobrada no cartão em ${data(a.proximaCobranca)}.`;
      return `Em dia até ${data(a.proximaCobranca)}. Cadastre um cartão ou pague o próximo mês pelo Pix.`;
    case "PAUSADA":
      return `Plano pausado. Reative até ${data(a.pausaAte)}; depois disso ele é cancelado e os dados são apagados.`;
    case "SUSPENSA":
      return "Acesso pausado porque não há pagamento. Seus dados continuam guardados.";
    case "INADIMPLENTE":
      return "A última cobrança não foi paga. Cadastre o cartão de novo ou pague pelo Pix para liberar o acesso.";
    case "CANCELADA":
      return `Plano cancelado. Você usa até ${data(a.excluirDadosEm)}, quando os dados são apagados.`;
  }
}

function descricaoDoCupom({ cupom, valor, valorCheio }: Assinatura): string {
  if (!cupom) return "";
  if (cupom.valeNoPlanoAtual === false) {
    return `Cupom ${cupom.codigo}: vale só para o plano ${cupom.planos?.join(" ou ")}, então não há desconto no plano atual.`;
  }
  const restantes = cupom.mesesRestantes;
  const prazo =
    restantes === null ? "em todas as mensalidades" : restantes === 1 ? "na próxima mensalidade paga" : `nas próximas ${restantes} mensalidades pagas`;
  return `Cupom ${cupom.codigo}: ${formatCurrency(valor)} em vez de ${formatCurrency(valorCheio ?? valor)}, ${prazo}.`;
}

export function AssinaturaCard({
  assinatura,
  onMudar,
}: {
  assinatura: Assinatura;
  onMudar: (nova: Assinatura) => void;
}) {
  const router = useRouter();
  const { sair } = useAuth();
  const [executando, setExecutando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [confirmacao, setConfirmacao] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [telefone, setTelefone] = useState("");
  const [codigo, setCodigo] = useState("");

  const { status, pix } = assinatura;
  const podePagar = status !== "PAUSADA" && status !== "CANCELADA";
  const podePix = podePagar && (!assinatura.pixAutorizado || assinatura.bloqueada);
  const podePausar = status === "EM_TESTE" || status === "ATIVA";

  async function executar(nome: string, acao: () => Promise<void>) {
    setExecutando(nome);
    setErro(null);
    try {
      await acao();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível concluir. Tente novamente.");
    } finally {
      setExecutando(null);
    }
  }

  const carregando = (nome: string) => executando === nome && <Loader2 className="h-4 w-4 animate-spin" />;

  return (
    <Card className={assinatura.bloqueada ? "mb-6 border-danger/60" : "mb-6"}>
      <CardContent className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Assinatura</h2>
          <p className="mt-1 text-sm text-muted">{situacao(assinatura)}</p>
          {assinatura.cupom && <p className="mt-2 text-sm font-medium text-accent">{descricaoDoCupom(assinatura)}</p>}
        </div>

        {podePagar && !assinatura.cupom && (
          <form
            className="flex max-w-sm gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              executar("cupom", async () => {
                onMudar(await aplicarCupom(codigo));
                setCodigo("");
              });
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
              {carregando("cupom")}
              Aplicar
            </Button>
          </form>
        )}

        <div className="flex flex-wrap gap-2">
          {podePagar && (
            <Button
              disabled={executando !== null}
              onClick={() =>
                executar("cartao", async () => {
                  window.location.assign(await iniciarCartao(telefone || undefined));
                })
              }
            >
              {carregando("cartao")}
              {assinatura.cartaoCadastrado ? "Trocar cartão" : "Cadastrar cartão"}
            </Button>
          )}
          {podePix && (
            <Button
              variant="outline"
              disabled={executando !== null}
              onClick={() => executar("pix", async () => onMudar(await gerarPix()))}
            >
              {carregando("pix")}
              Pagar com Pix
            </Button>
          )}
          {status === "PAUSADA" && (
            <Button disabled={executando !== null} onClick={() => executar("retomar", async () => onMudar(await retomarPlano()))}>
              {carregando("retomar")}
              Reativar plano
            </Button>
          )}
          {podePausar && (
            <Button
              variant="ghost"
              disabled={executando !== null}
              onClick={() => {
                if (window.confirm("Pausar o plano por até 3 meses? O acesso fica bloqueado até você reativar.")) {
                  executar("pausar", async () => onMudar(await pausarPlano()));
                }
              }}
            >
              {carregando("pausar")}
              Pausar
            </Button>
          )}
          {status !== "CANCELADA" && (
            <Button variant="ghost" disabled={executando !== null} onClick={() => setCancelando((v) => !v)}>
              Cancelar plano
            </Button>
          )}
        </div>

        {/* Só aparece quando o cadastro do negócio não tem um celular aceito. */}
        {(telefone || erro?.includes("telefone")) && (
          <Input
            aria-label="Celular com DDD"
            type="tel"
            placeholder="Celular com DDD: (11) 98765-4321"
            maxLength={15}
            value={telefone}
            onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
          />
        )}

        {pix && podePagar && (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border p-4 text-center">
            {pix.imagemBase64 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`data:image/png;base64,${pix.imagemBase64}`} alt="QR Code Pix" width={220} height={220} />
            )}
            <p className="text-sm text-muted">Ao pagar, você autoriza também as mensalidades seguintes pelo Pix Automático.</p>
            <p className="max-w-full break-all font-mono text-xs">{pix.payload}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigator.clipboard.writeText(pix.payload).then(() => setCopiado(true))}
            >
              {copiado ? "Copiado" : "Copiar código"}
            </Button>
          </div>
        )}

        {cancelando && status !== "CANCELADA" && (
          <div className="space-y-3 rounded-xl border border-danger/60 p-4">
            <p className="text-sm">
              O cancelamento apaga os dados do seu negócio (profissionais, serviços, horários e agenda) e não pode ser
              desfeito. Se o mês já foi pago, eles são apagados no fim dele. Os registros de pagamento que a lei exige são
              mantidos. Digite <strong>CANCELAR</strong> para confirmar.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input aria-label="Confirmação" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} />
              <Button
                variant="danger"
                disabled={confirmacao !== "CANCELAR" || executando !== null}
                onClick={() =>
                  executar("cancelar", async () => {
                    const nova = await cancelarPlano(confirmacao);
                    if (nova.bloqueada) {
                      // Dados já apagados: não sobrou painel para mostrar.
                      await sair();
                      router.replace("/login");
                    } else {
                      setCancelando(false);
                      onMudar(nova);
                    }
                  })
                }
              >
                {carregando("cancelar")}
                Cancelar e apagar
              </Button>
            </div>
          </div>
        )}

        {erro && (
          <div className="flex items-start gap-2 rounded-lg bg-danger/10 p-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{erro}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
