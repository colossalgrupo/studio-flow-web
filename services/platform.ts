// Gestão da plataforma (só para o administrador). Sem dados de demonstração:
// são contatos reais, então tudo vem da API.
import { apiFetch } from "@/lib/api/client";

export type StatusInteressado = "NOVO" | "EM_CONVERSA" | "QUER_COMECAR" | "CADASTRADO" | "SEM_INTERESSE";

export interface DadosInteressado {
  telefone: string;
  nome: string;
  negocio: string;
  cidade: string;
  uf: string;
  observacoes: string;
  status: StatusInteressado;
}

export interface Interessado extends DadosInteressado {
  id: string;
  origem: "WHATSAPP" | "MANUAL";
  criadoEm: string;
  ultimaConversaEm: string | null;
}

export interface Mensagem {
  daAna: boolean;
  texto: string;
  enviadoEm: string;
}

export interface Praca {
  nome: string;
  uf: string | null;
  meta: number;
  cadastrados: number;
  interessados: number;
}

export interface Resumo {
  pracas: Praca[];
  totalInteressados: number;
  interessadosSemCidade: number;
  totalEstabelecimentos: number;
  vagasFundadorUsadas: number;
  vagasFundadorTotal: number;
}

export const obterResumo = () => apiFetch<Resumo>("/admin/resumo");

export const listarInteressados = () => apiFetch<Interessado[]>("/admin/interessados");

export const salvarInteressado = (id: string | null, dados: DadosInteressado) =>
  apiFetch<Interessado>(id ? `/admin/interessados/${id}` : "/admin/interessados", {
    method: id ? "PUT" : "POST",
    body: dados,
  });

export const obterConversa = (id: string) => apiFetch<Mensagem[]>(`/admin/interessados/${id}/conversa`);

export type TipoTestador = "CLIENTE" | "PROFISSIONAL" | "AMBOS";

/** Quem pediu à Ana, no WhatsApp, para testar os apps. */
export interface Testador {
  id: string;
  telefone: string;
  nome: string;
  email: string;
  tipo: TipoTestador;
  convidado: boolean;
  criadoEm: string;
}

export const listarTestadores = () => apiFetch<Testador[]>("/admin/testadores");

export const marcarConvite = (id: string, convidado: boolean) =>
  apiFetch<Testador>(`/admin/testadores/${id}/convite`, { method: "PUT", body: { convidado } });

export type TipoDesconto = "PERCENTUAL" | "VALOR";

export interface DadosCupom {
  codigo: string;
  tipo: TipoDesconto;
  valor: number;
  validade: string; // yyyy-MM-dd
  /** Quantas mensalidades têm o desconto; null = todas. */
  meses: number | null;
  /** Só para quem ainda não pagou nenhuma mensalidade. */
  somenteNovos: boolean;
  /** Nomes dos planos em que o desconto vale; vazio = todos. */
  planos: string[];
}

export interface Cupom extends DadosCupom {
  vencido: boolean;
  /** Quantas contas já resgataram. */
  usos: number;
}

export const listarCupons = () => apiFetch<Cupom[]>("/admin/cupons");

export const salvarCupom = (codigoAtual: string | null, dados: DadosCupom) =>
  apiFetch<Cupom>(codigoAtual ? `/admin/cupons/${encodeURIComponent(codigoAtual)}` : "/admin/cupons", {
    method: codigoAtual ? "PUT" : "POST",
    body: dados,
  });

export const excluirCupom = (codigo: string) =>
  apiFetch<void>(`/admin/cupons/${encodeURIComponent(codigo)}`, { method: "DELETE" });
