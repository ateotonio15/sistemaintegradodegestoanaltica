import { useTemaAnoNovo } from "@/hooks/useTemaAnoNovo";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { periodoNatalino, periodoAnoNovo, anoNovo, MENSAGEM_NATAL_PADRAO } from "@/lib/natal";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { PiscaPiscaNatal, TrenoNatal, NeveNatal, FogosAnoNovo, ConfetesAnoNovo } from "@/components/natal/DecoracaoNatal";
import { ContagemNatal } from "@/components/natal/ContagemNatal";

const V = (n: string) => `hsl(var(--natal-${n}))`;

function PapaiNoel() {
  const f = (c: string) => ({ fill: V(c) });
  return (
    <svg width="130" height="160" viewBox="0 0 130 160" aria-hidden className="natal-noel drop-shadow-xl">
      {/* botas */}
      <ellipse cx="48" cy="154" rx="14" ry="6" style={f("marrom-escuro")} />
      <ellipse cx="82" cy="154" rx="14" ry="6" style={f("marrom-escuro")} />
      {/* corpo arredondado */}
      <path d="M28 146 q-8 -50 22 -66 h30 q30 16 22 66 z" style={f("vermelho")} />
      <path d="M60 82 h10 v62 h-10 z" style={f("branco")} />
      <rect x="24" y="140" width="82" height="10" rx="5" style={f("branco")} />
      {/* cinto */}
      <rect x="27" y="114" width="76" height="10" rx="2" style={f("marrom-escuro")} />
      <rect x="56" y="111" width="18" height="16" rx="3" style={f("amarelo")} />
      <rect x="61" y="115" width="8" height="8" rx="1" style={f("marrom-escuro")} />
      {/* braço esquerdo com luva */}
      <path d="M32 96 q-14 14 -10 32" fill="none" style={{ stroke: V("vermelho") }} strokeWidth="12" strokeLinecap="round" />
      <circle cx="22" cy="130" r="7" style={f("verde")} />
      {/* braço acenando */}
      <g className="natal-noel-braco">
        <path d="M98 96 q16 -10 18 -32" fill="none" style={{ stroke: V("vermelho") }} strokeWidth="12" strokeLinecap="round" />
        <rect x="108" y="66" width="16" height="5" rx="2.5" style={f("branco")} />
        <circle cx="116" cy="58" r="8" style={f("verde")} />
      </g>
      {/* rosto */}
      <circle cx="65" cy="50" r="21" style={f("pele")} />
      <circle cx="53" cy="56" r="4" style={f("vermelho")} opacity="0.35" />
      <circle cx="77" cy="56" r="4" style={f("vermelho")} opacity="0.35" />
      {/* barba fofa */}
      <path d="M43 52 q-4 20 8 30 q6 8 14 8 q8 0 14 -8 q12 -10 8 -30 q-6 12 -22 12 q-16 0 -22 -12 z" style={f("branco")} />
      <circle cx="47" cy="70" r="6" style={f("branco")} />
      <circle cx="83" cy="70" r="6" style={f("branco")} />
      <circle cx="65" cy="86" r="7" style={f("branco")} />
      {/* bigode e boca */}
      <path d="M65 60 q-8 -6 -15 2 q8 4 15 -1 q7 5 15 1 q-7 -8 -15 -2 z" style={f("branco")} />
      <path d="M60 66 q5 4 10 0" fill="none" style={{ stroke: V("vermelho") }} strokeWidth="2" strokeLinecap="round" />
      {/* olhos e sobrancelhas */}
      <ellipse cx="57" cy="47" rx="2.2" ry="2.8" style={f("marrom-escuro")} />
      <ellipse cx="73" cy="47" rx="2.2" ry="2.8" style={f("marrom-escuro")} />
      <circle cx="57.8" cy="46" r="0.8" style={f("branco")} />
      <circle cx="73.8" cy="46" r="0.8" style={f("branco")} />
      <path d="M52 41 q5 -3 9 0 M69 41 q5 -3 9 0" fill="none" style={{ stroke: V("branco") }} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="65" cy="54" r="4" style={f("vermelho")} opacity="0.85" />
      {/* gorro caído */}
      <path d="M43 34 q4 -30 34 -26 q20 4 28 30 l-8 4 q-6 -14 -18 -16 q4 6 2 12 z" style={f("vermelho")} />
      <rect x="40" y="30" width="52" height="11" rx="5.5" style={f("branco")} />
      <circle cx="102" cy="42" r="7" style={f("branco")} />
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

function MensagemNatal({ aberto, onOpenChange, nome, texto, podeEditar, onSalvar }: {
  aberto: boolean; onOpenChange: (v: boolean) => void; nome?: string | null;
  texto?: string | null; podeEditar?: boolean; onSalvar?: (t: string) => Promise<void>;
}) {
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState("");
  const [salvando, setSalvando] = useState(false);
  const { novo } = useTemaAnoNovo();
  const saud = novo ? `Feliz ${anoNovo()}` : "Feliz Natal";
  const msg = texto?.trim() || (novo ? "Que este novo ano traga saúde, paz e novas conquistas. Obrigado por fazer parte da equipe SIGA. Vamos seguir juntos em mais um ano de realizações!" : MENSAGEM_NATAL_PADRAO);
  return (
    <Dialog open={aberto} onOpenChange={(v) => { onOpenChange(v); if (!v) setEditando(false); }}>
      <DialogContent className="max-w-md text-center">
        <DialogHeader>
          <div className="w-full text-center text-5xl" aria-hidden>{novo ? "🎆" : "🎄"}</div>
          <DialogTitle className="text-center text-2xl">{nome ? `${saud}, ${nome}!` : `${saud}!`}</DialogTitle>
          {editando ? (
            <Textarea value={rascunho} onChange={(e) => setRascunho(e.target.value)} rows={5} maxLength={600} aria-label="Mensagem do presente" />
          ) : (
            <DialogDescription className="whitespace-pre-line text-center text-base leading-relaxed">{msg}</DialogDescription>
          )}
        </DialogHeader>
        <p className="text-sm font-medium text-muted-foreground">Com carinho, equipe SIGA ✨</p>
        <div className="flex justify-center gap-2">
          {editando ? (
            <>
              <Button variant="outline" onClick={() => setEditando(false)}>Cancelar</Button>
              <Button disabled={salvando} onClick={async () => {
                setSalvando(true);
                try { await onSalvar?.(rascunho); setEditando(false); } finally { setSalvando(false); }
              }}>Salvar mensagem</Button>
            </>
          ) : (
            <>
              {podeEditar && <Button variant="outline" onClick={() => { setRascunho(msg); setEditando(true); }}>Editar mensagem</Button>}
              <Button onClick={() => onOpenChange(false)}>Obrigado!</Button>
            </>
          )}
        </div>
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
  const { novo } = useTemaAnoNovo();
  const [aberto, setAberto] = useState(false);
  const { isAdmin, user } = useAuth();
  const qc = useQueryClient();
  const { data: texto } = useQuery({
    queryKey: ["natal-config"],
    enabled: periodoNatalino(),
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.from("natal_config").select("mensagem").eq("id", true).maybeSingle();
      return data?.mensagem ?? "";
    },
  });
  const salvar = async (t: string) => {
    const { error } = await supabase.from("natal_config").update({ mensagem: t.trim(), updated_at: new Date().toISOString(), updated_by: user?.id }).eq("id", true);
    if (error) { toast.error("Não foi possível salvar a mensagem."); throw error; }
    toast.success("Mensagem salva para todos.");
    qc.invalidateQueries({ queryKey: ["natal-config"] });
  };
  if (!periodoNatalino()) return null;
  return (
    <div className="natal-only flex flex-wrap items-center justify-center gap-3">
      <ContagemNatal />
      <button type="button" onClick={() => setAberto(true)} className="natal-presente rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" title="Abrir presente" aria-label={novo ? "Abrir mensagem de Ano Novo" : "Abrir presente com mensagem de Natal"}>
        {novo ? <span className="ano-novo-selo">✦ {anoNovo()}</span> : <IconePresente tamanho={30} />}
      </button>
      <MensagemNatal aberto={aberto} onOpenChange={setAberto} nome={nome} texto={texto} podeEditar={isAdmin} onSalvar={salvar} />
    </div>
  );
}

/** Decoração natalina da tela de entrada: luzes, neve, trenó, Papai Noel e presente com mensagem. */
export function NatalLogin() {
  const { novo } = useTemaAnoNovo();
  const [aberto, setAberto] = useState(false);
  if (!periodoNatalino()) return null;
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 h-0"><PiscaPiscaNatal /></div>
      {novo ? <><FogosAnoNovo /><ConfetesAnoNovo /></> : <><NeveNatal /><TrenoNatal /></>}
      <div className="fixed bottom-4 left-[44%] z-30 hidden md:flex items-end gap-1 lg:left-[47%]">
        {!novo && <PapaiNoel />}
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="natal-presente mb-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          title="Abrir presente"
          aria-label={novo ? "Abrir mensagem de Ano Novo" : "Abrir presente com mensagem de Natal"}
        >
          {novo ? <span className="ano-novo-conquista"><span>UM NOVO CICLO</span><strong>{anoNovo()}</strong><span>Novas conquistas, juntos.</span></span> : <IconePresente />}
        </button>
      </div>
      <MensagemNatal aberto={aberto} onOpenChange={setAberto} />
    </>
  );
}
