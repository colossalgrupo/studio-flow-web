import type { StatusInteressado } from "@/services/platform";

export const STATUS: Record<StatusInteressado, { label: string; tone: "neutral" | "accent" | "gold" | "success" | "danger" }> = {
  NOVO: { label: "Novo", tone: "gold" },
  EM_CONVERSA: { label: "Em conversa", tone: "neutral" },
  QUER_COMECAR: { label: "Quer começar", tone: "accent" },
  CADASTRADO: { label: "Cadastrado", tone: "success" },
  SEM_INTERESSE: { label: "Sem interesse", tone: "danger" },
};
