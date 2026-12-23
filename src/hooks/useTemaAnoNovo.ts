import { useSyncExternalStore } from "react";
import { useAuth } from "@/hooks/useAuth";
import { assinarPreviaAnoNovo, lerPreviaAnoNovo, definirPreviaAnoNovo, podeVerPreviaAnoNovo, temaAnoNovoParaUsuario } from "@/lib/ano-novo-previa";

export function useTemaAnoNovo(data = new Date()) {
  const { user } = useAuth();
  const solicitada = useSyncExternalStore(assinarPreviaAnoNovo, lerPreviaAnoNovo, () => false);
  const podePrevisualizar = podeVerPreviaAnoNovo(user?.id, data);
  return {
    novo: temaAnoNovoParaUsuario(user?.id, solicitada, data),
    previa: podePrevisualizar && solicitada,
    podePrevisualizar,
    setPrevia: (ativa: boolean) => definirPreviaAnoNovo(user?.id, ativa),
  };
}
