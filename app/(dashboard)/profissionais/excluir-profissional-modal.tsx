"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { Profissional } from "@/lib/types";
import { removerProfissional } from "@/services/professionals";

export function ExcluirProfissionalModal({
  profissional,
  onClose,
  onExcluido,
}: {
  profissional: Profissional;
  onClose: () => void;
  onExcluido: () => void;
}) {
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function excluir() {
    setErro(null);
    setExcluindo(true);
    try {
      await removerProfissional(profissional.id);
      onExcluido();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível excluir o profissional.");
      setExcluindo(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Excluir profissional">
      <p className="text-sm">
        Excluir <strong>{profissional.nome}</strong>? Essa ação não pode ser desfeita.
      </p>
      {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}
      <div className="flex justify-end gap-2 pt-5">
        <Button variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="danger" onClick={excluir} disabled={excluindo}>
          {excluindo && <Loader2 className="h-4 w-4 animate-spin" />}
          Excluir
        </Button>
      </div>
    </Modal>
  );
}
