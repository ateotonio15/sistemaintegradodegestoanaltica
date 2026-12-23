import { useTemaAnoNovo } from "@/hooks/useTemaAnoNovo";
import { useEffect, useState } from "react";
import { periodoAnoNovo, anoNovo, contagemAteNatal, luzinhasCalendario, atrasoApagarLuzinha, duracaoApagarLuzinhas } from "@/lib/natal";
import { Sparkles, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";

const CORES = ["vermelha", "amarela", "verde", "azul"] as const;

/** Uma posição fixa por dia; 25 e 30 continuam identificados após apagar. */
function LuzesContagem({ agora, apagando, ciclo }: { agora: Date; apagando: boolean; ciclo: number }) {
  const luzes = luzinhasCalendario(agora);
  return (
    <div key={ciclo} className="natal-contagem-luzes" aria-label="Dias de dezembro">
      {luzes.map((luz, i) => (
        <span key={luz.dia} className="natal-luz-dia" title={`${luz.dia}/12 — ${luz.apagada ? "Apagada" : "Acesa"}`}>
          <span
            aria-label={`${luz.dia}/12 — ${luz.apagada ? "Apagada" : "Acesa"}`}
            className={`natal-luz natal-luz-${CORES[i % CORES.length]}${luz.apagada ? " natal-luz-apagada" : apagando ? " natal-luz-teste" : ""}`}
            style={{ animationDelay: apagando && !luz.apagada ? `${atrasoApagarLuzinha(i)}s` : `${(i % 6) * 0.25}s` }}
          />
          {luz.comemorativa && <span className="natal-luz-data">{luz.dia}</span>}
        </span>
      ))}
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Cartão de contagem até o Natal / Ano Novo, com relógio ao vivo. */
export function ContagemNatal() {
  const [agora, setAgora] = useState(() => new Date());
  const [apagando, setApagando] = useState(false);
  const [ciclo, setCiclo] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setAgora(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const { novo } = useTemaAnoNovo(agora);
  const c = contagemAteNatal(agora);
  const diasAnoNovo = Math.max(0, Math.round((new Date(agora.getFullYear() + 1, 0, 1).getTime() - new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime()) / 86_400_000));
  useEffect(() => {
    if (ciclo === 0) return;
    setApagando(true);
    const t = window.setTimeout(() => {
      setApagando(false);
    }, duracaoApagarLuzinhas(30));
    return () => window.clearTimeout(t);
  }, [ciclo]);
  if (!c) return null;
  if (novo) return (
    <div className="ano-novo-contagem">
      <span className="ano-novo-contagem-ano">{anoNovo(agora)}</span>
      <div><p className="font-semibold text-sm">{agora.getMonth() === 0 ? "Feliz Ano Novo!" : `${diasAnoNovo === 1 ? "Falta 1 dia" : `Faltam ${diasAnoNovo} dias`} para o Ano Novo`}</p>
        <p className="text-xs text-muted-foreground">Um novo ciclo de conquistas, juntos.</p></div>
      <Sparkles className="h-5 w-5 shrink-0" aria-hidden />
    </div>
  );
  const nomeEvento = c.evento === "natal" ? "Natal" : "Ano Novo";
  return (
    <div className="natal-contagem">
      {c.ehHoje ? (
        <div className="natal-contagem-dia">
          <span aria-hidden className="text-3xl">{c.evento === "natal" ? "🎅" : "🎆"}</span>
          <div className="flex flex-col gap-1">
            <p className="natal-contagem-titulo">Hoje é {nomeEvento}!</p>
            <LuzesContagem agora={agora} apagando={apagando} ciclo={ciclo} />
          </div>
        </div>
      ) : (
        <>
          <span className="natal-contagem-numero">{c.dias}</span>
          <div className="flex flex-col gap-1">
            <p className="natal-contagem-titulo">
              {c.dias === 1 ? "Falta 1 dia" : `Faltam ${c.dias} dias`} para o {nomeEvento}
            </p>
            <LuzesContagem agora={agora} apagando={apagando} ciclo={ciclo} />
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
