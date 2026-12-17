/** Counts are action metadata; missing clinical rows must not become zero-valued reports. */
export function estadoTriagens(totalRegistrado: number, totalVisivel: number, carregando: boolean, erro: boolean) {
  if (carregando) return "carregando";
  if (erro) return "erro";
  if (totalRegistrado > 0 && totalVisivel === 0) return "indisponivel";
  return "disponivel";
}