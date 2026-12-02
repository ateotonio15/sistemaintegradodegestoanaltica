// src/lib/cpf-status.ts
function normalizarCpf(v) {
  return String(v ?? "").replace(/\D/g, "");
}
function cpfValidoLocal(v) {
  const c = normalizarCpf(v);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += parseInt(c[i]) * (n + 1 - i);
    const r = s * 10 % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === parseInt(c[9]) && calc(10) === parseInt(c[10]);
}

// src/lib/relatorio-atendimentos.ts
function periodoAnterior(de, ate) {
  const d = /* @__PURE__ */ new Date(de + "T00:00:00"), a = /* @__PURE__ */ new Date(ate + "T00:00:00");
  const dias = Math.round((a.getTime() - d.getTime()) / 864e5) + 1;
  const fim = new Date(d);
  fim.setDate(fim.getDate() - 1);
  const ini = new Date(fim);
  ini.setDate(ini.getDate() - (dias - 1));
  const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  return { de: iso(ini), ate: iso(fim) };
}

// src/lib/plantoes-observacao.ts
function parseObservacaoPlantao(texto) {
  const raw = String(texto ?? "").trim();
  if (!raw) return { matricula: "", observacao: "" };
  let matricula = "";
  const linhas = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const restantes = [];
  for (const linha of linhas) {
    const m = linha.match(/matr[ií]cula\s*[:\-]?\s*([^\s|,;]+)/i);
    if (m && !matricula) {
      matricula = m[1].trim();
      const resto = linha.replace(m[0], "").replace(/^[\s:\-|,;]+/, "").trim();
      if (resto) restantes.push(resto);
      continue;
    }
    restantes.push(linha);
  }
  return { matricula, observacao: restantes.join(" \xB7 ") };
}

