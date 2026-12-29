"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TelaDeAcesso } from "@/components/auth/tela-de-acesso";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { pedirRedefinicaoDeSenha } from "@/services/auth";

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await pedirRedefinicaoDeSenha(email.trim());
      setEnviado(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível enviar o e-mail.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <TelaDeAcesso titulo="Criar uma nova senha">
      {enviado ? (
        <p className="text-sm">
          Se este e-mail estiver cadastrado, você vai receber um link para definir a senha. Ele vale por 2 horas.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="E-mail da conta">
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {erro && <p className="text-sm text-danger">{erro}</p>}
          <Button type="submit" className="w-full" disabled={enviando}>
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            Enviar link
          </Button>
        </form>
      )}
      <p className="text-center text-sm">
        <Link href="/login" className="text-accent hover:underline">
          Voltar para o login
        </Link>
      </p>
    </TelaDeAcesso>
  );
}
