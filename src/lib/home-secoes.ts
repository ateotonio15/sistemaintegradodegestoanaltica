/**
 * Regra de exibição das seções da tela inicial.
 *
 * Cada seção pode listar os perfis que a veem (`allow`) e logins que ficam de
 * fora mesmo com o perfil liberado (`negarUsuarios`). Admin sempre vê tudo.
 */
export type SecaoHome = {
  allow?: string[];
  negarUsuarios?: string[];
};

export type ContextoSecaoHome = {
  isAdmin: boolean;
  role: string | null | undefined;
  username: string | null | undefined;
};

export function podeVerSecaoHome(secao: SecaoHome, ctx: ContextoSecaoHome): boolean {
  if (secao.allow && !ctx.isAdmin && !secao.allow.includes(ctx.role as string)) return false;
  if (!ctx.isAdmin && secao.negarUsuarios?.includes(ctx.username ?? "")) return false;
  return true;
}

/**
 * Perfil de enfermagem (`enfermeira`): a tela inicial mostra exatamente o que
 * foi combinado — Contratos em Funções, Configurações em Utilitários e os
 * cards Uber Corporativo + Saúde nas Empresas em Inteligência de Relacionamento.
 * O perfil `tec_enfermagem` tem a própria regra (só Saúde) e não passa por aqui.
 */
export const ATALHOS_ENFERMEIRA = ["/empresas", "/configuracoes"];
export const SECOES_ENFERMEIRA = ["Uber Corporativo", "Saúde nas Empresas"];

type AtalhoHome = { to?: string; children?: { to: string }[] };

/** Atalho visível na tela inicial: sem restrição fora do perfil de enfermagem. */
export function podeVerAtalhoHomeEnfermeira(atalho: AtalhoHome, role: string | null | undefined): boolean {
  if (role !== "enfermeira") return true;
  if (atalho.children) return atalho.children.some((c) => ATALHOS_ENFERMEIRA.includes(c.to));
  return !!atalho.to && ATALHOS_ENFERMEIRA.includes(atalho.to);
}

/** Seção de Inteligência de Relacionamento visível na tela inicial. */
export function podeVerSecaoHomeEnfermeira(titulo: string, role: string | null | undefined): boolean {
  if (role !== "enfermeira") return true;
  return SECOES_ENFERMEIRA.includes(titulo);
}
