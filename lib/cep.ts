// Endereço a partir do CEP, pela ViaCEP (base gratuita; a API oficial dos Correios exige contrato).

export interface EnderecoDoCep {
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
}

/** Máscara 00000-000. */
export function formatarCep(valorDigitado: string): string {
  const digitos = valorDigitado.replace(/\D/g, "").slice(0, 8);
  return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos;
}

/**
 * Devolve null se o CEP estiver incompleto, não existir ou a consulta falhar: o preenchimento
 * é uma ajuda, a pessoa sempre pode digitar o endereço. Campos sem informação vêm vazios
 * (há cidades com um único CEP, sem rua nem bairro).
 */
export async function buscarCep(cep: string): Promise<EnderecoDoCep | null> {
  const digitos = cep.replace(/\D/g, "");
  if (digitos.length !== 8) return null;
  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, { signal: AbortSignal.timeout(8000) });
    const dados = await resposta.json();
    if (!resposta.ok || dados.erro) return null;
    return { logradouro: dados.logradouro, bairro: dados.bairro, cidade: dados.localidade, estado: dados.uf };
  } catch {
    return null;
  }
}
