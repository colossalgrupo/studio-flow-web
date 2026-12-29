"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { cn, formatDateTime } from "@/lib/utils";
import { obterConversa, type Interessado, type Mensagem } from "@/services/platform";

export function ConversaModal({ interessado, onClose }: { interessado: Interessado; onClose: () => void }) {
  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    obterConversa(interessado.id)
      .then(setMensagens)
      .catch((err) => setErro(err instanceof Error ? err.message : "Não foi possível abrir a conversa."));
  }, [interessado.id]);

  return (
    <Modal open onClose={onClose} title={`Conversa com ${interessado.nome || interessado.telefone}`}>
      {erro ? (
        <p className="text-sm text-danger">{erro}</p>
      ) : !mensagens ? (
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted" />
      ) : (
        <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
          {mensagens.map((m, i) => (
            <div
              key={i}
              className={cn(
                "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                m.daAna ? "self-end bg-accent/15" : "self-start bg-background",
              )}
            >
              <p className="whitespace-pre-wrap break-words">{m.texto}</p>
              <p className="mt-1 text-xs text-muted">
                {m.daAna ? "Ana" : "Contato"} · {formatDateTime(m.enviadoEm)}
              </p>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
