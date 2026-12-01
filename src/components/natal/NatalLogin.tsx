import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { periodoNatalino } from "@/lib/natal";
import { PiscaPiscaNatal, TrenoNatal, NeveNatal } from "@/components/natal/DecoracaoNatal";

const V = (n: string) => `hsl(var(--natal-${n}))`;

function PapaiNoel() {
  return (
    <svg width="130" height="160" viewBox="0 0 130 160" aria-hidden className="natal-noel drop-shadow-xl">
      {/* corpo */}
      <path d="M25 150 q-4 -60 40 -70 q44 10 40 70 z" style={{ fill: V("vermelho") }} />
      <rect x="22" y="140" width="86" height="12" rx="6" style={{ fill: V("branco") }} />
      <rect x="27" y="112" width="76" height="9" style={{ fill: V("marrom-escuro") }} />
      <rect x="57" y="110" width="16" height="13" rx="2" style={{ fill: V("amarelo") }} />
      <rect x="61" y="113" width="8" height="7" style={{ fill: V("marrom-escuro") }} />
      <path d="M65 82 v28" style={{ stroke: V("branco") }} strokeWidth="6" />
      {/* braço acenando */}
      <path className="natal-noel-braco" d="M100 98 q16 -10 18 -32" fill="none" style={{ stroke: V("vermelho") }} strokeWidth="12" strokeLinecap="round" />
      <circle cx="118" cy="62" r="7" style={{ fill: V("branco") }} className="natal-noel-braco" />
      {/* rosto */}
      <circle cx="65" cy="50" r="22" style={{ fill: V("pele") }} />
      <path d="M40 52 q25 55 50 0 q-6 10 -12 8 q-13 6 -26 0 q-6 2 -12 -8" style={{ fill: V("branco") }} />
      <path d="M56 66 q9 -6 18 0" fill="none" style={{ stroke: V("pele") }} strokeWidth="3" />
      <circle cx="57" cy="47" r="2.4" style={{ fill: V("marrom-escuro") }} />
      <circle cx="73" cy="47" r="2.4" style={{ fill: V("marrom-escuro") }} />
      <circle cx="65" cy="55" r="4" style={{ fill: V("vermelho") }} opacity="0.75" />
      {/* gorro */}
      <path d="M42 36 q20 -42 50 -16 l10 20 q-30 -12 -60 -4 z" style={{ fill: V("vermelho") }} />
      <rect x="40" y="31" width="52" height="10" rx="5" style={{ fill: V("branco") }} />
      <circle cx="104" cy="42" r="6" style={{ fill: V("branco") }} />
    </svg>
  );
}

function IconePresente({ tamanho = 52 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 52 52" aria-hidden>
      <rect x="4" y="20" width="44" height="30" rx="3" style={{ fill: V("verde") }} />
      <rect x="2" y="13" width="48" height="10" rx="2" style={{ fill: V("verde") }} />
      <rect x="22" y="13" width="8" height="37" style={{ fill: V("vermelho") }} />
      <path d="M26 13 q-14 -14 -16 -2 q2 4 16 2 q14 2 16 -2 q-2 -12 -16 2" style={{ fill: V("vermelho") }} />
    </svg>
  );
}

function MensagemNatal({ aberto, onOpenChange, nome }: { aberto: boolean; onOpenChange: (v: boolean) => void; nome?: string | null }) {
  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md text-center">
        <DialogHeader>
          <div className="w-full text-center text-5xl" aria-hidden>🎄</div>
          <DialogTitle className="text-center text-2xl">{nome ? `Feliz Natal, ${nome}!` : "Feliz Natal!"}</DialogTitle>
          <DialogDescription className="text-center text-base leading-relaxed">
            Que este Natal traga paz, saúde e alegria para você e sua família.
            Obrigado por cada dia de dedicação ao longo deste ano. Que o novo ano venha
            cheio de conquistas para todos nós!
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm font-medium text-muted-foreground">Com carinho, equipe SIGA ✨</p>
        <Button onClick={() => onOpenChange(false)} className="mx-auto">Obrigado!</Button>
      </DialogContent>
    </Dialog>
  );
}

/** Dias que faltam para 25/12 (0 no próprio dia; null fora de dezembro antes do Natal). */
export function diasParaNatal(hoje: Date = new Date()): number | null {
  if (hoje.getMonth() !== 11 || hoje.getDate() > 25) return null;
  return 25 - hoje.getDate();
}

/** Presente clicável + contagem para a tela inicial, com o nome de quem está usando. */
export function PresenteNatalHome({ nome }: { nome?: string | null }) {
  const [aberto, setAberto] = useState(false);
  if (!periodoNatalino()) return null;
  const dias = diasParaNatal();
  return (
    <div className="natal-only flex items-center justify-center gap-2">
      {dias !== null && (
        <span className="rounded-full border border-border/60 bg-background/60 px-2.5 py-0.5 text-xs font-medium text-foreground backdrop-blur">
          {dias === 0 ? "Hoje é Natal! 🎅" : dias === 1 ? "Falta 1 dia para o Natal" : `Faltam ${dias} dias para o Natal`}
        </span>
      )}
      <button type="button" onClick={() => setAberto(true)} className="natal-presente rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" title="Abrir presente" aria-label="Abrir presente com mensagem de Natal">
        <IconePresente tamanho={30} />
      </button>
      <MensagemNatal aberto={aberto} onOpenChange={setAberto} nome={nome} />
    </div>
  );
}

/** Decoração natalina da tela de entrada: luzes, neve, trenó, Papai Noel e presente com mensagem. */
export function NatalLogin() {
  const [aberto, setAberto] = useState(false);
  if (!periodoNatalino()) return null;
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 h-0"><PiscaPiscaNatal /></div>
      <NeveNatal />
      <TrenoNatal />
      <div className="fixed bottom-4 left-[44%] z-30 hidden md:flex items-end gap-1 lg:left-[47%]">
        <PapaiNoel />
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="natal-presente mb-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          title="Abrir presente"
          aria-label="Abrir presente com mensagem de Natal"
        >
          <IconePresente />
        </button>
      </div>
      <MensagemNatal aberto={aberto} onOpenChange={setAberto} />
    </>
  );
}
