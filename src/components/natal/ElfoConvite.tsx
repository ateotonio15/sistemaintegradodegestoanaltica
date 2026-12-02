import { Button } from '@/components/ui/button';

export function ElfoConvite({ onOpen }: { onOpen: () => void }) {
  return <div className="convite-elfo-cena">
    <svg viewBox="0 0 300 170" aria-hidden="true" className="convite-elfo-arte">
      <ellipse cx="157" cy="155" rx="132" ry="5" className="elfo-sombra" />
      <path d="M72 107 Q116 142 171 119" className="elfo-corda" />
      <g className="convite-elfo-personagem">
        <path d="M52 115 L47 140 34 142 Q25 144 29 133 L38 130 39 112 M66 115 L78 133 88 132 Q100 130 96 143 L74 145 54 120" className="elfo-verde" />
        <path d="M39 127 L48 128 M68 128 L76 123" className="elfo-meia" />
        <path d="M41 83 Q59 77 72 92 L69 119 Q54 127 35 116 Z" className="elfo-verde" />
        <path d="M38 108 L70 108 69 115 36 115Z" className="elfo-escuro" />
        <rect x="50" y="107" width="10" height="9" rx="1" className="elfo-dourado" />
        <rect x="53" y="110" width="4" height="3" className="elfo-escuro" />
        <path d="M65 88 Q77 87 87 101 L76 110 62 98" className="elfo-verde" />
        <ellipse cx="79" cy="108" rx="8" ry="6" className="elfo-pele" />
        <path d="M39 86 L48 96 55 87 63 94 67 82" className="elfo-vermelho" />
        <path d="M36 57 L23 50 Q20 66 37 70 M64 54 L76 46 Q82 62 66 68" className="elfo-pele" />
        <ellipse cx="50" cy="65" rx="20" ry="23" className="elfo-pele" />
        <path d="M34 58 Q34 44 55 45 L65 58 64 43 37 43Z" className="elfo-cabelo" />
        <path d="M29 47 Q39 23 60 19 Q78 17 82 34 L71 29 Q53 28 63 48Z" className="elfo-verde" />
        <path d="M29 46 Q47 39 66 45 L65 54 Q46 49 30 55Z" className="elfo-vermelho" />
        <circle cx="82" cy="34" r="5" className="elfo-dourado" />
        <path d="M39 62 Q42 59 45 62 M55 61 Q58 58 61 61" className="elfo-rosto" />
        <ellipse cx="41" cy="66" rx="2" ry="3" className="elfo-escuro" />
        <ellipse cx="58" cy="65" rx="2" ry="3" className="elfo-escuro" />
        <ellipse cx="36" cy="73" rx="4" ry="2.5" className="elfo-bochecha" />
        <path d="M45 76 Q51 83 58 74" className="elfo-rosto" />
        <path d="M48 68 L46 72 51 72" className="elfo-rosto" />
      </g>
      <g>
        <path d="M161 129 L157 148 M256 127 L258 146 M148 149 L269 149 Q285 149 284 137 Q283 132 278 132" className="elfo-patim" />
        <path d="M150 103 Q167 103 170 118 L250 118 Q265 117 271 102 L280 103 Q278 133 255 135 L174 135 Q156 131 150 103Z" className="elfo-vermelho" />
        <path d="M163 120 Q169 129 181 129 L252 129 Q267 128 273 114" className="elfo-patim" />
        <g className="convite-saco-presente">
        <path d="M196 62 Q178 88 177 108 Q177 121 219 122 Q259 122 257 102 Q255 80 234 61Z" className="elfo-saco" />
        <path d="M199 65 L189 45 209 49 219 40 230 48 244 43 234 65Z" className="elfo-saco" />
        <path d="M198 64 Q216 69 236 63 M211 65 Q207 83 199 85 M219 66 Q231 79 238 75" className="elfo-fita" />
        <path d="M187 98 Q186 111 200 114 M242 89 Q247 102 242 111" className="elfo-saco-dobra" />
        <path d="M210 86 L216 81 222 86 229 85 230 102 209 103Z" className="elfo-dourado" />
        <path d="M219 86 L220 102 M209 92 L230 91" className="elfo-fita" />
        </g>
        <rect x="151" y="91" width="30" height="25" rx="2" className="elfo-verde" />
        <path d="M166 91 L166 116 M151 99 L181 99 M166 91 Q150 78 153 87 Q154 92 166 91 Q183 76 180 86 Q176 91 166 91" className="elfo-fita" />
      </g>
    </svg>
    <Button variant="ghost" className="convite-saco-botao" onClick={onOpen}
      aria-label="Abrir convite da Confraternização de Final de Ano" title="Confraternização de Final de Ano">
      <span className="sr-only">Abrir convite da Confraternização de Final de Ano</span>
    </Button>
  </div>;
}