import { useCallback, useEffect, useState } from "react";

/**
 * Busca os dados de uma tela. `carregando` só termina quando a chamada volta, com sucesso ou não.
 * `buscar` precisa ser estável (função fora do componente ou em `useCallback`).
 */
export function useCarregamento<T>(buscar: () => Promise<T>) {
  const [dados, setDados] = useState<T | null>(null);
  const [falha, setFalha] = useState<unknown>(null);
  const [carregando, setCarregando] = useState(true);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;
    buscar()
      .then((resposta) => {
        if (!cancelado) setDados(resposta);
      })
      .catch((erro) => {
        if (!cancelado) setFalha(erro ?? new Error());
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [buscar, tentativa]);

  const recarregar = useCallback(() => {
    setCarregando(true);
    setFalha(null);
    setTentativa((n) => n + 1);
  }, []);

  return { dados, setDados, carregando, falha, recarregar };
}