// src/lib/plantao-bi.ts
var BI_VERSION = "1.0";
var TIPOS_BI = ["Consulta", "Exame", "Outros", "Reclama\xE7\xE3o", "N\xE3o informado"];
var CANAIS_BI = ["Presencial", "WhatsApp", "N\xE3o informado"];
var STATUS_BI = ["Pendente", "Em andamento", "Resolvido", "Cancelado", "N\xE3o informado"];
var RECORRENCIA_BI = ["1 atendimento", "2 atendimentos", "3 atendimentos", "4 ou mais atendimentos"];
var DIAS_BI = ["Domingo", "Segunda-feira", "Ter\xE7a-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "S\xE1bado"];
function dataLocalBI(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]) ? d : null;
}
var isoLocalBI = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function diasPeriodoBI(de, ate) {
  const d = dataLocalBI(de), fim = dataLocalBI(ate);
  if (!d || !fim || fim < d) throw new Error("Per\xEDodo inv\xE1lido.");
  const dias = [];
  while (d <= fim) {
    dias.push(isoLocalBI(d));
    d.setDate(d.getDate() + 1);
  }
  return dias;
}
function prepararBaseBI(fontes, escopo, classificar) {
  diasPeriodoBI(escopo.de, escopo.ate);
  if (!escopo.empresaId || escopo.empresaId === "all") throw new Error("Selecione uma empresa para exportar o BI.");
  const vistos = /* @__PURE__ */ new Set();
  let duplicados = 0, foraEscopo = 0;
  const rows = [];
  for (const r of fontes) {
    if (!r.plantao || r.plantao.empresa_id !== escopo.empresaId || !dataLocalBI(r.plantao.data) || r.plantao.data < escopo.de || r.plantao.data > escopo.ate) {
      foraEscopo++;
      continue;
    }
    if (!r.id || vistos.has(r.id)) {
      duplicados++;
      continue;
    }
    vistos.add(r.id);
    const problemas = [];
    const p = (r.assunto ?? "").split("\xB7").map((s) => s.trim());
    const rawTipo = p[0] === "Exames" ? "Exame" : p[0];
    const tipo = TIPOS_BI.includes(rawTipo) ? rawTipo : "N\xE3o informado";
    const canal = CANAIS_BI.includes(p[1]) ? p[1] : "N\xE3o informado";
    const status = STATUS_BI.includes(p[2]) ? p[2] : r.resolvido ? "Resolvido" : "Pendente";
    if (tipo === "N\xE3o informado") problemas.push("Tipo ausente ou n\xE3o reconhecido");
    if (canal === "N\xE3o informado") problemas.push("Canal ausente ou n\xE3o reconhecido");
    if (!STATUS_BI.includes(p[2])) problemas.push("Status legado: usado indicador resolvido");
    if (STATUS_BI.includes(p[2]) && p[2] === "Resolvido" !== r.resolvido) problemas.push("Status e indicador resolvido divergentes");
    const horaOk = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(r.hora ?? "");
    if (!horaOk) problemas.push("Hor\xE1rio ausente ou inv\xE1lido");
    const cpf = normalizarCpf(r.cpf), cpfValido = cpfValidoLocal(cpf);
    if (!cpfValido) problemas.push("CPF ausente ou inv\xE1lido");
    if (!r.nome_cliente?.trim()) problemas.push("Nome ausente");
    const c = classificar(r.motivo, r.especialidade, r.classificacao_origem);
    if (c.assunto === "N\xE3o classificado") problemas.push("Assunto sem classifica\xE7\xE3o validada");
    const obs = r.observacao ?? "";
    const { matricula } = parseObservacaoPlantao(obs);
    rows.push({
      id: r.id,
      data: r.plantao.data,
      dia: DIAS_BI[dataLocalBI(r.plantao.data)?.getDay() ?? 0],
      hora: horaOk ? (r.hora ?? "").slice(0, 5) : "",
      horaCheia: horaOk ? `${(r.hora ?? "").slice(0, 2)}h` : "N\xE3o informado",
      nome: r.nome_cliente ?? "",
      cpf,
      cpfValido,
      matricula,
      empresa: escopo.empresa,
      tipo,
      canal,
      status,
      assuntoOriginal: r.assunto ?? "",
      assunto: c.assunto,
      natureza: c.natureza,
      origem: c.origem,
      observacao: obs,
      abertura: r.created_at,
      problemas
    });
  }
  rows.sort((a, b) => a.data.localeCompare(b.data) || a.hora.localeCompare(b.hora) || a.id.localeCompare(b.id));
  return { rows, duplicados, foraEscopo, revisao: rows.filter((r) => r.problemas.length).length };
}
function clientesBI(rows) {
  const mapa = /* @__PURE__ */ new Map();
  rows.filter((r) => r.cpfValido).forEach((r) => mapa.set(r.cpf, [...mapa.get(r.cpf) ?? [], r]));
  return [...mapa.entries()].map(([cpf, registros]) => {
    const ordenados = [...registros].sort((a, b) => `${a.data} ${a.hora}`.localeCompare(`${b.data} ${b.hora}`));
    const tempos = ordenados.filter((r) => r.hora).map((r) => (/* @__PURE__ */ new Date(`${r.data}T${r.hora}:00`)).getTime());
    const intervalos = tempos.slice(1).map((t, i) => (t - tempos[i]) / 864e5);
    return {
      cpf,
      nome: ordenados[0]?.nome ?? "",
      matricula: ordenados[0]?.matricula ?? "",
      qtd: registros.length,
      primeiro: ordenados[0]?.data ?? "",
      ultimo: ordenados.at(-1)?.data ?? "",
      assuntos: [...new Set(registros.map((r) => r.assunto))].join("; "),
      classe: RECORRENCIA_BI[Math.min(registros.length, 4) - 1],
      intervaloDias: intervalos.length ? intervalos.reduce((a, b) => a + b, 0) / intervalos.length : null
    };
  }).sort((a, b) => b.qtd - a.qtd || a.cpf.localeCompare(b.cpf));
}
function resumoBI(rows) {
  const clientes = clientesBI(rows), dias = new Set(rows.map((r) => r.data)).size;
  const por = (k) => {
    const m = /* @__PURE__ */ new Map();
    rows.forEach((r) => m.set(r[k], (m.get(r[k]) ?? 0) + 1));
    return [...m].map(([nome, qtd]) => ({ nome, qtd })).sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome));
  };
  const resolvidos = rows.filter((r) => r.status === "Resolvido").length;
  const denominador = rows.filter((r) => ["Resolvido", "Pendente", "Em andamento"].includes(r.status)).length;
  const recorrentes = clientes.filter((c) => c.qtd >= 2).length;
  return {
    total: rows.length,
    clientes: clientes.length,
    recorrentes,
    dias,
    media: dias ? rows.length / dias : 0,
    resolvidos,
    denominador,
    resolucao: denominador ? resolvidos / denominador : null,
    recorrencia: clientes.length ? recorrentes / clientes.length : null,
    canais: por("canal"),
    tipos: por("tipo"),
    status: por("status"),
    assuntos: por("assunto"),
    naturezas: por("natureza"),
    horas: por("horaCheia"),
    semana: por("dia")
  };
}
function protegerParticaoBI(valores, minimo = 5) {
  if (valores.some((n) => n > 0 && n < minimo)) return valores.map(() => null);
  return valores.map((n) => n === 0 ? 0 : n);
}
var nomeArquivoBI = (e, versao) => {
  const nome = e.empresa.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "");
  const fmt = (s) => s.split("-").reverse().join("-");
  return `${nome}_BI_${versao.toUpperCase()}_${fmt(e.de)}_A_${fmt(e.ate)}_v${BI_VERSION}.xlsx`;
};

