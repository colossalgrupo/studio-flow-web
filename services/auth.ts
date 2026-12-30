// Serviço de autenticação.
// Chama a API real do Studio Schedulle (POST /auth/login, GET /auth/me) quando
// NEXT_PUBLIC_API_URL está configurada; caso contrário usa dados mockados,
// para o painel continuar funcionando de forma independente (ver README).
import { ApiError, apiConfigurada, apiFetch } from "@/lib/api/client";
import { definirEstabelecimentoAtivo } from "@/lib/auth/storage";
import { delay } from "@/lib/mock/delay";
import { USUARIO_ATUAL } from "@/lib/mock/seed";
import type { Usuario } from "@/lib/types";

export { AUTH_TOKEN_KEY, AUTH_USER_KEY } from "@/lib/auth/storage";

export interface LoginPayload {
  email: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  usuario: Usuario;
}

type TipoPerfil = "EMPREENDEDOR" | "CLIENTE" | "ADMIN";

interface BackendAuthResponse {
  token: string;
  tipoPerfil: TipoPerfil;
  nome: string;
  email: string;
  planoPreferido?: string | null;
}

interface BackendMeResponse {
  id: string;
  nome: string;
  email: string;
  tipoPerfil: TipoPerfil;
  planoPreferido?: string | null;
}

/** Busca o nome do estabelecimento para exibir no painel; tolera o empreendedor ainda não ter cadastrado um. */
async function obterNomeDoNegocio(tokenOverride?: string): Promise<string> {
  try {
    const estabelecimento = await apiFetch<{ nome: string }>("/estabelecimentos/me", { tokenOverride });
    return estabelecimento.nome;
  } catch (err) {
    // Só "não existe" leva ao cadastro; falha do servidor não pode parecer conta sem negócio.
    if (err instanceof ApiError && err.status === 404) return "";
    throw err;
  }
}

/** O painel é do empreendedor (e do administrador da plataforma) — cliente final usa o app mobile. */
function garantirAcessoAoPainel(tipoPerfil: TipoPerfil) {
  if (tipoPerfil === "CLIENTE") {
    throw new Error("Esta é a área de gestão do empreendedor. Use o app Studio Schedulle para clientes.");
  }
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  definirEstabelecimentoAtivo(null);
  if (apiConfigurada()) {
    try {
      const resposta = await apiFetch<BackendAuthResponse>("/auth/login", {
        method: "POST",
        body: payload,
        autenticado: false,
      });
      garantirAcessoAoPainel(resposta.tipoPerfil);
      const admin = resposta.tipoPerfil === "ADMIN";
      const negocio = admin ? "" : await obterNomeDoNegocio(resposta.token);
      const usuario: Usuario = {
        id: resposta.email,
        nome: resposta.nome,
        email: resposta.email,
        negocio,
        admin,
        planoPreferido: resposta.planoPreferido ?? undefined,
      };
      return { token: resposta.token, usuario };
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 400)) {
        throw new Error("Credenciais inválidas. Verifique o e-mail e a senha.");
      }
      throw err;
    }
  }

  const { email, senha } = payload;
  if (!email.includes("@") || senha.length < 4) {
    await delay(null, 400);
    throw new Error("Credenciais inválidas. Verifique o e-mail e a senha.");
  }
  return delay(
    {
      token: `mock-jwt-token.${btoa(email)}.${Date.now()}`,
      usuario: { ...USUARIO_ATUAL, email },
    },
    500,
  );
}

/** Valida a sessão atual junto ao backend e devolve os dados atualizados do usuário. */
export async function obterUsuarioLogado(): Promise<Usuario> {
  if (apiConfigurada()) {
    const me = await apiFetch<BackendMeResponse>("/auth/me");
    garantirAcessoAoPainel(me.tipoPerfil);
    const admin = me.tipoPerfil === "ADMIN";
    const negocio = admin ? "" : await obterNomeDoNegocio();
    return { id: me.id, nome: me.nome, email: me.email, negocio, admin, planoPreferido: me.planoPreferido ?? undefined };
  }
  return delay(USUARIO_ATUAL, 200);
}

/** Confirma o e-mail com o código de 6 dígitos e já devolve uma sessão autenticada. */
export async function confirmarCadastro(email: string, codigo: string): Promise<LoginResponse> {
  definirEstabelecimentoAtivo(null);
  const resposta = await apiFetch<BackendAuthResponse>("/auth/confirmar-cadastro", {
    method: "POST",
    body: { email, codigo },
    autenticado: false,
  });
  return sessaoDe(resposta);
}

export async function reenviarCodigo(email: string): Promise<void> {
  await apiFetch("/auth/resend-verification", { method: "POST", body: { email }, autenticado: false });
}

/** Links de confirmação enviados antes do código continuam valendo. */
export async function verificarEmail(token: string): Promise<LoginResponse> {
  definirEstabelecimentoAtivo(null);
  const resposta = await apiFetch<BackendAuthResponse>(`/auth/verify-email?token=${encodeURIComponent(token)}`, {
    autenticado: false,
  });
  return sessaoDe(resposta);
}

async function sessaoDe(resposta: BackendAuthResponse): Promise<LoginResponse> {
  garantirAcessoAoPainel(resposta.tipoPerfil);
  const negocio = await obterNomeDoNegocio(resposta.token);
  const usuario: Usuario = {
    id: resposta.email,
    nome: resposta.nome,
    email: resposta.email,
    negocio,
    planoPreferido: resposta.planoPreferido ?? undefined,
  };
  return { token: resposta.token, usuario };
}

export async function pedirRedefinicaoDeSenha(email: string): Promise<void> {
  if (!apiConfigurada()) return delay(undefined, 400);
  await apiFetch("/auth/forgot-password", { method: "POST", body: { email }, autenticado: false });
}

export async function linkDeSenhaValido(token: string): Promise<boolean> {
  if (!apiConfigurada()) return delay(true, 200);
  const resposta = await apiFetch<{ valid: boolean }>(
    `/auth/reset-password/validate?token=${encodeURIComponent(token)}`,
    { autenticado: false },
  );
  return resposta.valid;
}

export async function redefinirSenha(token: string, newPassword: string): Promise<void> {
  if (!apiConfigurada()) return delay(undefined, 400);
  await apiFetch("/auth/reset-password", { method: "POST", body: { token, newPassword }, autenticado: false });
}

export async function logout(): Promise<void> {
  // O backend usa JWT stateless — não existe endpoint de logout, a sessão é
  // encerrada localmente (ver lib/auth/storage.ts).
  return delay(undefined, 150);
}
