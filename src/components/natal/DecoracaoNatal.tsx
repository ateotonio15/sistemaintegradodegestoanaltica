import { useEffect, useState } from "react";
import { TreePine } from "lucide-react";
import { periodoNatalino, NATAL_OCULTO_KEY } from "@/lib/natal";

/** Hook: decoração visível no período natalino, a menos que o usuário desligue. */
export function useDecoracaoNatal() {
  const [oculto, setOculto] = useState(() => {
    try { return localStorage.getItem(NATAL_OCULTO_KEY) === "true"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(NATAL_OCULTO_KEY, String(oculto)); } catch {}
  }, [oculto]);
  return { periodo: periodoNatalino(), ativo: periodoNatalino() && !oculto, oculto, setOculto };
}

const CORES = ["natal-luz-vermelha", "natal-luz-amarela", "natal-luz-verde", "natal-luz-azul"];

/** Fio de pisca-pisca sob o topo + trenó ocasional. Puramente visual. */
export function PiscaPiscaNatal() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-[14px] h-[16px] overflow-hidden natal-fio">
      <div className="flex justify-between px-2">
        {Array.from({ length: 48 }).map((_, i) => (
          <span key={i} className={`natal-luz ${CORES[i % 4]}`} style={{ animationDelay: `${(i % 4) * 0.4}s` }} />
        ))}
      </div>
    </div>
  );
}

export function TrenoNatal() {
  return (
    <div aria-hidden className="pointer-events-none fixed top-24 left-0 z-20 natal-treno text-2xl select-none">
      🛷🦌🦌
    </div>
  );
}

export function SeloBoasFestas() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-natal-vermelho px-2 py-0.5 text-[10px] font-semibold text-natal-vermelho-foreground">
      <TreePine className="h-3 w-3" /> Boas Festas
    </span>
  );
}
