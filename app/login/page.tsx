"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useAuth } from "@/lib/auth/context";
import { apiConfigurada } from "@/lib/api/client";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const { entrar, usuario, autenticado, carregando } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const destino = searchParams.get("redirect") || (usuario?.admin ? "/admin" : "/dashboard");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!carregando && autenticado) router.replace(destino);
  }, [carregando, autenticado, router, destino]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      // O redirecionamento sai do efeito acima, que já sabe qual é o perfil.
      await entrar({ email, senha });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/brand/logo.svg" alt="" width={144} height={130} className="mx-auto mb-3 dark:hidden" />
          <Image src="/brand/logo-on-dark.svg" alt="" width={144} height={130} className="mx-auto mb-3 hidden dark:block" />
          <h1 className="sr-only">Studio Schedulle</h1>
          <p className="mt-1 text-sm text-muted">Painel de gestão para o seu negócio</p>
        </div>

        {searchParams.has("estorno") && (
          <p role="status" className="mb-4 rounded-lg bg-accent/10 p-3 text-sm">
            Cancelamento recebido. O valor pago será devolvido e enviamos a confirmação para o seu e-mail.
          </p>
        )}

        <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-sm">
          <Field label="E-mail">
            <Input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@seunegocio.com.br"
            />
          </Field>
          <Field label="Senha">
            <PasswordInput
              autoComplete="current-password"
              required
              minLength={4}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
            />
          </Field>

          {erro && (
            <div className="flex items-start gap-2 rounded-lg bg-danger/10 p-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{erro}</span>
            </div>
          )}
          {erro?.startsWith("Verifique seu e-mail") && (
            <p className="text-center text-sm">
              <Link href={`/confirmar-email?email=${encodeURIComponent(email)}`} className="text-accent hover:underline">
                Confirmar meu e-mail com o código
              </Link>
            </p>
          )}

          <Button type="submit" className="w-full" disabled={enviando}>
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            Entrar
          </Button>

          <p className="text-center text-sm">
            <Link href="/esqueci-senha" className="text-accent hover:underline">
              Esqueci minha senha
            </Link>
          </p>

          {!apiConfigurada() && (
            <p className="text-center text-xs text-muted">
              Ambiente de demonstração — qualquer e-mail e senha (mín. 4 caracteres) funcionam.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