// src/lib/plantao-bi/documento.ts
var formulaBI = (formula, result) => ({ formula, result });
var serial = (s) => {
  const [a, m, d] = s.split("-").map(Number);
  return (Date.UTC(a, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5;
};
var hora = (s) => {
  const [h, m] = s.split(":").map(Number);
  return (h * 60 + m) / 1440;
};
var safe = (v) => v === null ? "Protegido" : v;
var contar = (r, k, v) => r.filter((x) => x[k] === v).length;
var baseRef = (col, n, sheet = "Base Consolidada") => `'${sheet}'!$${col}$6:$${col}$${Math.max(6, n + 5)}`;
function montarDocumentoBI(rows, anteriores, escopo, versao, qualidade, anterior) {
  const completo = versao === "completo";
  const n = rows.length, r = resumoBI(rows), ant = resumoBI(anteriores), clientes = clientesBI(rows);
  const tabelas = [];
  const aviso = completo ? "CONFIDENCIAL \u2022 Uso interno. Status atual na data da exporta\xE7\xE3o." : "AGREGADO \u2022 Prote\xE7\xE3o m\xEDnima de 5. Parti\xE7\xF5es com grupos pequenos s\xE3o integralmente suprimidas; sem dados individuais ou ocultos.";
  const add = (t) => {
    tabelas.push(t);
    return t;
  };
  const count = (k, v, qtd) => formulaBI(`COUNTIF(${baseRef(k, n)},"${v.replace(/"/g, '""')}")`, qtd);
  const resumo = add({ nome: "Dashboard Executivo", titulo: `${escopo.empresa} | BI ${versao.toUpperCase()}`, aviso, colunas: ["Indicador", "Per\xEDodo atual", "Per\xEDodo anterior", "Varia\xE7\xE3o absoluta", "Varia\xE7\xE3o % / p.p."], linhas: [], percentual: [] });
  const metrics = [
    ["Total de atendimentos", n, ant.total, false],
    ["Clientes \xFAnicos identificados", r.clientes, ant.clientes, false],
    ["Clientes recorrentes", r.recorrentes, ant.recorrentes, false],
    ["Dias com atendimento", r.dias, ant.dias, false],
    ["M\xE9dia por dia ativo", r.media, ant.media, false],
    ["Presencial", contar(rows, "canal", "Presencial"), contar(anteriores, "canal", "Presencial"), false],
    ["WhatsApp", contar(rows, "canal", "WhatsApp"), contar(anteriores, "canal", "WhatsApp"), false],
    ["Consulta", contar(rows, "tipo", "Consulta"), contar(anteriores, "tipo", "Consulta"), false],
    ["Exame", contar(rows, "tipo", "Exame"), contar(anteriores, "tipo", "Exame"), false],
    ["Outros", contar(rows, "tipo", "Outros"), contar(anteriores, "tipo", "Outros"), false],
    ["Reclama\xE7\xE3o", contar(rows, "tipo", "Reclama\xE7\xE3o"), contar(anteriores, "tipo", "Reclama\xE7\xE3o"), false],
    ...STATUS_BI.slice(0, 4).map((s) => [s, contar(rows, "status", s), contar(anteriores, "status", s), false]),
    ["Taxa de resolu\xE7\xE3o", r.resolucao, ant.resolucao, true],
    ["Taxa de recorr\xEAncia", r.recorrencia, ant.recorrencia, true]
  ];
  const refs = {
    "Total de atendimentos": `COUNTA(${baseRef("A", n)})`,
    "Clientes \xFAnicos identificados": `SUM(${baseRef("T", n)})`,
    "Clientes recorrentes": `COUNTIFS(${baseRef("T", n)},1,${baseRef("U", n)},">=2")`,
    "Dias com atendimento": `COUNTIF('An\xE1lise Di\xE1ria'!C6:C${5 + diasPeriodoBI(escopo.de, escopo.ate).length},">0")`,
    "M\xE9dia por dia ativo": "IFERROR(B6/B9,0)",
    "Taxa de resolu\xE7\xE3o": 'IFERROR(B19/SUM(B17:B19),"Indispon\xEDvel")',
    "Taxa de recorr\xEAncia": 'IFERROR(B8/B7,"Indispon\xEDvel")'
  };
  const permitido = (label, z, dados) => {
    if (z.total < 5) return false;
    const particao = (k, labels) => !protegerParticaoBI(labels.map((v) => contar(dados, k, v))).some((v) => v === null);
    if (["Total de atendimentos", "Dias com atendimento", "M\xE9dia por dia ativo"].includes(label)) return true;
    if (["Clientes \xFAnicos identificados", "Clientes recorrentes", "Taxa de recorr\xEAncia"].includes(label)) return !protegerParticaoBI([z.recorrentes, z.clientes - z.recorrentes]).some((v) => v === null);
    if (CANAIS_BI.includes(label)) return particao("canal", CANAIS_BI);
    if (TIPOS_BI.includes(label)) return particao("tipo", TIPOS_BI);
    return particao("status", STATUS_BI);
  };
  for (const [label, atual, prev, taxa] of metrics) {
    const i = resumo.linhas.length + 6;
    let f = refs[label];
    if (!f) {
      const col = CANAIS_BI.includes(label) ? "K" : TIPOS_BI.includes(label) ? "J" : "L";
      f = `COUNTIF(${baseRef(col, n)},"${label}")`;
    }
    const publish = completo || permitido(label, r, rows);
    const publishAnt = completo || permitido(label, ant, anteriores);
    const safeFormula = { "M\xE9dia por dia ativo": "IFERROR(B6/B9,0)", "Taxa de recorr\xEAncia": 'IFERROR(B8/B7,"Indispon\xEDvel")' };
    const a = !publish ? "Protegido" : atual === null ? "Indispon\xEDvel" : completo ? formulaBI(f, atual) : safeFormula[label] ? formulaBI(safeFormula[label], atual) : atual;
    let fAnt = f.replace(/'Base Consolidada'!\$([A-Z]+)\$6:\$\1\$\d+/g, (_, c) => baseRef(c, anteriores.length, "Base Anterior"));
    if (label === "Dias com atendimento") fAnt = `SUMPRODUCT(1/COUNTIF(${baseRef("B", anteriores.length, "Base Anterior")},${baseRef("B", anteriores.length, "Base Anterior")}))`;
    if (label === "M\xE9dia por dia ativo") fAnt = "IFERROR(C6/C9,0)";
    if (taxa) fAnt = f.replace(/B(\d+)/g, "C$1");
    const b = !anteriores.length ? "Indispon\xEDvel" : !publishAnt ? "Protegido" : prev === null ? "Indispon\xEDvel" : completo ? formulaBI(fAnt, prev) : prev;
    resumo.linhas.push([
      label,
      a,
      b,
      formulaBI(`IF(AND(ISNUMBER(B${i}),ISNUMBER(C${i})),B${i}-C${i},"Indispon\xEDvel")`, typeof atual === "number" && typeof prev === "number" && publish && publishAnt && anteriores.length ? atual - prev : "Indispon\xEDvel"),
      formulaBI(`IFERROR(IF(AND(ISNUMBER(B${i}),ISNUMBER(C${i})),${taxa ? `B${i}-C${i}` : `(B${i}-C${i})/C${i}`},"Indispon\xEDvel"),"Indispon\xEDvel")`, typeof atual === "number" && typeof prev === "number" && prev && publish && publishAnt ? taxa ? atual - prev : (atual - prev) / prev : "Indispon\xEDvel")
    ]);
  }
  const leitura = add({ nome: "Leitura Gerencial", titulo: "Leitura Gerencial", aviso: "Conclus\xF5es descritivas. N\xE3o atribuem causas, dura\xE7\xE3o ou tempo de resolu\xE7\xE3o.", colunas: ["Leitura fundamentada"], linhas: [] });
  leitura.linhas.push([formulaBI(`IF(ISNUMBER('Dashboard Executivo'!B6),"O per\xEDodo re\xFAne "&TEXT('Dashboard Executivo'!B6,"0")&" atendimentos.","Volume protegido: amostra insuficiente.")`, n >= 5 || completo ? `O per\xEDodo re\xFAne ${n} atendimentos.` : "Volume protegido: amostra insuficiente.")]);
  leitura.linhas.push([formulaBI(`IF(ISNUMBER('Dashboard Executivo'!E6),"Varia\xE7\xE3o de volume: "&TEXT('Dashboard Executivo'!E6,"0.0%")&" frente ao per\xEDodo anterior.","Compara\xE7\xE3o indispon\xEDvel ou protegida.")`, ant.total && (completo || ant.total >= 5 && n >= 5) ? `Varia\xE7\xE3o de volume: ${((n - ant.total) / ant.total * 100).toFixed(1)}% frente ao per\xEDodo anterior.` : "Compara\xE7\xE3o indispon\xEDvel ou protegida.")]);
  leitura.linhas.push([completo ? `Canal predominante: ${r.canais[0]?.nome ?? "Indispon\xEDvel"}.` : "Detalhes protegidos quando existirem grupos com menos de cinco registros."]);
  leitura.linhas.push([completo ? `Clientes com dois ou mais registros: ${r.recorrentes}.` : "Recorr\xEAncia publicada apenas em distribui\xE7\xE3o agregada segura."]);
  const daily = add({ nome: "An\xE1lise Di\xE1ria", titulo: "An\xE1lise Di\xE1ria", aviso, colunas: ["Data", "Dia da semana", "Total", "Presencial", "WhatsApp", "Consulta", "Exame", "Reclama\xE7\xE3o", "Outros", "Participa\xE7\xE3o", "Clientes \xFAnicos", "Primeiro hor\xE1rio", "\xDAltimo hor\xE1rio", "Hor\xE1rio de pico", "Volume no pico", "Pendente", "Em andamento", "Resolvido", "Cancelado", ...Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}h`)], linhas: [], datas: [0], horas: [11, 12], percentual: [9] });
  const dias = diasPeriodoBI(escopo.de, escopo.ate);
  const dayValues = dias.flatMap((d) => {
    const a = rows.filter((x) => x.data === d);
    return [a.length, ...CANAIS_BI.map((v) => contar(a, "canal", v)), ...TIPOS_BI.map((v) => contar(a, "tipo", v)), ...STATUS_BI.map((v) => contar(a, "status", v)), ...Array.from({ length: 24 }, (_, h) => contar(a, "horaCheia", `${String(h).padStart(2, "0")}h`))];
  });
  const protectDaily = !completo && protegerParticaoBI(dayValues).some((x) => x === null);
  dias.forEach((d, di) => {
    const a = rows.filter((x) => x.data === d), sn = serial(d), ri = di + 6;
    const c = (col, v, q) => formulaBI(`COUNTIFS(${baseRef("B", n)},A${ri},${baseRef(col, n)},"${v}")`, q);
    const clocks = a.filter((x) => x.hora).map((x) => hora(x.hora));
    const hcounts = Array.from({ length: 24 }, (_, h) => contar(a, "horaCheia", `${String(h).padStart(2, "0")}h`));
    const peak = Math.max(...hcounts);
    const values = [
      sn,
      DIAS_BI[(/* @__PURE__ */ new Date(`${d}T00:00:00`)).getDay()],
      formulaBI(`COUNTIF(${baseRef("B", n)},A${ri})`, a.length),
      ...["Presencial", "WhatsApp"].map((v) => c("K", v, contar(a, "canal", v))),
      ...["Consulta", "Exame", "Reclama\xE7\xE3o", "Outros"].map((v) => c("J", v, contar(a, "tipo", v))),
      formulaBI(`IFERROR(C${ri}/'Dashboard Executivo'!B6,0)`, n ? a.length / n : 0),
      // First CPF occurrence on each day, independent of global first occurrence.
      formulaBI(`SUMPRODUCT((${baseRef("B", n)}=A${ri})*(${baseRef("S", n)}=TRUE)/IF(COUNTIFS(${baseRef("G", n)},${baseRef("G", n)},${baseRef("B", n)},${baseRef("B", n)})=0,1,COUNTIFS(${baseRef("G", n)},${baseRef("G", n)},${baseRef("B", n)},${baseRef("B", n)})))`, clientesBI(a).length),
      clocks.length ? formulaBI(`MINIFS(${baseRef("D", n)},${baseRef("B", n)},A${ri},${baseRef("D", n)},">=0")`, Math.min(...clocks)) : "",
      clocks.length ? formulaBI(`MAXIFS(${baseRef("D", n)},${baseRef("B", n)},A${ri})`, Math.max(...clocks)) : "",
      formulaBI(`IF(MAX(T${ri}:AQ${ri})=0,"Indispon\xEDvel",INDEX(T$5:AQ$5,1,MATCH(MAX(T${ri}:AQ${ri}),T${ri}:AQ${ri},0)))`, peak ? `${String(hcounts.indexOf(peak)).padStart(2, "0")}h` : "Indispon\xEDvel"),
      formulaBI(`MAX(T${ri}:AQ${ri})`, peak),
      ...STATUS_BI.slice(0, 4).map((v) => c("L", v, contar(a, "status", v))),
      ...hcounts.map((q, h) => c("E", `${String(h).padStart(2, "0")}h`, q))
    ];
    daily.linhas.push(completo ? values : values.map((v, i) => i < 2 ? v : protectDaily ? "Protegido" : typeof v === "object" && v !== null ? "result" in v ? v.result : null : v));
  });
  const dimension = (nome, titulo, col, field, labels) => {
    const qs = labels.map((v) => contar(rows, field, v));
    const protectedValues = completo ? qs : protegerParticaoBI(qs);
    return add({ nome, titulo, aviso, colunas: ["Categoria", "Quantidade", "Participa\xE7\xE3o"], linhas: labels.map((v, i) => [v, completo ? count(col, v, qs[i]) : safe(protectedValues[i]), formulaBI(`IFERROR(IF(ISNUMBER(B${i + 6}),B${i + 6}/SUM(B$6:B$${labels.length + 5}),"Protegido"),0)`, protectedValues[i] === null ? "Protegido" : n ? qs[i] / n : 0)]), percentual: [2] });
  };
  dimension("An\xE1lise de Canais", "An\xE1lise de Canais", "K", "canal", CANAIS_BI);
  dimension("An\xE1lise de Tipos", "An\xE1lise de Tipos", "J", "tipo", TIPOS_BI);
  dimension(completo ? "Indicadores de Aten\xE7\xE3o" : "Aten\xE7\xE3o Agregada", "Status atuais dos atendimentos", "L", "status", STATUS_BI);
  const assuntos = r.assuntos.map((x) => x.nome);
  const assuntoTable = dimension("An\xE1lise de Assuntos", "Ranking de Assuntos", "N", "assunto", assuntos);
  assuntoTable.colunas.push("Natureza", "Presencial", "WhatsApp", "Reclama\xE7\xE3o", "Outros registros", "% Reclama\xE7\xF5es");
  const subjectCounts = assuntos.flatMap((v) => {
    const a = rows.filter((x) => x.assunto === v);
    return [contar(a, "canal", "Presencial"), contar(a, "canal", "WhatsApp"), contar(a, "tipo", "Reclama\xE7\xE3o"), a.length - contar(a, "tipo", "Reclama\xE7\xE3o")];
  });
  const protectSubjects = !completo && protegerParticaoBI(subjectCounts).some((x) => x === null);
  assuntoTable.linhas.forEach((line, i) => {
    const a = rows.filter((x) => x.assunto === assuntos[i]);
    const q = contar(a, "tipo", "Reclama\xE7\xE3o");
    const cc = (c, v, res) => formulaBI(`COUNTIFS(${baseRef("N", n)},A${i + 6},${baseRef(c, n)},"${v}")`, res);
    line.push(a[0]?.natureza ?? "N\xE3o classificado", ...["Presencial", "WhatsApp"].map((v) => completo ? cc("K", v, contar(a, "canal", v)) : protectSubjects ? "Protegido" : contar(a, "canal", v)), completo ? cc("J", "Reclama\xE7\xE3o", q) : protectSubjects ? "Protegido" : q, completo ? formulaBI(`B${i + 6}-G${i + 6}`, a.length - q) : protectSubjects ? "Protegido" : a.length - q, formulaBI(`IFERROR(IF(ISNUMBER(G${i + 6}),G${i + 6}/B${i + 6},"Protegido"),0)`, protectSubjects ? "Protegido" : a.length ? q / a.length : 0));
  });
  dimension("Natureza das Demandas", "Natureza das Demandas", "O", "natureza", r.naturezas.map((x) => x.nome));
  const hours = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}h`);
  const horas = dimension("An\xE1lise de Hor\xE1rios", "Distribui\xE7\xE3o por hora e mapa de calor", "E", "horaCheia", [...hours, "N\xE3o informado"]);
  horas.colunas.push(...DIAS_BI);
  const heatCounts = [...hours, "N\xE3o informado"].flatMap((h) => DIAS_BI.map((d) => rows.filter((x) => x.horaCheia === h && x.dia === d).length));
  const protectedHeat = !completo && protegerParticaoBI(heatCounts).some((x) => x === null);
  horas.linhas.forEach((line, i) => DIAS_BI.forEach((d, j) => {
    const q = heatCounts[i * 7 + j];
    line.push(completo ? formulaBI(`COUNTIFS(${baseRef("E", n)},A${i + 6},${baseRef("C", n)},${String.fromCharCode(68 + j)}$5)`, q) : protectedHeat ? "Protegido" : q);
  }));
  const freq = RECORRENCIA_BI.map((_, i) => clientes.filter((c) => Math.min(c.qtd, 4) === i + 1).length);
  const protectedFreq = completo ? freq : protegerParticaoBI(freq);
  add({ nome: completo ? "Recorr\xEAncia" : "Recorr\xEAncia Agregada", titulo: "Frequ\xEAncia de utiliza\xE7\xE3o no per\xEDodo", aviso, colunas: ["Classifica\xE7\xE3o", "Clientes", "Participa\xE7\xE3o"], linhas: RECORRENCIA_BI.map((v, i) => [v, completo ? formulaBI(`COUNTIF('Clientes Atendidos'!H6:H${Math.max(6, clientes.length + 5)},A${i + 6})`, freq[i]) : safe(protectedFreq[i]), formulaBI(`IFERROR(IF(ISNUMBER(B${i + 6}),B${i + 6}/SUM(B$6:B$9),"Protegido"),0)`, protectedFreq[i] === null ? "Protegido" : clientes.length ? freq[i] / clientes.length : 0)]), percentual: [2] });
  if (completo) {
    add({ nome: "Clientes Atendidos", titulo: "Clientes identificados por CPF v\xE1lido", aviso, colunas: ["Nome", "CPF", "Matr\xEDcula", "Atendimentos", "Primeiro registro", "\xDAltimo registro", "Assuntos", "Recorr\xEAncia", "Intervalo m\xE9dio (dias)"], linhas: clientes.map((c, i) => [c.nome, c.cpf, c.matricula, count("G", c.cpf, c.qtd), formulaBI(`MINIFS(${baseRef("B", n)},${baseRef("G", n)},B${i + 6})`, serial(c.primeiro)), formulaBI(`MAXIFS(${baseRef("B", n)},${baseRef("G", n)},B${i + 6})`, serial(c.ultimo)), c.assuntos, formulaBI(`IF(D${i + 6}>=4,"4 ou mais atendimentos",IF(D${i + 6}=1,"1 atendimento",D${i + 6}&" atendimentos"))`, c.classe), c.intervaloDias === null ? "Indispon\xEDvel" : c.intervaloDias]), datas: [4, 5] });
    add({ nome: "Casos de Aten\xE7\xE3o", titulo: "Acompanhamento interno \u2014 n\xE3o \xE9 hist\xF3rico de resolu\xE7\xF5es", aviso, colunas: ["Data", "Hora", "Nome", "CPF", "Tipo", "Canal", "Natureza", "Assunto", "Status atual", "Observa\xE7\xE3o original"], linhas: rows.filter((x) => x.tipo === "Reclama\xE7\xE3o" || ["Pendente", "Em andamento"].includes(x.status)).map((x) => [serial(x.data), x.hora ? hora(x.hora) : "", x.nome, x.cpf, x.tipo, x.canal, x.natureza, x.assunto, x.status, x.observacao]), datas: [0], horas: [1] });
    const base = (dados, name) => add({ nome: name, titulo: name, aviso, colunas: ["ID", "Data", "Dia da semana", "Hora", "Hora cheia", "Nome", "CPF", "Matr\xEDcula", "Empresa", "Tipo", "Canal", "Status atual", "Assunto original", "Assunto padronizado", "Natureza", "Origem classifica\xE7\xE3o", "Observa\xE7\xE3o original", "Abertura (ISO)", "CPF v\xE1lido", "Primeiro registro CPF", "Frequ\xEAncia CPF", "Qualidade"], linhas: dados.map((x, i) => [x.id, serial(x.data), x.dia, x.hora ? hora(x.hora) : "", x.horaCheia, x.nome, x.cpf, x.matricula, x.empresa, x.tipo, x.canal, x.status, x.assuntoOriginal, x.assunto, x.natureza, x.origem, x.observacao, x.abertura, x.cpfValido, formulaBI(`IF(AND(S${i + 6},COUNTIF(G$6:G${i + 6},G${i + 6})=1),1,0)`, x.cpfValido && dados.findIndex((z) => z.cpf === x.cpf) === i ? 1 : 0), formulaBI(`IF(S${i + 6},COUNTIF(${baseRef("G", dados.length, name)},G${i + 6}),0)`, x.cpfValido ? dados.filter((z) => z.cpf === x.cpf).length : 0), x.problemas.join("; ")]), datas: [1], horas: [3] });
    base(rows, "Base Consolidada");
    base(anteriores, "Base Anterior");
  } else {
    const aggregate = add({ nome: "Base Desidentificada", titulo: "Base consolidada agregada \u2014 sem microdados", aviso, colunas: ["Dimens\xE3o", "Categoria", "Quantidade public\xE1vel"], linhas: [] });
    for (const tab of tabelas.filter((t) => ["An\xE1lise de Canais", "An\xE1lise de Tipos", "Aten\xE7\xE3o Agregada", "An\xE1lise de Assuntos", "Natureza das Demandas", "Recorr\xEAncia Agregada"].includes(t.nome))) {
      tab.linhas.forEach((line) => aggregate.linhas.push([tab.nome, line[0], typeof line[1] === "object" && line[1] !== null ? "Protegido" : line[1]]));
    }
  }
  add({ nome: "Qualidade da Base", titulo: "Concilia\xE7\xE3o e qualidade", aviso, colunas: ["Verifica\xE7\xE3o", "Quantidade"], linhas: [["Registros no escopo", completo ? n : n >= 5 ? n : "Protegido"], ["Duplicatas por ID exclu\xEDdas", completo ? qualidade.duplicados : "Protegido"], ["Fora do escopo ou data inv\xE1lida", completo ? qualidade.foraEscopo : "Protegido"], ["Registros para revis\xE3o", completo ? qualidade.revisao : "Protegido"], ["CPF ausente ou inv\xE1lido", completo ? rows.filter((x) => !x.cpfValido).length : "Protegido"], ["Assunto sem valida\xE7\xE3o humana", completo ? rows.filter((x) => x.assunto === "N\xE3o classificado").length : "Protegido"]] });
  add({ nome: "Dicion\xE1rio e Crit\xE9rios", titulo: "Dicion\xE1rio e Crit\xE9rios", aviso: "Fonte: SIGA \u2022 Fotografia fechada dos atendimentos autorizados na exporta\xE7\xE3o. Sem conex\xF5es externas, macros ou inclus\xE3o de novos registros.", colunas: ["Crit\xE9rio", "Defini\xE7\xE3o"], linhas: [
    ["Vers\xE3o", BI_VERSION],
    ["Escopo", `${escopo.empresa} | ${escopo.de} a ${escopo.ate}`],
    ["Per\xEDodo anterior", `${anterior.de} a ${anterior.ate} \u2014 imediatamente anterior, igual dura\xE7\xE3o`],
    ["Total", "IDs distintos com empresa/data v\xE1lidas, exclusivamente dentro do per\xEDodo. CPF inv\xE1lido n\xE3o exclui atendimento."],
    ["CPF", "Texto, zeros preservados. \xDAnicos e recorrentes s\xF3 por CPF com d\xEDgitos verificadores v\xE1lidos; nunca por nome."],
    ["Recorr\xEAncia", "1 atendimento; 2 recorrente; 3 recorrente frequente; 4 ou mais alta recorr\xEAncia. Cancelados inclu\xEDdos no volume e recorr\xEAncia; separados no status."],
    ["Resolu\xE7\xE3o", "Resolvidos / (Resolvidos + Pendentes + Em andamento). Cancelados e status desconhecidos fora do denominador."],
    ["M\xE9dia di\xE1ria", "Total / dias com atendimento. Dias sem registros figuram com zero."],
    ["Status", "Status da exporta\xE7\xE3o; legado sem status expl\xEDcito usa somente o booleano resolvido e \xE9 sinalizado. N\xE3o representa evolu\xE7\xE3o hist\xF3rica."],
    ["Hor\xE1rio", "Hora cheia. Data do plant\xE3o; hora do registro informada no SIGA. Abertura ISO separada; nunca \xE9 conclus\xE3o."],
    ["Intervalo entre registros", "M\xE9dia de intervalos consecutivos por CPF v\xE1lido com data/hora v\xE1lida. N\xE3o \xE9 dura\xE7\xE3o nem tempo de resolu\xE7\xE3o."],
    ["Classifica\xE7\xE3o", "Usa motivo/especialidade do cat\xE1logo com valida\xE7\xE3o manual. Sugest\xF5es IA n\xE3o aprovadas ficam N\xE3o classificado; originais preservados no Completo. Nenhuma IA executada nesta exporta\xE7\xE3o."],
    ["Gerencial", "Somente agregados. Toda parti\xE7\xE3o que contenha algum resultado positivo menor que 5 \xE9 suprimida, incluindo seus totais derivados. Sem PII, microdados, abas ocultas ou coment\xE1rios individuais. Indicadores auxiliares suprimidos conservadoramente."],
    ["Compara\xE7\xE3o", "Anterior sem dados: Indispon\xEDvel; divis\xE3o por zero nunca gera erro. Taxas variam em pontos percentuais."],
    ["Atualiza\xE7\xE3o", "F\xF3rmulas recalculadas ao abrir sobre o snapshot interno. N\xE3o busca dados novos do SIGA."],
    ["Interatividade desta vers\xE3o", "Filtros de tabelas estruturadas e gr\xE1ficos nativos edit\xE1veis vinculados \xE0s tabelas. N\xE3o cont\xE9m Tabelas Din\xE2micas, Gr\xE1ficos Din\xE2micos ou Segmenta\xE7\xF5es nativas conectadas."],
    ["Compatibilidade", "XLSX sem macros. Confer\xEAncia automatizada e LibreOffice; homologa\xE7\xE3o no Microsoft Excel Professional Plus 2026 ainda necess\xE1ria."]
  ] });
  return { escopo, versao, geradoEm: (/* @__PURE__ */ new Date()).toISOString(), tabelas, qualidade: completo ? qualidade : { analisados: 0, duplicados: 0, foraEscopo: 0, revisao: 0 }, anterior };
}

// src/lib/plantao-bi/classificacao.ts
var MOTIVOS_BI = ["Consulta com especialista", "Dificuldade com o app Samel", "Exames", "Guia de autoriza\xE7\xE3o", "Altera\xE7\xE3o cadastral", "Agendamento em telemedicina", "Reclama\xE7\xE3o (vaga/encaixe)", "Outros"];
var ESPECIALIDADES_BI = ["Ortopedia", "Endocrinologia", "Ginecologia", "Sa\xFAde mental (psiquiatria, psicologia, neuropsicologia)", "Cirurgias", "Urologia", "Oncologia", "Neuropediatria", "Dermatologia", "Cardiologia", "Outras especialidades"];
function classificarBI(motivo, especialidade, origem) {
  if (origem !== "manual" || !motivo || !MOTIVOS_BI.includes(motivo)) return { assunto: "N\xE3o classificado", natureza: "N\xE3o classificado", origem: origem === "ia" ? "IA \u2014 aguardando valida\xE7\xE3o" : "Sem valida\xE7\xE3o" };
  const natureza = { "Consulta com especialista": "Consultas", "Dificuldade com o app Samel": "Suporte/App", "Exames": "Exames", "Guia de autoriza\xE7\xE3o": "Autoriza\xE7\xE3o/Guia", "Altera\xE7\xE3o cadastral": "Cadastro", "Agendamento em telemedicina": "Consultas", "Reclama\xE7\xE3o (vaga/encaixe)": "Acesso/Reclama\xE7\xE3o", "Outros": "Outros" };
  const assunto = motivo === "Consulta com especialista" ? especialidade && ESPECIALIDADES_BI.includes(especialidade) ? especialidade : "Outras especialidades" : motivo === "Dificuldade com o app Samel" ? "Acesso ao aplicativo" : motivo;
  return { assunto, natureza: natureza[motivo] ?? "Outros", origem: "Valida\xE7\xE3o humana" };
}
function podeExportarCompletoBI(roles) {
  return roles.includes("admin") || roles.includes("executivo");
}
export {
  BI_VERSION,
  CANAIS_BI,
  DIAS_BI,
  ESPECIALIDADES_BI,
  MOTIVOS_BI,
  RECORRENCIA_BI,
  STATUS_BI,
  TIPOS_BI,
  classificarBI,
  clientesBI,
  dataLocalBI,
  diasPeriodoBI,
  formulaBI,
  isoLocalBI,
  montarDocumentoBI,
  nomeArquivoBI,
  periodoAnterior,
  podeExportarCompletoBI,
  prepararBaseBI,
  protegerParticaoBI,
  resumoBI
};
