import { useEffect, useState } from "react";
import { contagemAteNatal, diaApagarLuzinhas, atrasoApagarLuzinha, duracaoApagarLuzinhas } from "@/lib/natal";
import { Sparkles, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";

const CORES = ["vermelha", "amarela", "verde", "azul"] as const;

/** Luzinhas de Natal: uma por dia que falta. Em 25 e 30/12 elas vão se apagando, uma a uma, da esquerda para a direita. */
function LuzesContagem({ qtd, apagando, apagadas, ciclo }: { qtd: number; apagando: boolean; apagadas: boolean; ciclo: number }) {
  const classes = ["natal-contagem-luzes"];
  if (apagando) classes.push("natal-luzes-apagando");
  else if (apagadas) classes.push("natal-luzes-apagadas");
  return (
    <div key={ciclo} aria-hidden className={classes.join(" ")}>
      {Array.from({ length: qtd }, (_, i) => (
        <span
          key={i}
          className={`natal-luz natal-luz-${CORES[i % CORES.length]}`}
          style={{ animationDelay: apagando ? `${atrasoApagarLuzinha(i)}s` : `${(i % 6) * 0.25}s` }}
        />
      ))}
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Cartão de contagem até o Natal / Ano Novo, com relógio ao vivo. */
export function ContagemNatal() {
  const [agora, setAgora] = useState(() => new Date());
  const [apagando, setApagando] = useState(false);
  const [apagadas, setApagadas] = useState(false);
  const [ciclo, setCiclo] = useState(0);
  const diaComemorativo = diaApagarLuzinhas(agora);
  useEffect(() => {
    const t = window.setInterval(() => setAgora(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const c = contagemAteNatal(agora);
  const qtdLuzes = c ? (c.ehHoje ? 8 : c.dias <= 24 ? c.dias : 0) : 0;
  useEffect(() => {
    if (!diaComemorativo && ciclo === 0) return;
    setApagadas(false);
    setApagando(true);
    const t = window.setTimeout(() => {
      setApagando(false);
      if (diaComemorativo) setApagadas(true);
    }, duracaoApagarLuzinhas(qtdLuzes));
    return () => window.clearTimeout(t);
  }, [diaComemorativo, ciclo, qtdLuzes]);
  if (!c) return null;
  const nomeEvento = c.evento === "natal" ? "Natal" : "Ano Novo";
  return (
    <div className="natal-contagem">
      {c.ehHoje ? (
        <div className="natal-contagem-dia">
          <span aria-hidden className="text-3xl">{c.evento === "natal" ? "🎅" : "🎆"}</span>
          <div className="flex flex-col gap-1">
            <p className="natal-contagem-titulo">Hoje é {nomeEvento}!</p>
            <LuzesContagem qtd={8} apagando={apagando} apagadas={apagadas} ciclo={ciclo} />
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
              <LuzesContagem qtd={c.dias} apagando={apagando} apagadas={apagadas} ciclo={ciclo} />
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
        disabled={apagando}
        onClick={() => setCiclo((n) => n + 1)}
      >
        <Sparkles className="h-4 w-4" />
      </Button>
    </div>
  );
}
