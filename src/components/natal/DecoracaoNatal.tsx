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
    const on = periodoNatalino() && !oculto;
    document.documentElement.classList.toggle("natal-ativo", on);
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
          <span key={i} className={`natal-luz ${CORES[i % 4]}`} style={{ animationDelay: `${((i * 7) % 11) * 0.37}s`, animationDuration: `${3.2 + ((i * 5) % 7) * 0.35}s` }} />
        ))}
      </div>
    </div>
  );
}

const V = (n: string) => `hsl(var(--natal-${n}))`;

function Rena({ x }: { x: number }) {
  return (
    <g transform={`translate(${x},0)`} className="natal-rena">
      <path style={{ stroke: V("marrom") }} d="M8 22 q10 -8 22 0 l4 -10 q2 -3 5 -1 l-2 6 4 -2" fill="none" strokeWidth="2.2" strokeLinecap="round" />
      <path style={{ stroke: V("marrom-escuro") }} d="M36 9 l-3 -7 M36 9 l3 -6 M33 5 l-3 -1 M39 6 l3 -1" strokeWidth="1.4" strokeLinecap="round" />
      <ellipse style={{ fill: V("marrom") }} cx="19" cy="22" rx="12" ry="5.5" />
      <circle style={{ fill: V("marrom") }} cx="40" cy="12" r="3.6" />
      <circle cx="43.5" cy="12.5" r="1.4" style={{ fill: x === 0 ? V("vermelho") : V("marrom-escuro") }} />
      <path style={{ stroke: V("marrom-escuro") }} className="natal-pata-a" d="M11 26 l-3 8 M27 26 l3 8" strokeWidth="2" strokeLinecap="round" />
      <path style={{ stroke: V("marrom-escuro") }} className="natal-pata-b" d="M14 26 l2 8 M24 26 l-2 8" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** Trenó do Papai Noel puxado por renas, cruzando a tela de tempos em tempos. */
export function TrenoNatal() {
  return (
    <div aria-hidden className="pointer-events-none fixed top-20 left-0 z-20 natal-treno select-none">
      <svg width="230" height="60" viewBox="0 0 230 60" className="natal-treno-balanco drop-shadow-lg">
        {/* rédeas */}
        <path style={{ stroke: V("amarelo") }} d="M70 30 Q110 38 150 26 M118 32 Q140 30 165 26" fill="none" strokeWidth="1" />
        {/* trenó + Papai Noel (atrás) */}
        <g transform="translate(0,4)">
          <circle style={{ fill: V("pele") }} cx="40" cy="12" r="8" />
          <path style={{ fill: V("vermelho") }} d="M31 10 q9 -14 18 0 z" />
          <circle style={{ fill: V("branco") }} cx="52" cy="4" r="2.6" />
          <path style={{ fill: V("branco") }} d="M33 14 q7 10 14 0 q-7 4 -14 0" />
          <rect style={{ fill: V("vermelho") }} x="30" y="18" width="20" height="14" rx="5" />
          <rect style={{ fill: V("verde") }} x="18" y="12" width="12" height="12" rx="2" />
          <rect style={{ fill: V("amarelo") }} x="22" y="12" width="3" height="12" />
          <path style={{ fill: V("vermelho") }} d="M10 22 h56 q6 0 6 6 v4 q0 8 -10 8 h-44 q-8 0 -8 -8 z" />
          <path style={{ stroke: V("amarelo") }} d="M14 24 h52" strokeWidth="2" />
          <path style={{ stroke: V("amarelo") }} d="M6 46 h62 q8 0 10 -8" fill="none" strokeWidth="2.5" strokeLinecap="round" />
          <path style={{ stroke: V("amarelo") }} d="M20 40 v6 M56 40 v6" strokeWidth="2" />
        </g>
        <Rena x={100} />
        <Rena x={150} />
        {/* rastro de brilho */}
        <g className="natal-brilho">
          <circle style={{ fill: V("amarelo") }} cx="4" cy="44" r="1.5" />
          <circle style={{ fill: V("amarelo") }} cx="-8" cy="38" r="1" />
          <circle style={{ fill: V("branco") }} cx="-16" cy="48" r="1.2" />
        </g>
      </svg>
    </div>
  );
}

/** Flocos de neve discretos caindo ao fundo. */
export function NeveNatal() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {Array.from({ length: 18 }).map((_, i) => (
        <span key={i} className="natal-floco" style={{ left: `${(i * 53) % 100}%`, animationDelay: `${(i * 1.7) % 12}s`, animationDuration: `${10 + (i % 5) * 3}s`, fontSize: `${11 + (i % 4) * 4}px` }}>❄</span>
      ))}
    </div>
  );
}

