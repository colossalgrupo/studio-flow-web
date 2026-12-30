"use client";

import { Field, Input } from "@/components/ui/input";
import type { CartaoDigitado } from "@/lib/cartao";

export interface CartaoNoFormulario {
  nome: string;
  numero: string;
  validade: string;
  cvv: string;
}

export const CARTAO_VAZIO: CartaoNoFormulario = { nome: "", numero: "", validade: "", cvv: "" };

/** Devolve o cartão pronto para cifrar, ou a mensagem do que está errado. */
export function lerCartao(c: CartaoNoFormulario): CartaoDigitado | string {
  const numero = c.numero.replace(/\D/g, "");
  const [mes, ano] = c.validade.split("/").map(Number);
  if (!c.nome.trim()) return "Informe o nome impresso no cartão.";
  if (numero.length < 13) return "Confira o número do cartão.";
  if (!mes || mes > 12 || ano === undefined || Number.isNaN(ano) || c.validade.length !== 5) return "Confira a validade do cartão.";
  if (c.cvv.length < 3) return "Confira o CVV.";
  return { nome: c.nome.trim(), numero, mesValidade: mes, anoValidade: 2000 + ano, cvv: c.cvv };
}

const digitos = (v: string, maximo: number) => v.replace(/\D/g, "").slice(0, maximo);

export function CartaoCampos({ cartao, onMudar }: { cartao: CartaoNoFormulario; onMudar: (c: CartaoNoFormulario) => void }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="col-span-2">
        <Field label="Nome impresso no cartão">
          <Input required autoComplete="cc-name" value={cartao.nome} onChange={(e) => onMudar({ ...cartao, nome: e.target.value })} />
        </Field>
      </div>
      <div className="col-span-2">
        <Field label="Número do cartão">
          <Input
            required
            autoComplete="cc-number"
            inputMode="numeric"
            placeholder="0000 0000 0000 0000"
            value={cartao.numero}
            onChange={(e) => onMudar({ ...cartao, numero: digitos(e.target.value, 19).replace(/(\d{4})(?=\d)/g, "$1 ") })}
          />
        </Field>
      </div>
      <Field label="Validade">
        <Input
          required
          autoComplete="cc-exp"
          inputMode="numeric"
          placeholder="MM/AA"
          value={cartao.validade}
          onChange={(e) => {
            // O preenchimento automático costuma mandar o ano com 4 dígitos.
            const bruto = e.target.value.replace(/\D/g, "");
            const d = bruto.length === 6 ? bruto.slice(0, 2) + bruto.slice(4) : bruto.slice(0, 4);
            onMudar({ ...cartao, validade: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
          }}
        />
      </Field>
      <Field label="CVV">
        <Input
          required
          autoComplete="cc-csc"
          inputMode="numeric"
          value={cartao.cvv}
          onChange={(e) => onMudar({ ...cartao, cvv: digitos(e.target.value, 4) })}
        />
      </Field>
    </div>
  );
}
