export type FaixaEtariaImportada = {
  ini: number;
  fim: number;
  centavos: number;
};

export type FaixasEtariasImportadas = {
  enfermaria: FaixaEtariaImportada[];
  apartamento: FaixaEtariaImportada[];
};

const FAIXAS_VALIDAS = new Set([
  "0-18", "19-23", "24-28", "29-33", "34-38",
  "39-43", "44-48", "49-53", "54-58", "59-999",
]);

export function normalizarFaixasEtarias(valor: unknown): FaixasEtariasImportadas | null {
  if (!valor || typeof valor !== "object") return null;
  const origem = valor as Record<string, unknown>;

  const normalizarModalidade = (modalidade: "enfermaria" | "apartamento") => {
    const lista = Array.isArray(origem[modalidade]) ? origem[modalidade] : [];
    const porFaixa = new Map<string, FaixaEtariaImportada>();
    for (const item of lista) {
      if (!item || typeof item !== "object") continue;
      const faixa = item as Record<string, unknown>;
      const ini = Number(faixa.ini);
      const fim = Number(faixa.fim);
      const centavos = Number(faixa.centavos);
      const chave = `${ini}-${fim}`;
      if (!FAIXAS_VALIDAS.has(chave) || !Number.isFinite(centavos) || centavos <= 0) continue;
      porFaixa.set(chave, { ini, fim, centavos: Math.round(centavos) });
    }
    return [...porFaixa.values()].sort((a, b) => a.ini - b.ini);
  };

  const resultado = {
    enfermaria: normalizarModalidade("enfermaria"),
    apartamento: normalizarModalidade("apartamento"),
  };
  return temFaixasEtarias(resultado) ? resultado : null;
}

export function temFaixasEtarias(valor: unknown): valor is FaixasEtariasImportadas {
  const faixas = valor as FaixasEtariasImportadas | null | undefined;
  return Boolean(faixas && ((faixas.enfermaria?.length ?? 0) > 0 || (faixas.apartamento?.length ?? 0) > 0));
}

export function valoresDiretosAusentes(data: {
  valor_enfermaria_reais?: number | null;
  valor_apartamento_reais?: number | null;
}): boolean {
  return data.valor_enfermaria_reais == null && data.valor_apartamento_reais == null;
}

export function mesclarFaixasDoAnexo<T extends { faixas_etarias?: unknown }>(base: T, complemento: unknown): T {
  const faixas = normalizarFaixasEtarias((complemento as { faixas_etarias?: unknown } | null)?.faixas_etarias)
    ?? normalizarFaixasEtarias(base.faixas_etarias);
  return { ...base, faixas_etarias: faixas };
}

export function selecionarPaginasTabela(textos: string[], limite = 3): number[] {
  const explicitas = textos
    .map((texto, indice) => ({ texto: texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), indice }))
    .filter(({ texto }) => texto.includes("tabela de adesao"))
    .map(({ indice }) => indice);
  // Quando o título está somente na imagem, a primeira página pode parecer a
  // tabela por conter os campos dos planos. Nesse caso, lê as páginas
  // seguintes em vez de descartar justamente a página que contém os valores.
  const paginas = explicitas.length > 0 ? explicitas : textos.map((_, indice) => indice);
  return paginas.slice(0, Math.max(1, limite));
}
