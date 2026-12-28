export const EMISSAO_SEM_DIA = "sem-dia";

export function chaveFiltroEmissao(dia: number | null | undefined): string {
  return typeof dia === "number" && Number.isFinite(dia) ? String(dia) : EMISSAO_SEM_DIA;
}

export function correspondeFiltroEmissao(
  dia: number | null | undefined,
  selecionados: string[],
): boolean {
  return selecionados.length === 0 || selecionados.includes(chaveFiltroEmissao(dia));
}

export function montarOpcoesFiltroEmissao(
  dias: Array<number | null | undefined>,
): Array<{ value: string; label: string }> {
  const chaves = Array.from(new Set(dias.map(chaveFiltroEmissao)));
  chaves.sort((a, b) => {
    if (a === EMISSAO_SEM_DIA) return 1;
    if (b === EMISSAO_SEM_DIA) return -1;
    return Number(a) - Number(b);
  });

  return chaves.map((value) => ({
    value,
    label: value === EMISSAO_SEM_DIA ? "Não informado" : `Dia ${value.padStart(2, "0")}`,
  }));
}
