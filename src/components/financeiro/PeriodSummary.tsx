import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PERIODOS_FIN } from "@/lib/financeiro-utils";

interface PeriodSummaryProps {
  countByPeriodo: Record<string, number>;
  selected: string | null;
  onSelect: (periodo: string | null) => void;
}

export function PeriodSummary({ countByPeriodo, selected, onSelect }: PeriodSummaryProps) {
  return (
    <Card className="rounded-xl border-border/60 shadow-sm">
      <CardContent className="p-4 md:p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold text-foreground">Resumo Geral por Período</h3>
          {selected && (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onSelect(null)}>
              Limpar
            </Button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PERIODOS_FIN.map((p) => {
            const isActive = selected === p;
            const count = countByPeriodo[p] || 0;
            return (
              <button
                key={p}
                onClick={() => onSelect(isActive ? null : p)}
                className={cn(
                  "natal-periodo rounded-xl border p-4 text-center transition-colors",
                  isActive
                    ? "border-primary bg-primary/10 ring-1 ring-primary/20"
                    : "border-border/60 bg-card text-card-foreground hover:bg-accent",
                )}
              >
                <span className="natal-only natal-periodo-ornamento natal-periodo-ornamento--mini" aria-hidden="true">
                  <svg className="!h-8 !w-[100px] max-w-full" viewBox="0 0 136 48" focusable="false">
                    <path className="natal-periodo-fio" d="M4 15Q68 1 132 15M36 11V22M100 11V20" />
                    <path className="natal-periodo-ramo" d="m12 13-6-7m12 6-4-9m11 8-1-9m8 8 2-9m4 8 6-8m3 7 8-7m-34 13-5 7m12-9-2 8m9-10 2 9m6-10 6 7M124 13l6-7m-12 6 4-9m-11 8 1-9m-8 8-2-9m-4 8-6-8m-3 7-8-7m34 13 5 7m-12-9 2 8m-9-10-2 9m-6-10-6 7" />
                    <path className="natal-periodo-laco" d="M68 13C49-6 46 18 68 13C90-6 92 18 68 13M65 15l-7 12 9-3 1-8 1 8 9 3-7-12Z" />
                    <path className="natal-periodo-capinha" d="M32 22h8v4h-8zM96 20h8v4h-8z" />
                    <circle className="natal-periodo-bola" cx="36" cy="35" r="10" />
                    <circle className="natal-periodo-bola-dourada" cx="100" cy="33" r="10" />
                    <path className="natal-periodo-detalhe" d="M27 36q9 7 18 0M91 34q9 7 18 0" />
                    <path className="natal-periodo-reflexo" d="M30 32q1-4 5-4M94 30q1-4 5-4" />
                    <path className="natal-periodo-estrela" d="m68 30 2 5 6 2-6 2-2 5-2-5-6-2 6-2Z" />
                    <circle className="natal-periodo-estrela" cx="13" cy="30" r="1.2" />
                    <circle className="natal-periodo-estrela" cx="123" cy="28" r="1.2" />
                  </svg>
                </span>
                <p className="text-sm font-semibold">{p}</p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">{count} total</p>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