/** Arvorezinha para o rodapé do menu lateral. */
export function ArvoreNatal() {
  return (
    <svg aria-hidden width="22" height="26" viewBox="0 0 22 26" className="natal-only">
      <path style={{ fill: V("amarelo") }} d="M11 1 l3 3 -3 0 z" />
      <path style={{ fill: V("verde") }} d="M11 3 L3 13 h4 L2 20 h18 l-5 -7 h4 z" />
      <rect style={{ fill: V("marrom") }} x="9" y="20" width="4" height="5" />
      <circle style={{ fill: V("vermelho") }} cx="8" cy="15" r="1.2" className="natal-luz-bola" />
      <circle style={{ fill: V("amarelo") }} cx="14" cy="11" r="1.2" className="natal-luz-bola" />
      <circle style={{ fill: V("azul") }} cx="13" cy="17" r="1.2" className="natal-luz-bola" />
    </svg>
  );
}

export function SeloBoasFestas() {
  return (
    <span className="natal-only inline-flex items-center gap-1 rounded-full bg-natal-vermelho px-2 py-0.5 text-[10px] font-semibold text-natal-vermelho-foreground">
      <TreePine className="h-3 w-3" /> Boas Festas
    </span>
  );
}

/** Fogos de artifício discretos para a fase de Ano Novo. */
export function FogosAnoNovo() {
  const fogos = [
    { l: "18%", t: "22%", c: "amarelo", d: "0s" },
    { l: "72%", t: "16%", c: "vermelho", d: "1.3s" },
    { l: "45%", t: "30%", c: "azul", d: "2.6s" },
    { l: "88%", t: "38%", c: "verde", d: "3.9s" },
  ];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {fogos.map((f, i) => (
        <span key={i} className="natal-fogo" style={{ left: f.l, top: f.t, animationDelay: f.d, ["--brilho" as string]: `var(--natal-${f.c})` }} />
      ))}
    </div>
  );
}

/** Enfeites discretos nas extremidades do topo da Home (galho, bolas, presente, árvore desfocada). */
export function EnfeitesTopoHome() {
  return (
    <div aria-hidden className="natal-only pointer-events-none absolute inset-0 z-[1] hidden md:block">
      <svg className="natal-galho absolute left-0 top-0" width="150" height="90" viewBox="0 0 150 90">
        <path d="M0 8 Q60 18 140 6" style={{ stroke: V("verde") }} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
        {[16, 34, 52, 70, 88, 106, 124].map((x, i) => (
          <path key={x} d={`M${x} ${11 - i * 0.3} l-6 ${i % 2 ? 9 : -7} M${x} ${11 - i * 0.3} l6 ${i % 2 ? 8 : -6}`} style={{ stroke: V("verde") }} strokeWidth="2" opacity="0.55" strokeLinecap="round" />
        ))}
        <line x1="44" y1="13" x2="44" y2="38" style={{ stroke: V("amarelo") }} strokeWidth="1" opacity="0.6" />
        <circle cx="44" cy="44" r="7" style={{ fill: V("vermelho") }} opacity="0.85" className="natal-bola" />
        <line x1="98" y1="10" x2="98" y2="26" style={{ stroke: V("amarelo") }} strokeWidth="1" opacity="0.6" />
        <circle cx="98" cy="31" r="5" style={{ fill: V("amarelo") }} opacity="0.8" className="natal-bola" />
      </svg>
      <div className="natal-arvore-desfocada absolute -right-6 bottom-0 h-56 w-40" />
      <svg className="absolute right-10 bottom-6" width="34" height="34" viewBox="0 0 34 34">
        <rect x="4" y="12" width="26" height="19" rx="3" style={{ fill: V("vermelho") }} opacity="0.85" />
        <rect x="2" y="8" width="30" height="6" rx="2" style={{ fill: V("vermelho") }} />
        <rect x="15" y="8" width="4" height="23" style={{ fill: V("amarelo") }} />
        <path d="M17 8 q-7 -8 -9 -2 q2 3 9 2 q7 1 9 -2 q-2 -6 -9 2" style={{ fill: V("amarelo") }} />
      </svg>
    </div>
  );
}
