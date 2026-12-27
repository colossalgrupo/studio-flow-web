export const DIAS_SEMANA = [
  { valor: "SEGUNDA", nome: "Segunda" },
  { valor: "TERCA", nome: "Terça" },
  { valor: "QUARTA", nome: "Quarta" },
  { valor: "QUINTA", nome: "Quinta" },
  { valor: "SEXTA", nome: "Sexta" },
  { valor: "SABADO", nome: "Sábado" },
  { valor: "DOMINGO", nome: "Domingo" },
] as const;

export type DiaSemana = (typeof DIAS_SEMANA)[number]["valor"];

export interface Intervalo {
  diaSemana: DiaSemana;
  horaInicio: string; // HH:mm
  horaFim: string; // HH:mm
}

/** Devolve a mensagem do primeiro problema da semana, ou null se estiver certa. */
export function erroDaSemana(semana: Intervalo[]): string | null {
  for (const { valor, nome } of DIAS_SEMANA) {
    const doDia = semana.filter((i) => i.diaSemana === valor).sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
    if (doDia.some((i) => !i.horaInicio || !i.horaFim || i.horaInicio >= i.horaFim)) {
      return `${nome}: o início precisa ser antes do fim.`;
    }
    if (doDia.some((i, n) => n > 0 && i.horaInicio < doDia[n - 1].horaFim)) {
      return `${nome}: os períodos se sobrepõem.`;
    }
  }
  return null;
}
