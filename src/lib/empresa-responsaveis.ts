export type UsuarioResponsavel = {
  user_id: string;
  display_name: string | null;
  username?: string | null;
};

export function preencherResponsavelNovaEmpresa<T extends { responsavel_user_id?: string | null; responsavel_contrato?: string | null; tipo_contrato?: string }>(
  form: T,
  contexto: { userId: string | null; role: string | null; editingId: string | null },
  cadastro: UsuarioResponsavel[],
): T {
  if (contexto.editingId || contexto.role !== "comum" || form.responsavel_user_id || form.tipo_contrato === "ADMINISTRADORA") return form;
  const criador = cadastro.find((usuario) => usuario.user_id === contexto.userId);
  if (!criador) return form;
  return { ...form, responsavel_user_id: criador.user_id, responsavel_contrato: criador.display_name || criador.username || null };
}

export function nomeResponsavelContrato(
  empresa: { responsavel_user_id?: string | null; responsavel_contrato?: string | null },
  usuarios: UsuarioResponsavel[],
): string {
  if (empresa.responsavel_user_id) {
    const usuario = usuarios.find((u) => u.user_id === empresa.responsavel_user_id);
    if (usuario) return usuario.display_name || "—";
  }
  return empresa.responsavel_contrato || "—";
}

export function nomeExecutivaResponsavel(
  empresa: { executiva_user_id?: string | null },
  usuarios: UsuarioResponsavel[],
): string {
  if (!empresa.executiva_user_id) return "";
  const executiva = usuarios.find((usuario) => usuario.user_id === empresa.executiva_user_id);
  return executiva?.display_name?.trim() || executiva?.username?.trim() || "";
}
