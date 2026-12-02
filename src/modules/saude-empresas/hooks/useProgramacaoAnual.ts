import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type {
  ProgramacaoAnualHistorico,
  ProgramacaoAnualItem,
  ProgramacaoAnualSalvarItem,
} from "../lib/programacao-anual";

const sb = supabase as any;
const COLUNAS = "id,ano,secao,mes,titulo,tema,descricao,cor_nome,cor_hex,versao,atualizado_por,atualizado_por_nome,created_at,updated_at";

export function useProgramacaoAnual(ano: number, monitorar = true) {
  const { user, loading } = useAuth();
  return useQuery({
    queryKey: ["palestras_programacao_anual", ano],
    enabled: !loading && !!user,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: monitorar,
    // Somente a Programação Anual aberta consulta periodicamente; a versão no servidor
    // continua sendo a barreira final contra sobrescrita simultânea.
    refetchInterval: monitorar ? 15_000 : false,
    queryFn: async () => {
      const { data, error } = await sb
        .from("palestras_programacao_anual")
        .select(COLUNAS)
        .eq("ano", ano)
        .order("secao", { ascending: true })
        .order("mes", { ascending: true });
      if (error) throw error;
      return (data ?? []) as ProgramacaoAnualItem[];
    },
  });
}

export function useHistoricoProgramacaoAnual(ano: number, enabled: boolean) {
  const { user, loading } = useAuth();
  return useQuery({
    queryKey: ["palestras_programacao_historico", ano],
    enabled: enabled && !loading && !!user,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await sb
        .from("palestras_programacao_historico")
        .select("id,programacao_id,ano,secao,mes,antes,depois,usuario_id,usuario_nome,usuario_perfil,created_at")
        .eq("ano", ano)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as ProgramacaoAnualHistorico[];
    },
  });
}

export function useSalvarProgramacaoAnual(ano: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (itens: ProgramacaoAnualSalvarItem[]) => {
      const { data, error } = await sb.rpc("salvar_programacao_anual", {
        p_ano: ano,
        p_itens: itens,
      });
      if (error) throw error;
      return (data ?? []) as ProgramacaoAnualItem[];
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["palestras_programacao_anual", ano] }),
        queryClient.invalidateQueries({ queryKey: ["palestras_programacao_historico", ano] }),
      ]);
    },
  });
}

export function useAnosProgramacaoAnual() {
  const { user, loading } = useAuth();
  return useQuery({
    queryKey: ["palestras_programacao_anos"],
    enabled: !loading && !!user,
    queryFn: async () => {
      const { data, error } = await sb
        .from("palestras_programacao_anual")
        .select("ano")
        .eq("secao", "campanhas")
        .eq("mes", 1)
        .order("ano", { ascending: true });
      if (error) throw error;
      return Array.from(new Set(((data ?? []) as { ano: number }[]).map((r) => r.ano)));
    },
  });
}

export function useCriarProgramacaoAnual() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ ano, copiarDe }: { ano: number; copiarDe: number | null }) => {
      const { error } = await sb.rpc("criar_programacao_anual", { p_ano: ano, p_copiar_de: copiarDe });
      if (error) throw error;
    },
    onSuccess: async (_d, { ano }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["palestras_programacao_anos"] }),
        queryClient.invalidateQueries({ queryKey: ["palestras_programacao_anual", ano] }),
      ]);
    },
  });
}
