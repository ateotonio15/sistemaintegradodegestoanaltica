import { useEffect, useState } from "react";
import { contagemAteNatal } from "@/lib/natal";
import { Timer } from "lucide-react";

const CORES = ["vermelha", "amarela", "verde", "azul"] as const;

/** Luzinhas de Natal: uma por dia que falta, piscando em revezamento. */
function LuzesContagem({ qtd }: { qtd: number }) {
  return (
    <div aria-hidden className="natal-contagem-luzes">
      {Array.from({ length: qtd }, (_, i) => (
        <span
          key={i}
          className={`natal-luz natal-luz-${CORES[i % CORES.length]}`}
          style={{ animationDelay: `${(i % 6) * 0.25}s` }}
        />
      ))}
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Cartão de contagem até o Natal / Ano Novo, com relógio ao vivo. */
export function ContagemNatal() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setAgora(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const c = contagemAteNatal(agora);
  if (!c) return null;
  const nomeEvento = c.evento === "natal" ? "Natal" : "Ano Novo";
  return (
    <div className="natal-contagem">
      {c.ehHoje ? (
        <div className="natal-contagem-dia">
          <span aria-hidden className="text-3xl">{c.evento === "natal" ? "🎅" : "🎆"}</span>
          <div className="flex flex-col gap-1">
            <p className="natal-contagem-titulo">Hoje é {nomeEvento}!</p>
            <LuzesContagem qtd={8} />
          </div>
        </div>
      ) : (
        <>
          <span className="natal-contagem-numero">{c.dias}</span>
          <div className="flex flex-col gap-1">
            <p className="natal-contagem-titulo">
              {c.dias === 1 ? "Falta 1 dia" : `Faltam ${c.dias} dias`} para o {nomeEvento}
            </p>
            {c.dias <= 24 ? (
              <LuzesContagem qtd={c.dias} />
            ) : (
              <div aria-hidden className="natal-contagem-barra">
                <span style={{ width: `${Math.max(4, Math.round(((366 - c.dias) / 366) * 100))}%` }} />
              </div>
            )}
            <p aria-hidden className="natal-contagem-relogio">
              <Timer className="h-3 w-3" />
              {pad(c.horas)}:{pad(c.minutos)}:{pad(c.segundos)} até a meia-noite
            </p>
          </div>
        </>
      )}
    </div>
  );
}
