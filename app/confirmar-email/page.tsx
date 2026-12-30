"use client";

import Image from "next/image";
import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/context";
import { confirmarCadastro, reenviarCodigo } from "@/services/auth";
import { obterAssinatura } from "@/services/subscription";

/** O servidor ignora pedidos de código com menos de 45 s de intervalo. */
const ESPERA_REENVIO = 45;

export default function ConfirmarEmailPage() {
  return (
    <Suspense>
      <ConfirmarEmail />
    </Suspense>
  );
}

function ConfirmarEmail() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { definirSessao } = useAuth();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [espera, setEspera] = useState(0);

  useEffect(() => {
    if (espera === 0) return;
    const relogio = setTimeout(() => setEspera(espera - 1), 1000);
    return () => clearTimeout(relogio);
  }, [espera]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setAviso(null);
    setEnviando(true);
    try {
      const { token, usuario } = await confirmarCadastro(email.trim(), codigo);
      definirSessao(token, usuario);
      const assinatura = await obterAssinatura();
      router.replace(assinatura?.cobrancaAtiva && assinatura.bloqueada ? "/pagamento" : "/onboarding");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível confirmar seu e-mail.");
      setEnviando(false);
    }
  }

  async function reenviar() {
    setErro(null);
    setAviso(null);
    try {
      await reenviarCodigo(email.trim());
      setAviso("Se o cadastro está pendente, um novo código chega em instantes.");
      setEspera(ESPERA_REENVIO);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível reenviar o código.");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src="/brand/mark.svg" alt="" width={58} height={48} className="mx-auto mb-3" />
          <h1 className="text-2xl font-semibold tracking-tight">Confirme seu e-mail</h1>
          <p className="mt-1 text-sm text-muted">Enviamos um código de 6 dígitos. Ele vale por 15 minutos.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-sm">
          <Field label="E-mail">
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Código">
            <Input
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="text-center text-lg tracking-[0.5em]"
            />
          </Field>

          {erro && (
            <div className="flex items-start gap-2 rounded-lg bg-danger/10 p-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{erro}</span>
            </div>
          )}
          {aviso && <p className="rounded-lg bg-accent/10 p-3 text-sm">{aviso}</p>}

          <Button type="submit" className="w-full" disabled={enviando || codigo.length !== 6}>
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmar
          </Button>
          <Button type="button" variant="ghost" className="w-full" disabled={!email.trim() || espera > 0} onClick={reenviar}>
            {espera > 0 ? `Reenviar código em ${espera} s` : "Reenviar código"}
          </Button>
        </form>
      </div>
    </div>
  );
}
