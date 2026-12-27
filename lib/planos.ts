export function descreverEstabelecimentos(limite: number | null): string {
  if (limite === null) return "Estabelecimentos ilimitados";
  return limite === 1 ? "1 estabelecimento" : `Até ${limite} estabelecimentos`;
}
