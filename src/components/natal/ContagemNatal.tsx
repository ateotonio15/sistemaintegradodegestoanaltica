import { useEffect, useState } from "react";
import { contagemAteNatal, diaEstouroLuzinhas } from "@/lib/natal";
import { Sparkles, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";

const CORES = ["vermelha", "amarela", "verde", "azul"] as const;

/** Luzinhas de Natal: uma por dia que falta, piscando em revezamento. */
function LuzesContagem({ qtd, estourando }: { qtd: number; estourando: boolean }) {
  return (
    <div aria-hidden className={`natal-contagem-luzes${estourando ? " natal-luzes-estourando" : ""}`}>
      {Array.from({ length: qtd }, (_, i) => (
        <span
          key={i}
          className={`natal-luz natal-luz-${CORES[i % CORES.length]}`}
          style={{ animationDelay: `${estourando ? i * 0.07 : (i % 6) * 0.25}s` }}
        >
          <span className="natal-luz-estouro" />
        </span>
      ))}
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Cartão de contagem até o Natal / Ano Novo, com relógio ao vivo. */
export function ContagemNatal() {
  const [agora, setAgora] = useState(() => new Date());
  const [estourando, setEstourando] = useState(false);
  const [teste, setTeste] = useState(0);
  const diaComemorativo = diaEstouroLuzinhas(agora);
  useEffect(() => {
    if (!diaComemorativo && teste === 0) return;
    setEstourando(true);
    const t = window.setTimeout(() => setEstourando(false), 4000);
    return () => window.clearTimeout(t);
  }, [diaComemorativo, teste]);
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
            <LuzesContagem qtd={8} estourando={estourando} />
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
              <LuzesContagem qtd={c.dias} estourando={estourando} />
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
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        aria-label="Testar luzinhas"
        title="Testar luzinhas"
        disabled={estourando}
        onClick={() => setTeste((n) => n + 1)}
      >
        <Sparkles className="h-4 w-4" />
      </Button>
    </div>
  );
}
