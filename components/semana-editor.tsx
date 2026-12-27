"use client";

import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DIAS_SEMANA, type DiaSemana, type Intervalo } from "@/lib/horarios";

/** Edita os períodos de cada dia. Um segundo período serve para o intervalo de almoço. */
export function SemanaEditor({
  semana,
  onChange,
  diaDesmarcado = "Fechado",
}: {
  semana: Intervalo[];
  onChange: (semana: Intervalo[]) => void;
  diaDesmarcado?: string;
}) {
  const alterar = (alvo: Intervalo, campo: "horaInicio" | "horaFim", valor: string) =>
    onChange(semana.map((i) => (i === alvo ? { ...i, [campo]: valor } : i)));

  const adicionar = (diaSemana: DiaSemana, horaInicio: string, horaFim: string) =>
    onChange([...semana, { diaSemana, horaInicio, horaFim }]);

  return (
    <div className="divide-y divide-border">
      {DIAS_SEMANA.map(({ valor, nome }) => {
        const periodos = semana.filter((i) => i.diaSemana === valor);
        return (
          <div key={valor} className="flex flex-wrap items-start gap-3 py-2.5">
            <label className="flex h-10 w-28 items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="h-4 w-4 accent-accent"
                checked={periodos.length > 0}
                onChange={(e) =>
                  e.target.checked
                    ? adicionar(valor, "09:00", "18:00")
                    : onChange(semana.filter((i) => i.diaSemana !== valor))
                }
              />
              {nome}
            </label>
            {periodos.length === 0 ? (
              <span className="flex h-10 items-center text-sm text-muted">{diaDesmarcado}</span>
            ) : (
              <div className="space-y-2">
                {periodos.map((periodo, n) => (
                  <div key={n} className="flex items-center gap-2">
                    <Input
                      type="time"
                      required
                      aria-label={`${nome}: início`}
                      className="w-28"
                      value={periodo.horaInicio}
                      onChange={(e) => alterar(periodo, "horaInicio", e.target.value)}
                    />
                    <span className="text-sm text-muted">às</span>
                    <Input
                      type="time"
                      required
                      aria-label={`${nome}: fim`}
                      className="w-28"
                      value={periodo.horaFim}
                      onChange={(e) => alterar(periodo, "horaFim", e.target.value)}
                    />
                    {n > 0 && (
                      <button
                        type="button"
                        aria-label={`Remover período de ${nome}`}
                        className="rounded-md p-1 text-muted hover:text-foreground"
                        onClick={() => onChange(semana.filter((i) => i !== periodo))}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                {periodos.length === 1 && (
                  <button
                    type="button"
                    className="flex items-center gap-1 text-xs font-medium text-accent"
                    onClick={() => adicionar(valor, "", "")}
                  >
                    <Plus className="h-3 w-3" />
                    Outro período (ex.: depois do almoço)
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
