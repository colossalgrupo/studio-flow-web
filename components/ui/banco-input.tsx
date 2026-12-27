"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { buscarBancos, rotuloBanco } from "@/lib/bancos";
import { cn } from "@/lib/utils";

/**
 * Campo de busca de banco, por nome ou código. `value` só é preenchido quando um item é
 * escolhido; um banco fora da lista pode ser usado pelo texto digitado.
 */
export function BancoInput({ value, onChange }: { value: string; onChange: (banco: string) => void }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);

  const encontrados = buscarBancos(busca).map(rotuloBanco);
  // Sem resultado, oferece o próprio texto pra não travar o cadastro de quem usa outro banco.
  const semResultado = encontrados.length === 0;
  const opcoes = semResultado ? [busca.trim()].filter(Boolean) : encontrados;

  useEffect(() => {
    const pendente = busca.trim() !== "" && !value;
    inputRef.current?.setCustomValidity(pendente ? "Escolha um banco da lista." : "");
  }, [busca, value]);

  useEffect(() => {
    if (aberto) listaRef.current?.children[ativo]?.scrollIntoView({ block: "nearest" });
  }, [aberto, ativo]);

  function escolher(banco: string) {
    onChange(banco);
    setBusca("");
    setAberto(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberto) return setAberto(true);
      const passo = e.key === "ArrowDown" ? 1 : -1;
      setAtivo((i) => (i + passo + opcoes.length) % (opcoes.length || 1));
    } else if (e.key === "Enter" && aberto && opcoes[ativo]) {
      e.preventDefault();
      escolher(opcoes[ativo]);
    } else if (e.key === "Escape" && aberto) {
      // Fecha só a lista; sem isso o Esc também fecharia o modal.
      e.nativeEvent.stopImmediatePropagation();
      setAberto(false);
    }
  }

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        required
        role="combobox"
        aria-label="Banco"
        aria-expanded={aberto}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={aberto && opcoes[ativo] ? `${id}-${ativo}` : undefined}
        autoComplete="off"
        placeholder="Busque por nome ou código"
        value={value || busca}
        onChange={(e) => {
          // Editar um banco já escolhido volta pra busca, partindo do que foi digitado.
          onChange("");
          setBusca(e.target.value);
          setAtivo(0);
          setAberto(true);
        }}
        onFocus={(e) => e.target.select()}
        onClick={() => setAberto(true)}
        onBlur={() => setAberto(false)}
        onKeyDown={onKeyDown}
      />
      {aberto && opcoes.length > 0 && (
        // Abre pra cima porque o campo fica no fim do formulário.
        <ul
          ref={listaRef}
          id={id}
          role="listbox"
          aria-label="Bancos"
          className="absolute bottom-full z-10 mb-1 max-h-60 w-full overflow-y-auto rounded-lg border border-border bg-surface py-1 text-sm shadow-lg"
        >
          {opcoes.map((opcao, i) => (
            <li
              key={opcao}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === ativo}
              className={cn("cursor-pointer px-3 py-2", i === ativo && "bg-accent text-accent-foreground")}
              // Mantém o foco no campo, senão o blur fecha a lista antes do clique.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setAtivo(i)}
              onClick={() => escolher(opcao)}
            >
              {semResultado ? `Usar "${opcao}" (fora da lista)` : opcao}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
