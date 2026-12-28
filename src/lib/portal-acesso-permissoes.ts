// Perfis que podem abrir a tela "Aceso Portal Empresa" e quem pode alterá-la.
// Mantido aqui para que a tela e os testes concordem sobre quem tem acesso.
export const PAPEIS_ACESSO_PORTAL = ["admin", "comum", "administradoras", "executivo"] as const;
export const PAPEIS_EDICAO_ACESSO_PORTAL = ["admin", "comum", "administradoras"] as const;

const contem = (lista: readonly string[], role: string | null | undefined) =>
  !!role && lista.includes(role);

export function podeVerAcessosPortal(role: string | null | undefined): boolean {
  return contem(PAPEIS_ACESSO_PORTAL, role);
}

export function podeEditarAcessosPortal(role: string | null | undefined): boolean {
  return contem(PAPEIS_EDICAO_ACESSO_PORTAL, role);
}
