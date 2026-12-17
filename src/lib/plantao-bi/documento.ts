import { clientesBI, diasPeriodoBI, DIAS_BI, protegerParticaoBI, resumoBI, STATUS_BI, TIPOS_BI, CANAIS_BI, RECORRENCIA_BI, BI_VERSION, type EscopoBI, type RegistroBI } from '../plantao-bi';
export type ValorBI = string | number | boolean | null | { formula: string; result: string | number };
export interface TabelaBI { nome: string; titulo: string; aviso: string; colunas: string[]; linhas: ValorBI[][]; percentual?: number[]; datas?: number[]; horas?: number[] }
export interface DocumentoBI { escopo: EscopoBI; versao: 'completo' | 'gerencial'; geradoEm: string; tabelas: TabelaBI[]; qualidade: { analisados: number; duplicados: number; foraEscopo: number; revisao: number }; anterior: { de: string; ate: string } }
export const formulaBI = (formula: string, result: string | number): ValorBI => ({ formula, result });
const serial = (s: string) => { const [a, m, d] = s.split('-').map(Number); return (Date.UTC(a, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000; };
const hora = (s: string) => { const [h, m] = s.split(':').map(Number); return (h * 60 + m) / 1440; };
const safe = (v: number | null) => v === null ? 'Protegido' : v;
const contar = (r: RegistroBI[], k: keyof RegistroBI, v: string) => r.filter(x => x[k] === v).length;
const baseRef = (col: string, n: number, sheet = 'Base Consolidada') => `'${sheet}'!$${col}$6:$${col}$${Math.max(6, n + 5)}`;

export function montarDocumentoBI(rows: RegistroBI[], anteriores: RegistroBI[], escopo: EscopoBI, versao: 'completo' | 'gerencial', qualidade: DocumentoBI['qualidade'], anterior: DocumentoBI['anterior']): DocumentoBI {
  const completo = versao === 'completo';
  const n = rows.length, r = resumoBI(rows), ant = resumoBI(anteriores), clientes = clientesBI(rows);
  const tabelas: TabelaBI[] = [];
  const aviso = completo ? 'CONFIDENCIAL • Uso interno. Status atual na data da exportação.' : 'AGREGADO • Proteção mínima de 5. Partições com grupos pequenos são integralmente suprimidas; sem dados individuais ou ocultos.';
  const add = (t: TabelaBI) => { tabelas.push(t); return t; };
  const count = (k: string, v: string, qtd: number) => formulaBI(`COUNTIF(${baseRef(k,n)},"${v.replace(/"/g,'""')}")`, qtd);
  const resumo = add({ nome: 'Dashboard Executivo', titulo: `${escopo.empresa} | BI ${versao.toUpperCase()}`, aviso, colunas: ['Indicador', 'Período atual', 'Período anterior', 'Variação absoluta', 'Variação % / p.p.'], linhas: [], percentual: [] });
  const metrics: [string, number | null, number | null, boolean][] = [
    ['Total de atendimentos', n, ant.total, false], ['Clientes únicos identificados', r.clientes, ant.clientes, false], ['Clientes recorrentes',r.recorrentes,ant.recorrentes,false],
    ['Dias com atendimento',r.dias,ant.dias,false], ['Média por dia ativo',r.media,ant.media,false],
    ['Presencial',contar(rows,'canal','Presencial'),contar(anteriores,'canal','Presencial'),false], ['WhatsApp',contar(rows,'canal','WhatsApp'),contar(anteriores,'canal','WhatsApp'),false],
    ['Consulta',contar(rows,'tipo','Consulta'),contar(anteriores,'tipo','Consulta'),false], ['Exame',contar(rows,'tipo','Exame'),contar(anteriores,'tipo','Exame'),false],
    ['Outros',contar(rows,'tipo','Outros'),contar(anteriores,'tipo','Outros'),false], ['Reclamação',contar(rows,'tipo','Reclamação'),contar(anteriores,'tipo','Reclamação'),false],
    ...STATUS_BI.slice(0,4).map(s => [s,contar(rows,'status',s),contar(anteriores,'status',s),false] as [string,number,number,boolean]),
    ['Taxa de resolução',r.resolucao,ant.resolucao,true], ['Taxa de recorrência',r.recorrencia,ant.recorrencia,true],
  ];
  const refs: Record<string,string> = {
    'Total de atendimentos': `COUNTA(${baseRef('A',n)})`, 'Clientes únicos identificados': `SUM(${baseRef('T',n)})`,
    'Clientes recorrentes': `COUNTIFS(${baseRef('T',n)},1,${baseRef('U',n)},">=2")`, 'Dias com atendimento': `COUNTIF('Análise Diária'!C6:C${5+diasPeriodoBI(escopo.de,escopo.ate).length},">0")`,
    'Média por dia ativo': 'IFERROR(B6/B9,0)',
    'Taxa de resolução': 'IFERROR(B19/SUM(B17:B19),"Indisponível")', 'Taxa de recorrência': 'IFERROR(B8/B7,"Indisponível")',
  };
  const permitido = (label: string, z: ReturnType<typeof resumoBI>, dados: RegistroBI[]) => {
    if (z.total < 5) return false;
    const particao = (k: keyof RegistroBI, labels: string[]) => !protegerParticaoBI(labels.map(v => contar(dados,k,v))).some(v => v === null);
    if (['Total de atendimentos','Dias com atendimento','Média por dia ativo'].includes(label)) return true;
    if (['Clientes únicos identificados','Clientes recorrentes','Taxa de recorrência'].includes(label)) return !protegerParticaoBI([z.recorrentes,z.clientes-z.recorrentes]).some(v => v === null);
    if (CANAIS_BI.includes(label)) return particao('canal',CANAIS_BI);
    if (TIPOS_BI.includes(label)) return particao('tipo',TIPOS_BI);
    return particao('status',STATUS_BI);
  };
  for (const [label,atual,prev,taxa] of metrics) {
    const i = resumo.linhas.length+6;
    let f = refs[label];
    if (!f) { const col = CANAIS_BI.includes(label) ? 'K' : TIPOS_BI.includes(label) ? 'J' : 'L'; f = `COUNTIF(${baseRef(col,n)},"${label}")`; }
    // Gerencial never publishes independent small marginals that can recover suppressed partitions.
    const publish = completo || permitido(label,r,rows);
    const publishAnt = completo || permitido(label,ant,anteriores);
    const safeFormula: Record<string,string> = {'Média por dia ativo':'IFERROR(B6/B9,0)','Taxa de recorrência':'IFERROR(B8/B7,"Indisponível")'};
    const a: ValorBI = !publish ? 'Protegido' : atual === null ? 'Indisponível' : completo ? formulaBI(f, atual) : safeFormula[label] ? formulaBI(safeFormula[label],atual) : atual;
    let fAnt = f.replace(/'Base Consolidada'!\$([A-Z]+)\$6:\$\1\$\d+/g, (_, c: string) => baseRef(c, anteriores.length, 'Base Anterior'));
    if (label === 'Dias com atendimento') fAnt = `SUMPRODUCT(1/COUNTIF(${baseRef('B',anteriores.length,'Base Anterior')},${baseRef('B',anteriores.length,'Base Anterior')}))`;
    if (label === 'Média por dia ativo') fAnt = 'IFERROR(C6/C9,0)';
    if (taxa) fAnt = f.replace(/B(\d+)/g,'C$1');
    const b: ValorBI = !anteriores.length ? 'Indisponível' : !publishAnt ? 'Protegido' : prev === null ? 'Indisponível' : completo ? formulaBI(fAnt, prev) : prev;
    resumo.linhas.push([label,a,b,formulaBI(`IF(AND(ISNUMBER(B${i}),ISNUMBER(C${i})),B${i}-C${i},"Indisponível")`,typeof atual==='number' && typeof prev==='number' && publish && publishAnt && anteriores.length ? atual-prev : 'Indisponível'),
      formulaBI(`IFERROR(IF(AND(ISNUMBER(B${i}),ISNUMBER(C${i})),${taxa ? `B${i}-C${i}` : `(B${i}-C${i})/C${i}`},"Indisponível"),"Indisponível")`,typeof atual==='number' && typeof prev==='number' && prev && publish && publishAnt ? taxa ? atual-prev : (atual-prev)/prev : 'Indisponível')]);
  }
  const leitura = add({ nome:'Leitura Gerencial',titulo:'Leitura Gerencial',aviso:'Conclusões descritivas. Não atribuem causas, duração ou tempo de resolução.',colunas:['Leitura fundamentada'],linhas:[] });
  leitura.linhas.push([formulaBI('IF(ISNUMBER(\'Dashboard Executivo\'!B6),"O período reúne "&TEXT(\'Dashboard Executivo\'!B6,"0")&" atendimentos.","Volume protegido: amostra insuficiente.")', n>=5 || completo ? `O período reúne ${n} atendimentos.` : 'Volume protegido: amostra insuficiente.')]);
  leitura.linhas.push([formulaBI('IF(ISNUMBER(\'Dashboard Executivo\'!E6),"Variação de volume: "&TEXT(\'Dashboard Executivo\'!E6,"0.0%")&" frente ao período anterior.","Comparação indisponível ou protegida.")',ant.total && (completo||ant.total>=5&&n>=5) ? `Variação de volume: ${(((n-ant.total)/ant.total)*100).toFixed(1)}% frente ao período anterior.` : 'Comparação indisponível ou protegida.')]);
  leitura.linhas.push([completo ? `Canal predominante: ${r.canais[0]?.nome ?? 'Indisponível'}.` : 'Detalhes protegidos quando existirem grupos com menos de cinco registros.']);
  leitura.linhas.push([completo ? `Clientes com dois ou mais registros: ${r.recorrentes}.` : 'Recorrência publicada apenas em distribuição agregada segura.']);
  const daily = add({ nome:'Análise Diária',titulo:'Análise Diária',aviso, colunas:['Data','Dia da semana','Total','Presencial','WhatsApp','Consulta','Exame','Reclamação','Outros','Participação','Clientes únicos','Primeiro horário','Último horário','Horário de pico','Volume no pico','Pendente','Em andamento','Resolvido','Cancelado',...Array.from({length:24},(_,h)=>`${String(h).padStart(2,'0')}h`)],linhas:[],datas:[0],horas:[11,12],percentual:[9] });
  const dias = diasPeriodoBI(escopo.de,escopo.ate);
  // All daily dimensions are protected jointly, including hourly helpers.
  const dayValues = dias.flatMap(d=>{const a=rows.filter(x=>x.data===d);return [a.length,...CANAIS_BI.map(v=>contar(a,'canal',v)),...TIPOS_BI.map(v=>contar(a,'tipo',v)),...STATUS_BI.map(v=>contar(a,'status',v)),...Array.from({length:24},(_,h)=>contar(a,'horaCheia',`${String(h).padStart(2,'0')}h`))];});
  const protectDaily = !completo && protegerParticaoBI(dayValues).some(x=>x===null);
  dias.forEach((d,di)=>{
    const a=rows.filter(x=>x.data===d), sn=serial(d), ri=di+6;
    const c=(col:string,v:string,q:number)=>formulaBI(`COUNTIFS(${baseRef('B',n)},A${ri},${baseRef(col,n)},"${v}")`,q);
    const clocks=a.filter(x=>x.hora).map(x=>hora(x.hora));
    const hcounts=Array.from({length:24},(_,h)=>contar(a,'horaCheia',`${String(h).padStart(2,'0')}h`));
    const peak=Math.max(...hcounts);
    const values: ValorBI[]=[sn,DIAS_BI[new Date(`${d}T00:00:00`).getDay()],formulaBI(`COUNTIF(${baseRef('B',n)},A${ri})`,a.length),
      ...['Presencial','WhatsApp'].map(v=>c('K',v,contar(a,'canal',v))),...['Consulta','Exame','Reclamação','Outros'].map(v=>c('J',v,contar(a,'tipo',v))),
      formulaBI(`IFERROR(C${ri}/'Dashboard Executivo'!B6,0)`,n?a.length/n:0),
      // First CPF occurrence on each day, independent of global first occurrence.
      formulaBI(`SUMPRODUCT((${baseRef('B',n)}=A${ri})*(${baseRef('S',n)}=TRUE)/IF(COUNTIFS(${baseRef('G',n)},${baseRef('G',n)},${baseRef('B',n)},${baseRef('B',n)})=0,1,COUNTIFS(${baseRef('G',n)},${baseRef('G',n)},${baseRef('B',n)},${baseRef('B',n)})))`,clientesBI(a).length),
      clocks.length ? formulaBI(`MINIFS(${baseRef('D',n)},${baseRef('B',n)},A${ri},${baseRef('D',n)},">=0")`,Math.min(...clocks)) : '',
      clocks.length ? formulaBI(`MAXIFS(${baseRef('D',n)},${baseRef('B',n)},A${ri})`,Math.max(...clocks)) : '',
      formulaBI(`IF(MAX(T${ri}:AQ${ri})=0,"Indisponível",INDEX(T$5:AQ$5,1,MATCH(MAX(T${ri}:AQ${ri}),T${ri}:AQ${ri},0)))`,peak?`${String(hcounts.indexOf(peak)).padStart(2,'0')}h`:'Indisponível'),
      formulaBI(`MAX(T${ri}:AQ${ri})`,peak),...STATUS_BI.slice(0,4).map(v=>c('L',v,contar(a,'status',v))),...hcounts.map((q,h)=>c('E',`${String(h).padStart(2,'0')}h`,q))];
    daily.linhas.push(completo?values:values.map((v,i)=>i<2?v:protectDaily?'Protegido': typeof v==='object'&&v!==null?'result'in v?v.result:null:v));
  });
  const dimension=(nome:string,titulo:string,col:string,field:'tipo'|'canal'|'status'|'assunto'|'natureza'|'horaCheia',labels:string[])=>{
    const qs=labels.map(v=>contar(rows,field,v));const protectedValues=completo?qs:protegerParticaoBI(qs);
    return add({nome,titulo,aviso,colunas:['Categoria','Quantidade','Participação'],linhas:labels.map((v,i)=>[v,completo?count(col,v,qs[i]):safe(protectedValues[i]),formulaBI(`IFERROR(IF(ISNUMBER(B${i+6}),B${i+6}/SUM(B$6:B$${labels.length+5}),"Protegido"),0)`,protectedValues[i]===null?'Protegido':n?qs[i]/n:0)]),percentual:[2]});
  };
  dimension('Análise de Canais','Análise de Canais','K','canal',CANAIS_BI);
  dimension('Análise de Tipos','Análise de Tipos','J','tipo',TIPOS_BI);
  dimension(completo?'Indicadores de Atenção':'Atenção Agregada','Status atuais dos atendimentos','L','status',STATUS_BI);
  const assuntos=r.assuntos.map(x=>x.nome);
  const assuntoTable=dimension('Análise de Assuntos','Ranking de Assuntos','N','assunto',assuntos);
  assuntoTable.colunas.push('Natureza','Presencial','WhatsApp','Reclamação','Outros registros','% Reclamações');
  const subjectCounts=assuntos.flatMap(v=>{const a=rows.filter(x=>x.assunto===v);return [contar(a,'canal','Presencial'),contar(a,'canal','WhatsApp'),contar(a,'tipo','Reclamação'),a.length-contar(a,'tipo','Reclamação')];});
  const protectSubjects=!completo&&protegerParticaoBI(subjectCounts).some(x=>x===null);
  assuntoTable.linhas.forEach((line,i)=>{const a=rows.filter(x=>x.assunto===assuntos[i]);const q=contar(a,'tipo','Reclamação');const cc=(c:string,v:string,res:number)=>formulaBI(`COUNTIFS(${baseRef('N',n)},A${i+6},${baseRef(c,n)},"${v}")`,res);
    line.push(a[0]?.natureza??'Não classificado',...['Presencial','WhatsApp'].map(v=>completo?cc('K',v,contar(a,'canal',v)):protectSubjects?'Protegido':contar(a,'canal',v)),completo?cc('J','Reclamação',q):protectSubjects?'Protegido':q,completo?formulaBI(`B${i+6}-G${i+6}`,a.length-q):protectSubjects?'Protegido':a.length-q,formulaBI(`IFERROR(IF(ISNUMBER(G${i+6}),G${i+6}/B${i+6},"Protegido"),0)`,protectSubjects?'Protegido':a.length?q/a.length:0));
  });
  dimension('Natureza das Demandas','Natureza das Demandas','O','natureza',r.naturezas.map(x=>x.nome));
  const hours=Array.from({length:24},(_,h)=>`${String(h).padStart(2,'0')}h`);
  const horas=dimension('Análise de Horários','Distribuição por hora e mapa de calor','E','horaCheia',[...hours,'Não informado']);
  horas.colunas.push(...DIAS_BI);
  const heatCounts=[...hours,'Não informado'].flatMap(h=>DIAS_BI.map(d=>rows.filter(x=>x.horaCheia===h&&x.dia===d).length));
  const protectedHeat=!completo&&protegerParticaoBI(heatCounts).some(x=>x===null);
  horas.linhas.forEach((line,i)=>DIAS_BI.forEach((d,j)=>{const q=heatCounts[i*7+j];line.push(completo?formulaBI(`COUNTIFS(${baseRef('E',n)},A${i+6},${baseRef('C',n)},${String.fromCharCode(68+j)}$5)`,q):protectedHeat?'Protegido':q);}));
  const freq=RECORRENCIA_BI.map((_,i)=>clientes.filter(c=>Math.min(c.qtd,4)===i+1).length);
  const protectedFreq=completo?freq:protegerParticaoBI(freq);
  add({nome:completo?'Recorrência':'Recorrência Agregada',titulo:'Frequência de utilização no período',aviso,colunas:['Classificação','Clientes','Participação'],linhas:RECORRENCIA_BI.map((v,i)=>[v,completo?formulaBI(`COUNTIF('Clientes Atendidos'!H6:H${Math.max(6,clientes.length+5)},A${i+6})`,freq[i]):safe(protectedFreq[i]),formulaBI(`IFERROR(IF(ISNUMBER(B${i+6}),B${i+6}/SUM(B$6:B$9),"Protegido"),0)`,protectedFreq[i]===null?'Protegido':clientes.length?freq[i]/clientes.length:0)]),percentual:[2]});
  if(completo){
    add({nome:'Clientes Atendidos',titulo:'Clientes identificados por CPF válido',aviso,colunas:['Nome','CPF','Matrícula','Atendimentos','Primeiro registro','Último registro','Assuntos','Recorrência','Intervalo médio (dias)'],linhas:clientes.map((c,i)=>[c.nome,c.cpf,c.matricula,count('G',c.cpf,c.qtd),formulaBI(`MINIFS(${baseRef('B',n)},${baseRef('G',n)},B${i+6})`,serial(c.primeiro)),formulaBI(`MAXIFS(${baseRef('B',n)},${baseRef('G',n)},B${i+6})`,serial(c.ultimo)),c.assuntos,formulaBI(`IF(D${i+6}>=4,"4 ou mais atendimentos",IF(D${i+6}=1,"1 atendimento",D${i+6}&" atendimentos"))`,c.classe),c.intervaloDias===null?'Indisponível':c.intervaloDias]),datas:[4,5]});
    add({nome:'Casos de Atenção',titulo:'Acompanhamento interno — não é histórico de resoluções',aviso,colunas:['Data','Hora','Nome','CPF','Tipo','Canal','Natureza','Assunto','Status atual','Observação original'],linhas:rows.filter(x=>x.tipo==='Reclamação'||['Pendente','Em andamento'].includes(x.status)).map(x=>[serial(x.data),x.hora?hora(x.hora):'',x.nome,x.cpf,x.tipo,x.canal,x.natureza,x.assunto,x.status,x.observacao]),datas:[0],horas:[1]});
    const base=(dados:RegistroBI[],name:string)=>add({nome:name,titulo:name,aviso,colunas:['ID','Data','Dia da semana','Hora','Hora cheia','Nome','CPF','Matrícula','Empresa','Tipo','Canal','Status atual','Assunto original','Assunto padronizado','Natureza','Origem classificação','Observação original','Abertura (ISO)','CPF válido','Primeiro registro CPF','Frequência CPF','Qualidade'],linhas:dados.map((x,i)=>[x.id,serial(x.data),x.dia,x.hora?hora(x.hora):'',x.horaCheia,x.nome,x.cpf,x.matricula,x.empresa,x.tipo,x.canal,x.status,x.assuntoOriginal,x.assunto,x.natureza,x.origem,x.observacao,x.abertura,x.cpfValido,formulaBI(`IF(AND(S${i+6},COUNTIF(G$6:G${i+6},G${i+6})=1),1,0)`,x.cpfValido&&dados.findIndex(z=>z.cpf===x.cpf)===i?1:0),formulaBI(`IF(S${i+6},COUNTIF(${baseRef('G',dados.length,name)},G${i+6}),0)`,x.cpfValido?dados.filter(z=>z.cpf===x.cpf).length:0),x.problemas.join('; ')]),datas:[1],horas:[3]});
    base(rows,'Base Consolidada');base(anteriores,'Base Anterior');
  }else{
    // Separate safe marginal summaries only. No row identifiers, CPFs, narratives,
    // individual dates/hours, pseudonyms, or recoverable microdata are serialized.
    const aggregate=add({nome:'Base Desidentificada',titulo:'Base consolidada agregada — sem microdados',aviso,colunas:['Dimensão','Categoria','Quantidade publicável'],linhas:[]});
    for(const tab of tabelas.filter(t=>['Análise de Canais','Análise de Tipos','Atenção Agregada','Análise de Assuntos','Natureza das Demandas','Recorrência Agregada'].includes(t.nome))) {
      tab.linhas.forEach(line=>aggregate.linhas.push([tab.nome,line[0],typeof line[1]==='object'&&line[1]!==null?'Protegido':line[1]]));
    }
  }
  add({nome:'Qualidade da Base',titulo:'Conciliação e qualidade',aviso,colunas:['Verificação','Quantidade'],linhas:[['Registros no escopo',completo?n:n>=5?n:'Protegido'],['Duplicatas por ID excluídas',completo?qualidade.duplicados:'Protegido'],['Fora do escopo ou data inválida',completo?qualidade.foraEscopo:'Protegido'],['Registros para revisão',completo?qualidade.revisao:'Protegido'],['CPF ausente ou inválido',completo?rows.filter(x=>!x.cpfValido).length:'Protegido'],['Assunto sem validação humana',completo?rows.filter(x=>x.assunto==='Não classificado').length:'Protegido']]});
  add({nome:'Dicionário e Critérios',titulo:'Dicionário e Critérios',aviso:'Fonte: SIGA • Fotografia fechada dos atendimentos autorizados na exportação. Sem conexões externas, macros ou inclusão de novos registros.',colunas:['Critério','Definição'],linhas:[
    ['Versão',BI_VERSION],['Escopo',`${escopo.empresa} | ${escopo.de} a ${escopo.ate}`],['Período anterior',`${anterior.de} a ${anterior.ate} — imediatamente anterior, igual duração`],
    ['Total','IDs distintos com empresa/data válidas, exclusivamente dentro do período. CPF inválido não exclui atendimento.'],
    ['CPF','Texto, zeros preservados. Únicos e recorrentes só por CPF com dígitos verificadores válidos; nunca por nome.'],
    ['Recorrência','1 atendimento; 2 recorrente; 3 recorrente frequente; 4 ou mais alta recorrência. Cancelados incluídos no volume e recorrência; separados no status.'],
    ['Resolução','Resolvidos / (Resolvidos + Pendentes + Em andamento). Cancelados e status desconhecidos fora do denominador.'],
    ['Média diária','Total / dias com atendimento. Dias sem registros figuram com zero.'],
    ['Status','Status da exportação; legado sem status explícito usa somente o booleano resolvido e é sinalizado. Não representa evolução histórica.'],
    ['Horário','Hora cheia. Data do plantão; hora do registro informada no SIGA. Abertura ISO separada; nunca é conclusão.'],
    ['Intervalo entre registros','Média de intervalos consecutivos por CPF válido com data/hora válida. Não é duração nem tempo de resolução.'],
    ['Classificação','Usa motivo/especialidade do catálogo com validação manual. Sugestões IA não aprovadas ficam Não classificado; originais preservados no Completo. Nenhuma IA executada nesta exportação.'],
    ['Gerencial','Somente agregados. Toda partição que contenha algum resultado positivo menor que 5 é suprimida, incluindo seus totais derivados. Sem PII, microdados, abas ocultas ou comentários individuais. Indicadores auxiliares suprimidos conservadoramente.'],
    ['Comparação','Anterior sem dados: Indisponível; divisão por zero nunca gera erro. Taxas variam em pontos percentuais.'],
    ['Atualização','Fórmulas recalculadas ao abrir sobre o snapshot interno. Não busca dados novos do SIGA.'],
    ['Interatividade desta versão','Filtros de tabelas estruturadas e gráficos nativos editáveis vinculados às tabelas. Não contém Tabelas Dinâmicas, Gráficos Dinâmicos ou Segmentações nativas conectadas.'],
    ['Compatibilidade','XLSX sem macros. Conferência automatizada e LibreOffice; homologação no Microsoft Excel Professional Plus 2026 ainda necessária.'],
  ]});
  return {escopo,versao,geradoEm:new Date().toISOString(),tabelas,qualidade:completo?qualidade:{analisados:0,duplicados:0,foraEscopo:0,revisao:0},anterior};
}
