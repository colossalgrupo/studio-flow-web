// O cartão é cifrado aqui, além do HTTPS, do mesmo jeito que no aplicativo: um AES-256-GCM novo
// a cada envio, com a chave dele cifrada por RSA-OAEP. Só o servidor abre.

export interface CartaoDigitado {
  nome: string;
  numero: string;
  mesValidade: number;
  anoValidade: number;
  cvv: string;
}

function paraBase64(dados: ArrayBuffer | Uint8Array): string {
  return btoa(String.fromCharCode(...new Uint8Array(dados)));
}

/** [contexto] entra como dado autenticado: o pacote de uma conta não serve para outra. */
export async function cifrarCartao(cartao: CartaoDigitado, chavePublica: string, contexto: string): Promise<string> {
  const der = Uint8Array.from(atob(chavePublica), (c) => c.charCodeAt(0));
  const rsa = await crypto.subtle.importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const chave = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, rsa, await crypto.subtle.exportKey("raw", aes));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const texto = new TextEncoder();
  const dados = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: texto.encode(contexto) },
    aes,
    texto.encode(JSON.stringify(cartao)),
  );
  return ["v1", paraBase64(chave), paraBase64(iv), paraBase64(dados)].join(".");
}
