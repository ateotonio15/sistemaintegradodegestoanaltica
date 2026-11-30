export type UsuarioResponsavel = {
  user_id: string;
  display_name: string | null;
  username?: string | null;
};

export function nomeExecutivaResponsavel(
  empresa: { executiva_user_id?: string | null },
  usuarios: UsuarioResponsavel[],
): string {
  if (!empresa.executiva_user_id) return "";
  const executiva = usuarios.find((usuario) => usuario.user_id === empresa.executiva_user_id);
  return executiva?.display_name?.trim() || executiva?.username?.trim() || "";
}
