export type SecaoProgramacaoAnual = "gestantes" | "campanhas";

export interface ProgramacaoAnualItem {
  id: string;
  ano: number;
  secao: SecaoProgramacaoAnual;
  mes: number;
  titulo: string;
  tema: string;
  descricao: string;
  cor_nome: string;
  cor_hex: string;
  versao: number;
  atualizado_por: string | null;
  atualizado_por_nome: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProgramacaoAnualHistorico {
  id: string;
  programacao_id: string;
  ano: number;
  secao: SecaoProgramacaoAnual;
  mes: number;
  antes: Record<string, string>;
  depois: Record<string, string>;
  usuario_id: string | null;
  usuario_nome: string;
  usuario_perfil: string;
  created_at: string;
}

export interface ProgramacaoAnualSalvarItem {
  id: string;
  versao: number;
  titulo: string;
  tema: string;
  descricao: string;
  cor_nome: string;
  cor_hex: string;
}

export const AVISO_SAIDA_PROGRAMACAO =
  "Há alterações não salvas na Programação Anual. Se você sair agora, essas alterações serão perdidas. Deseja continuar?";

const CAMPOS_EDITAVEIS = ["titulo", "tema", "descricao", "cor_nome", "cor_hex"] as const;

export const ROTULOS_CAMPOS_PROGRAMACAO: Record<(typeof CAMPOS_EDITAVEIS)[number], string> = {
  titulo: "Título / nome",
  tema: "Tema",
  descricao: "Descrição",
  cor_nome: "Nome da cor",
  cor_hex: "Cor",
};

export function clonarProgramacao(itens: ProgramacaoAnualItem[]) {
  return itens.map((item) => ({ ...item }));
}

/** Envia somente meses realmente alterados, sempre com a versão lida no início da edição. */
export function itensProgramacaoAlterados(
  base: ProgramacaoAnualItem[],
  rascunho: ProgramacaoAnualItem[],
): ProgramacaoAnualSalvarItem[] {
  return rascunho.flatMap((item) => {
    const original = base.find((candidato) => candidato.id === item.id);
    if (!original || !CAMPOS_EDITAVEIS.some((campo) => original[campo] !== item[campo])) return [];
    return [{
      id: original.id,
      versao: original.versao,
      titulo: item.titulo.trim(),
      tema: item.tema.trim(),
      descricao: item.descricao.trim(),
      cor_nome: item.cor_nome.trim(),
      cor_hex: item.cor_hex.trim().toLowerCase(),
    }];
  });
}

export function validarItensProgramacao(itens: ProgramacaoAnualSalvarItem[]): string | null {
  for (const item of itens) {
    if (item.titulo.length > 180) return "O título deve ter no máximo 180 caracteres.";
    if (item.tema.length > 300) return "O tema deve ter no máximo 300 caracteres.";
    if (item.descricao.length > 5000) return "A descrição deve ter no máximo 5.000 caracteres.";
    if (item.cor_nome.length > 80) return "O nome da cor deve ter no máximo 80 caracteres.";
    if (!/^#[0-9a-f]{6}$/.test(item.cor_hex)) {
      return "Informe cada cor no formato hexadecimal, por exemplo #16a34a.";
    }
  }
  return null;
}

export function diferencasHistoricoProgramacao(
  antes: Record<string, string>,
  depois: Record<string, string>,
) {
  return CAMPOS_EDITAVEIS
    .filter((campo) => (antes[campo] ?? "") !== (depois[campo] ?? ""))
    .map((campo) => ({
      campo,
      rotulo: ROTULOS_CAMPOS_PROGRAMACAO[campo],
      antes: antes[campo] ?? "",
      depois: depois[campo] ?? "",
    }));
}

export function mensagemErroProgramacao(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (message.includes("CONFLITO_VERSAO")) {
    return "Esta programação foi alterada em outra tela. Carregue a versão atual antes de salvar novamente.";
  }
  if (message.includes("ANO_EXISTENTE")) return "Já existe uma programação para esse ano. Selecione-o na lista para editar.";
  if (message.includes("Somente o perfil Enfermeira") || message.includes("permission denied")) {
    return "Seu perfil não tem permissão para editar a Programação Anual.";
  }
  return message || "Não foi possível salvar a Programação Anual.";
}
