"use client";

import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import type { Profissional } from "@/lib/types";
import { criarHorarioExtra } from "@/services/hours";

export function HorarioExtraModal({
  onClose,
  onCriado,
  profissionais,
  profissionalInicial,
}: {
  onClose: () => void;
  onCriado: () => void;
  profissionais: Profissional[];
  profissionalInicial?: string;
}) {
  const [profissionalId, setProfissionalId] = useState(profissionalInicial ?? profissionais[0]?.id ?? "");
  const [data, setData] = useState(new Date().toLocaleDateString("sv-SE"));
  const [horaInicio, setHoraInicio] = useState("18:00");
  const [horaFim, setHoraFim] = useState("20:00");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (horaInicio >= horaFim) {
      setErro("O início precisa ser antes do fim.");
      return;
    }
    setErro(null);
    setSalvando(true);
    try {
      await criarHorarioExtra({ profissionalId, inicio: `${data}T${horaInicio}:00`, fim: `${data}T${horaFim}:00` });
      onCriado();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar o horário extra.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Adicionar horário extra">
      <form onSubmit={onSubmit} className="space-y-4">
        <p className="text-sm text-muted">
          Abre atendimento fora do horário normal em um dia específico, inclusive em folga ou com o estabelecimento
          fechado.
        </p>
        <Field label="Profissional">
          <Select required value={profissionalId} onChange={(e) => setProfissionalId(e.target.value)}>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Data">
          <Input type="date" required value={data} onChange={(e) => setData(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Início">
            <Input type="time" required value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
          </Field>
          <Field label="Fim">
            <Input type="time" required value={horaFim} onChange={(e) => setHoraFim(e.target.value)} />
          </Field>
        </div>
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando || !profissionalId}>
            {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
            Adicionar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
