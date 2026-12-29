"use client";

import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { salvarCupom, type Cupom, type TipoDesconto } from "@/services/platform";

const PLANOS = ["Standard", "Black", "Diamond"];

/** Novo cupom (`cupom` nulo) ou edição. Monte com `key` para reiniciar o formulário. */
export function CupomModal({
  cupom,
  onClose,
  onSalvo,
}: {
  cupom: Cupom | null;
  onClose: () => void;
  onSalvo: () => void;
}) {
  const [codigo, setCodigo] = useState(cupom?.codigo ?? "");
  const [tipo, setTipo] = useState<TipoDesconto>(cupom?.tipo ?? "PERCENTUAL");
  const [valor, setValor] = useState(cupom ? String(cupom.valor) : "");
  const [validade, setValidade] = useState(cupom?.validade ?? "");
  /** Vazio = todas as mensalidades. */
  const [meses, setMeses] = useState(cupom ? String(cupom.meses ?? "") : "1");
  const [somenteNovos, setSomenteNovos] = useState(cupom?.somenteNovos ?? false);
  /** Nenhum marcado = todos os planos. */
  const [planos, setPlanos] = useState<string[]>(cupom?.planos ?? []);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await salvarCupom(cupom?.codigo ?? null, {
        codigo,
        tipo,
        valor: Number(valor),
        validade,
        meses: meses ? Number(meses) : null,
        somenteNovos,
        planos,
      });
      onSalvo();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar.");
      setEnviando(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={cupom ? "Editar cupom" : "Novo cupom"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Código">
          <Input
            required
            minLength={3}
            maxLength={30}
            pattern="[A-Z0-9_\-]+"
            title="Letras e números, sem espaços nem acentos"
            placeholder="Ex.: BEMVINDO20"
            readOnly={cupom !== null}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de desconto">
            <Select value={tipo} onChange={(e) => setTipo(e.target.value as TipoDesconto)}>
              <option value="PERCENTUAL">Porcentagem (%)</option>
              <option value="VALOR">Valor (R$)</option>
            </Select>
          </Field>
          <Field label={tipo === "PERCENTUAL" ? "Desconto (%)" : "Desconto (R$)"}>
            <Input
              required
              type="number"
              min="0.01"
              max={tipo === "PERCENTUAL" ? "99" : "99999"}
              step="0.01"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pode ser usado até">
            <Input required type="date" value={validade} onChange={(e) => setValidade(e.target.value)} />
          </Field>
          <Field label="Mensalidades com desconto">
            <Input
              type="number"
              min="1"
              max="36"
              step="1"
              placeholder="Todas"
              value={meses}
              onChange={(e) => setMeses(e.target.value)}
            />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Planos (nenhum marcado = todos)</legend>
          <div className="flex flex-wrap gap-4">
            {PLANOS.map((plano) => (
              <label key={plano} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--accent)]"
                  checked={planos.includes(plano)}
                  onChange={(e) =>
                    setPlanos((atual) => (e.target.checked ? [...atual, plano] : atual.filter((p) => p !== plano)))
                  }
                />
                {plano}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--accent)]"
            checked={somenteNovos}
            onChange={(e) => setSomenteNovos(e.target.checked)}
          />
          Só para assinante novo (que ainda não pagou nenhuma mensalidade)
        </label>
        <p className="text-xs text-muted">
          Deixe as mensalidades em branco para o desconto valer sempre. A mensalidade nunca fica abaixo de R$ 5,00.
          {cupom && " A mudança vale só para quem resgatar daqui em diante."}
        </p>
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={enviando}>
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
