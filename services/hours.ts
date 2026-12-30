// Funcionamento e regras de cancelamento do estabelecimento, jornada e horários extras.
import { apiConfigurada, apiFetch } from "@/lib/api/client";
import type { Intervalo } from "@/lib/horarios";
import { delay } from "@/lib/mock/delay";

export interface PoliticaCancelamento {
  reembolso48h: number; // % devolvido com 48h ou mais de antecedência
  reembolso24h: number; // entre 24h e 48h
  reembolsoMenos24h: number;
}

export interface GestaoEstabelecimento {
  funcionamento: Intervalo[];
  politicaCancelamento: PoliticaCancelamento | null;
  /** Só leitura. */
  contaRecebimento?: boolean;
  /** Só leitura: por que a conta não foi criada. */
  contaRecebimentoMotivo?: string | null;
}

export interface HorarioExtra {
  id: string;
  profissionalId: string;
  inicio: string;
  fim: string;
}

let gestao: GestaoEstabelecimento = { funcionamento: [], politicaCancelamento: null };
let extras: HorarioExtra[] = [];
const jornadas = new Map<string, Intervalo[]>();

/** O backend manda HH:mm:ss; a tela trabalha com HH:mm. */
const curto = (i: Intervalo): Intervalo => ({
  diaSemana: i.diaSemana,
  horaInicio: i.horaInicio.slice(0, 5),
  horaFim: i.horaFim.slice(0, 5),
});

export async function obterGestao(): Promise<GestaoEstabelecimento> {
  if (!apiConfigurada()) return delay(gestao);
  const g = await apiFetch<GestaoEstabelecimento>("/estabelecimentos/me/gestao");
  return { ...g, funcionamento: g.funcionamento.map(curto) };
}

export async function salvarGestao(nova: GestaoEstabelecimento): Promise<void> {
  if (!apiConfigurada()) {
    gestao = nova;
    return delay(undefined);
  }
  await apiFetch<unknown>("/estabelecimentos/me/gestao", { method: "PUT", body: nova });
}

export interface ContaRecebimentoInput {
  cpfCnpj?: string;
  dataNascimento?: string;
  companyType?: string;
  email?: string;
  telefone?: string;
}

export async function criarContaRecebimento(input: ContaRecebimentoInput): Promise<void> {
  if (!apiConfigurada()) return delay(undefined);
  await apiFetch<unknown>("/estabelecimentos/me/gestao/conta-recebimento", { method: "POST", body: input });
}

/** Vazia quando o profissional segue o horário do estabelecimento. */
export async function obterJornada(profissionalId: string): Promise<Intervalo[]> {
  if (!apiConfigurada()) return delay(jornadas.get(profissionalId) ?? []);
  const lista = await apiFetch<Intervalo[]>(`/horarios/profissional/${profissionalId}`);
  return lista.map(curto);
}

export async function salvarJornada(profissionalId: string, semana: Intervalo[]): Promise<void> {
  if (!apiConfigurada()) {
    jornadas.set(profissionalId, semana);
    return delay(undefined);
  }
  await apiFetch<unknown>(`/horarios/profissional/${profissionalId}`, { method: "PUT", body: semana });
}

export async function listarHorariosExtras(): Promise<HorarioExtra[]> {
  if (!apiConfigurada()) return delay([...extras]);
  return apiFetch<HorarioExtra[]>("/horarios-extras");
}

export async function criarHorarioExtra(input: Omit<HorarioExtra, "id">): Promise<void> {
  if (!apiConfigurada()) {
    extras = [...extras, { ...input, id: `e${Date.now()}` }];
    return delay(undefined);
  }
  await apiFetch<unknown>("/horarios-extras", { method: "POST", body: input });
}

export async function removerHorarioExtra(id: string): Promise<void> {
  if (!apiConfigurada()) {
    extras = extras.filter((e) => e.id !== id);
    return delay(undefined);
  }
  await apiFetch<void>(`/horarios-extras/${id}`, { method: "DELETE" });
}
