// Assinatura do plano: período grátis, forma de pagamento, pausa e cancelamento.
// Só existe com a API real; no modo de demonstração não há cobrança.
import { apiConfigurada, apiFetch } from "@/lib/api/client";

export type StatusAssinatura = "EM_TESTE" | "ATIVA" | "PAUSADA" | "SUSPENSA" | "INADIMPLENTE" | "CANCELADA";

export interface Assinatura {
  /** false: a cobrança não está ligada, ou a conta é anterior a ela. */
  cobrancaAtiva: boolean;
  status: StatusAssinatura;
  bloqueada: boolean;
  plano: string;
  /** Mensalidade de hoje, já com o desconto do cupom. */
  valor: number;
  valorCheio?: number;
  cupom?: {
    codigo: string;
    mesesRestantes: number | null;
    planos?: string[];
    valeNoPlanoAtual?: boolean;
  } | null;
  fimTeste: string | null; // yyyy-MM-dd
  proximaCobranca: string | null;
  cartaoCadastrado: boolean;
  pixAutorizado: boolean;
  /** Conta que ocupou uma vaga de fundador: 3 meses sem mensalidade. */
  fundador?: boolean;
  pix: { payload: string; imagemBase64: string | null } | null;
  pausaAte: string | null;
  excluirDadosEm: string | null;
}

export async function obterAssinatura(): Promise<Assinatura | null> {
  if (!apiConfigurada()) return null;
  try {
    return await apiFetch<Assinatura>("/assinatura");
  } catch {
    return null;
  }
}

/** Endereço da página da empresa de pagamentos onde o cartão é cadastrado. */
export async function iniciarCartao(telefone?: string): Promise<string> {
  const { url } = await apiFetch<{ url: string }>("/assinatura/cartao", { method: "POST", body: { telefone } });
  return url;
}

export function gerarPix(): Promise<Assinatura> {
  return apiFetch<Assinatura>("/assinatura/pix", { method: "POST" });
}

export function aplicarCupom(codigo: string): Promise<Assinatura> {
  return apiFetch<Assinatura>("/assinatura/cupom", { method: "POST", body: { codigo } });
}

export function pausarPlano(): Promise<Assinatura> {
  return apiFetch<Assinatura>("/assinatura/pausar", { method: "POST" });
}

export function retomarPlano(): Promise<Assinatura> {
  return apiFetch<Assinatura>("/assinatura/retomar", { method: "POST" });
}

export function cancelarPlano(confirmacao: string): Promise<Assinatura> {
  return apiFetch<Assinatura>("/assinatura/cancelar", { method: "POST", body: { confirmacao } });
}
