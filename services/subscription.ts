// Assinatura do plano: primeiro pagamento, forma de pagamento, pausa, cancelamento e estorno.
// Só existe com a API real; no modo de demonstração não há cobrança.
import { apiConfigurada, apiFetch } from "@/lib/api/client";
import { cifrarCartao, type CartaoDigitado } from "@/lib/cartao";

export type StatusAssinatura =
  | "AGUARDANDO_PAGAMENTO" | "EM_TESTE" | "ATIVA" | "PAUSADA" | "SUSPENSA" | "INADIMPLENTE" | "CANCELADA";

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
  cartaoFinal?: string | null;
  cartaoBandeira?: string | null;
  pixAutorizado: boolean;
  /** Conta que ocupou uma vaga de fundador: 3 meses sem mensalidade. */
  fundador?: boolean;
  pix: { payload: string; imagemBase64: string | null; automatico?: boolean } | null;
  pausaAte: string | null;
  excluirDadosEm: string | null;
  /** Enquanto preenchido, cancelar devolve o valor pago. */
  reembolsoAte?: string | null;
  estornoPendente?: boolean;
  estornadoEm?: string | null;
  dadosCobranca?: DadosCobranca | null;
}

export interface DadosCobranca {
  cpfCnpj: string;
  telefone: string;
  cep: string;
  logradouro: string;
  numero: string;
  bairro: string;
}

export function salvarDadosCobranca(dados: DadosCobranca): Promise<Assinatura> {
  return apiFetch<Assinatura>("/assinatura/dados-cobranca", { method: "PUT", body: dados });
}

/** Troca o plano antes de existir um estabelecimento. */
export function alterarPlanoDaConta(planoId: string): Promise<Assinatura> {
  return apiFetch<Assinatura>("/assinatura/plano", { method: "PUT", body: { planoId } });
}

export async function obterAssinatura(): Promise<Assinatura | null> {
  if (!apiConfigurada()) return null;
  try {
    return await apiFetch<Assinatura>("/assinatura");
  } catch {
    return null;
  }
}

/** Cifra o cartão com a chave do servidor e envia. O número não fica guardado em lugar nenhum. */
export async function pagarComCartao(cartao: CartaoDigitado, email: string): Promise<Assinatura> {
  const { chave } = await apiFetch<{ chave: string }>("/app/cartao/chave", { autenticado: false });
  const cartaoCifrado = await cifrarCartao(cartao, chave, `assinatura:${email}`);
  return apiFetch<Assinatura>("/assinatura/cartao", { method: "POST", body: { cartaoCifrado } });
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
