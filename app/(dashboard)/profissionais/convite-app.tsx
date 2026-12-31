"use client";

import { useState } from "react";
import { enviarConvite, type SituacaoConvite } from "@/services/convites";

const TEXTO: Record<SituacaoConvite, string> = {
  NAO_ENVIADO: "App: sem convite",
  ENVIADO: "App: convite enviado",
  EXPIRADO: "App: convite expirado",
  ATIVO: "App: em uso",
};

export function ConviteApp({
  profissionalId,
  nome,
  situacao,
  onEnviado,
}: {
  profissionalId: string;
  nome: string;
  situacao: SituacaoConvite;
  onEnviado: () => void;
}) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function enviar() {
    setEnviando(true);
    setErro("");
    try {
      await enviarConvite(profissionalId);
      onEnviado();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar o convite.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mt-1 max-w-52 whitespace-normal text-xs text-muted">
      <span>{TEXTO[situacao]}</span>
      {situacao !== "ATIVO" && (
        <button
          type="button"
          onClick={enviar}
          disabled={enviando}
          aria-label={`Enviar convite do app para ${nome}`}
          className="ml-2 font-medium text-accent underline underline-offset-2 disabled:opacity-60"
        >
          {enviando ? "Enviando..." : situacao === "NAO_ENVIADO" ? "Enviar convite" : "Reenviar"}
        </button>
      )}
      {erro && (
        <p role="alert" className="mt-1 text-danger">
          {erro}
        </p>
      )}
    </div>
  );
}
