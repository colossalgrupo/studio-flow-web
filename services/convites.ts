// Convite do profissional para o app dele. Sem API configurada (modo mock) o convite não aparece.
import { apiConfigurada, apiFetch } from "@/lib/api/client";

export type SituacaoConvite = "NAO_ENVIADO" | "ENVIADO" | "EXPIRADO" | "ATIVO";

export interface Convites {
  /** Falso enquanto o app não estiver na loja: o painel esconde o convite. */
  disponivel: boolean;
  situacoes: Record<string, SituacaoConvite>;
}

const INDISPONIVEL: Convites = { disponivel: false, situacoes: {} };

export async function listarConvites(): Promise<Convites> {
  if (!apiConfigurada()) return INDISPONIVEL;
  try {
    return await apiFetch<Convites>("/convites-profissionais");
  } catch {
    // O convite é um complemento: a lista de profissionais não pode cair por causa dele.
    return INDISPONIVEL;
  }
}

export async function enviarConvite(profissionalId: string): Promise<void> {
  await apiFetch(`/profissionais/${profissionalId}/convite`, { method: "POST" });
}
