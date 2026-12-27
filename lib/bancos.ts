export interface Banco {
  /** Código COMPE (3 dígitos), conforme a lista de participantes do Banco Central. */
  codigo: string;
  nome: string;
  /** Outros nomes pelos quais o banco é procurado. */
  apelidos?: string;
}

export const BANCOS: Banco[] = [
  { codigo: "001", nome: "Banco do Brasil", apelidos: "BB" },
  { codigo: "003", nome: "Banco da Amazônia", apelidos: "BASA" },
  { codigo: "004", nome: "Banco do Nordeste", apelidos: "BNB" },
  { codigo: "021", nome: "Banestes" },
  { codigo: "033", nome: "Santander" },
  { codigo: "037", nome: "Banpará", apelidos: "Banco do Estado do Pará" },
  { codigo: "041", nome: "Banrisul", apelidos: "Banco do Estado do Rio Grande do Sul" },
  { codigo: "047", nome: "Banese", apelidos: "Banco do Estado de Sergipe" },
  { codigo: "070", nome: "BRB", apelidos: "Banco de Brasília" },
  { codigo: "077", nome: "Banco Inter" },
  { codigo: "085", nome: "Ailos" },
  { codigo: "104", nome: "Caixa Econômica Federal", apelidos: "CEF" },
  { codigo: "121", nome: "Agibank" },
  { codigo: "133", nome: "Cresol" },
  { codigo: "136", nome: "Unicred" },
  { codigo: "197", nome: "Stone" },
  { codigo: "208", nome: "BTG Pactual" },
  { codigo: "212", nome: "Banco Original" },
  { codigo: "218", nome: "BS2" },
  { codigo: "237", nome: "Bradesco" },
  { codigo: "246", nome: "ABC Brasil" },
  { codigo: "260", nome: "Nubank", apelidos: "Nu Pagamentos" },
  { codigo: "290", nome: "PagBank", apelidos: "PagSeguro" },
  { codigo: "318", nome: "BMG" },
  { codigo: "323", nome: "Mercado Pago" },
  { codigo: "335", nome: "Digio" },
  { codigo: "336", nome: "C6 Bank" },
  { codigo: "341", nome: "Itaú Unibanco" },
  { codigo: "348", nome: "Banco XP" },
  { codigo: "364", nome: "Efí", apelidos: "Gerencianet" },
  { codigo: "380", nome: "PicPay" },
  { codigo: "389", nome: "Mercantil do Brasil" },
  { codigo: "403", nome: "Cora" },
  { codigo: "422", nome: "Safra" },
  { codigo: "461", nome: "Asaas" },
  { codigo: "536", nome: "Neon" },
  { codigo: "623", nome: "Banco Pan" },
  { codigo: "633", nome: "Rendimento" },
  { codigo: "655", nome: "Banco Votorantim", apelidos: "BV" },
  { codigo: "707", nome: "Daycoval" },
  { codigo: "745", nome: "Citibank" },
  { codigo: "748", nome: "Sicredi" },
  { codigo: "756", nome: "Sicoob" },
];

export function rotuloBanco(banco: Banco): string {
  return `${banco.codigo} - ${banco.nome}`;
}

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

/** Pesquisa por parte do nome (sem diferenciar acentos) ou pelo começo do código. */
export function buscarBancos(busca: string): Banco[] {
  const termo = normalizar(busca);
  if (!termo) return BANCOS;

  if (/^\d+$/.test(termo)) {
    // "1" e "01" também encontram o 001; o código exato vem primeiro.
    const exato = termo.padStart(3, "0");
    return BANCOS.filter((b) => b.codigo.startsWith(termo) || b.codigo === exato).sort(
      (a, b) => Number(b.codigo === exato) - Number(a.codigo === exato),
    );
  }

  return BANCOS.filter((b) => normalizar(`${rotuloBanco(b)} ${b.apelidos ?? ""}`).includes(termo));
}
