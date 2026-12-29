"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import type { Profissional, Servico } from "@/lib/types";
import { atualizarServico, criarServico } from "@/services/services";

export function NovoServicoModal({
  open,
  onClose,
  onCriado,
  profissionais,
  servico,
}: {
  open: boolean;
  onClose: () => void;
  onCriado: () => void;
  profissionais: Profissional[];
  /** Preenchido quando o formulário edita um serviço existente. */
  servico: Servico | null;
}) {
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [duracao, setDuracao] = useState(60);
  const [preco, setPreco] = useState(100);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setNome(servico?.nome ?? "");
    setCategoria(servico?.categoria ?? "");
    setDuracao(servico?.duracaoMinutos ?? 60);
    setPreco(servico?.precoBase ?? 100);
    setSelecionados(servico?.profissionaisIds ?? []);
    setErro(null);
  }, [open, servico]);

  function toggle(id: string) {
    setSelecionados((atual) => (atual.includes(id) ? atual.filter((s) => s !== id) : [...atual, id]));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    try {
      const dados = {
        nome,
        categoria,
        duracaoMinutos: duracao,
        precoBase: preco,
        // Quem foi excluído não volta junto na edição.
        profissionaisIds: selecionados.filter((id) => profissionais.some((p) => p.id === id)),
      };
      if (servico) await atualizarServico(servico.id, dados);
      else await criarServico({ ...dados, ativo: true });
      onCriado();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o serviço.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={servico ? "Editar serviço" : "Novo serviço"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Nome do serviço">
          <Input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Corte + escova" />
        </Field>
        <Field label="Categoria">
          <Input required value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Ex.: Cabelo" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Duração (min)">
            <Input type="number" min={5} required value={duracao} onChange={(e) => setDuracao(Number(e.target.value))} />
          </Field>
          <Field label="Preço-base (R$)">
            <Input type="number" min={0} step="0.01" required value={preco} onChange={(e) => setPreco(Number(e.target.value))} />
          </Field>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium">Profissionais vinculados</p>
          <div className="flex flex-wrap gap-2 rounded-lg border border-border p-3">
            {profissionais.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => toggle(p.id)}
                className={
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors " +
                  (selecionados.includes(p.id)
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-background text-foreground hover:bg-surface")
                }
              >
                {p.nome}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">Sem ninguém selecionado, o app mostra todos os profissionais.</p>
        </div>

        {erro && <p className="text-sm text-danger">{erro}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando}>
            {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar serviço
          </Button>
        </div>
      </form>
    </Modal>
  );
}
