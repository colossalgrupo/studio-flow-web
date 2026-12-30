"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { useState } from "react";
import { CartaoCampos, CARTAO_VAZIO, lerCartao } from "@/components/cartao-campos";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/context";
import { formatCurrency } from "@/lib/utils";
import {
  aplicarCupom,
  cancelarPlano,
  gerarPix,
  pagarComCartao,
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
    case "AGUARDANDO_PAGAMENTO":
      return `Falta o primeiro pagamento, de ${valor}, para liberar o acesso.`;
    case "EM_TESTE":
      if (a.cartaoCadastrado) {
        return `Sem mensalidade até ${data(a.fimTeste)}, quando ${valor} é cobrado no cartão.`;
      }
      return `Sem mensalidade até ${data(a.fimTeste)}. Para continuar depois, cadastre um cartão ou pague pelo Pix (${valor} por mês).`;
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
      if (a.estornoPendente) return "Plano cancelado. O estorno do valor pago está em processamento.";
      if (a.estornadoEm) return `Plano cancelado. O valor pago foi estornado em ${data(a.estornadoEm)}.`;
      return a.bloqueada
        ? "Plano cancelado. Para voltar, escolha como pagar."
        : `Plano cancelado. Você usa até ${data(a.excluirDadosEm)}, quando os dados são apagados.`;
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
  const { usuario, sair } = useAuth();
  const [executando, setExecutando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [confirmacao, setConfirmacao] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [trocandoCartao, setTrocandoCartao] = useState(false);
  const [cartao, setCartao] = useState(CARTAO_VAZIO);
  const [codigo, setCodigo] = useState("");

  const { status, pix } = assinatura;
  const podePagar = status !== "PAUSADA" && (status !== "CANCELADA" || assinatura.bloqueada);
  const podePix = podePagar && (!assinatura.pixAutorizado || assinatura.bloqueada);
  const reembolso = assinatura.reembolsoAte;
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
            <Button disabled={executando !== null} onClick={() => setTrocandoCartao((v) => !v)}>
              {assinatura.cartaoCadastrado ? "Trocar cartão" : "Pagar com cartão"}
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
        </div>

        {assinatura.cartaoFinal && (
          <p className="text-sm text-muted">
            Cartão {assinatura.cartaoBandeira} final {assinatura.cartaoFinal}
          </p>
        )}

        {trocandoCartao && podePagar && (
          <form
            className="max-w-sm space-y-4 rounded-xl border border-border p-4"
            onSubmit={(e) => {
              e.preventDefault();
              executar("cartao", async () => {
                const lido = lerCartao(cartao);
                if (typeof lido === "string") throw new Error(lido);
                onMudar(await pagarComCartao(lido, usuario!.email));
                setCartao(CARTAO_VAZIO);
                setTrocandoCartao(false);
              });
            }}
          >
            <CartaoCampos cartao={cartao} onMudar={setCartao} />
            <p className="text-xs text-muted">
              {assinatura.bloqueada ? `Você paga ${formatCurrency(assinatura.valor)} agora.` : "Nada é cobrado agora."}
            </p>
            <Button type="submit" className="w-full" disabled={executando !== null}>
              {carregando("cartao")}
              Salvar cartão
            </Button>
          </form>
        )}

        {pix && podePagar && (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border p-4 text-center">
            {pix.imagemBase64 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`data:image/png;base64,${pix.imagemBase64}`} alt="QR Code Pix" width={220} height={220} />
            )}
            <p className="text-sm text-muted">
              {pix.automatico === false
                ? "Este QR Code paga um mês. Avisamos por e-mail antes do próximo vencimento."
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
          </div>
        )}

        {erro && (
          <div className="flex items-start gap-2 rounded-lg bg-danger/10 p-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        {/* Discreto de propósito, mas sempre à mão: o cancelamento não pode ser escondido (CDC). */}
        {status !== "CANCELADA" && (
          <div className="flex justify-end">
            <button
              type="button"
              className="text-xs text-muted underline-offset-4 hover:underline disabled:opacity-50"
              aria-expanded={cancelando}
              disabled={executando !== null}
              onClick={() => setCancelando((v) => !v)}
            >
              Cancelar plano
            </button>
          </div>
        )}

        {cancelando && status !== "CANCELADA" && (
          <div className="space-y-3 rounded-xl border border-danger/60 p-4">
            <p className="text-sm">
              O cancelamento apaga os dados do seu negócio (profissionais, serviços, horários e agenda) e não pode ser
              desfeito.{" "}
              {reembolso
                ? `Você está dentro dos 7 dias: o valor pago é devolvido inteiro e os dados são apagados agora.`
                : "Se o mês já foi pago, eles são apagados no fim dele."}{" "}
              Os registros de pagamento que a lei exige são mantidos. Digite <strong>CANCELAR</strong> para confirmar.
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
                      // Navegação completa: ao sair, o layout do painel manda para /login e apagaria o aviso.
                      window.location.replace(reembolso ? "/login?estorno=1" : "/login");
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

      </CardContent>
    </Card>
  );
}
