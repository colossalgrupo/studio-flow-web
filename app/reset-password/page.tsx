"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { TelaDeAcesso } from "@/components/auth/tela-de-acesso";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { linkDeSenhaValido, redefinirSenha } from "@/services/auth";

/** Destino do link "redefinir senha" enviado por e-mail. */
export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPassword />
    </Suspense>
  );
}

function ResetPassword() {
  const token = useSearchParams().get("token") ?? "";
  const [valido, setValido] = useState<boolean | null>(token ? null : false);
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    linkDeSenhaValido(token)
      .then(setValido)
      .catch(() => setValido(false));
  }, [token]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (senha !== confirmacao) {
      setErro("As duas senhas estão diferentes.");
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      await redefinirSenha(token, senha);
      setPronto(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar a senha.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <TelaDeAcesso titulo="Definir senha">
      {pronto ? (
        <p className="text-sm">Senha salva. Agora é só entrar.</p>
      ) : valido === null ? (
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted" />
      ) : !valido ? (
        <p className="text-sm">
          Este link não vale mais.{" "}
          <Link href="/esqueci-senha" className="text-accent hover:underline">
            Peça um novo
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Nova senha (mínimo 8 caracteres)">
            <PasswordInput autoComplete="new-password" required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} />
          </Field>
          <Field label="Repita a senha">
            <PasswordInput autoComplete="new-password" required minLength={8} value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} />
          </Field>
          {erro && <p className="text-sm text-danger">{erro}</p>}
          <Button type="submit" className="w-full" disabled={enviando}>
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar senha
          </Button>
        </form>
      )}
      <p className="text-center text-sm">
        <Link href="/login" className="text-accent hover:underline">
          Ir para o login
        </Link>
      </p>
    </TelaDeAcesso>
  );
}
