"use client";

import { useEffect } from "react";
import { FalhaAoCarregar } from "@/components/mascote/falha";

export default function Erro({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <FalhaAoCarregar onTentarDeNovo={retry} />;
}
