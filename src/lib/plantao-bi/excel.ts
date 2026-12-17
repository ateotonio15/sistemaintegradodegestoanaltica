import type { DocumentoBI, TabelaBI, ValorBI } from './documento';
const PALETA_BI={primary:'FF166534',ink:'FF172C27',muted:'FF526860',paper:'FFFFFFFF',wash:'FFF0F6F3',border:'FFDDE7E1',input:'FF0000FF',accent:'FF147D92',warning:'FFB56B18',danger:'FFB42332'};
const xml=(s:unknown)=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const val=(v:ValorBI)=>typeof v==='object'&&v!==null?v.result:v;
const relNS='http://schemas.openxmlformats.org/package/2006/relationships';
const chartNS='http://schemas.openxmlformats.org/drawingml/2006/chart';
const drawNS='http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const mainNS='http://schemas.openxmlformats.org/drawingml/2006/main';
interface GraficoBI { sheet:string; titulo:string; cat:number; series:{col:number;nome:string}[]; horizontal?:boolean; stacked?:boolean; max?:number }
function chartXml(t:TabelaBI,g:GraficoBI,id:number){
  const lines=t.linhas.slice(0,g.max??t.linhas.length),last=lines.length+5;
  const col=(c:number)=>{let s='';for(let n=c+1;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
  const strCache=(vs:unknown[])=>`<c:strCache><c:ptCount val="${vs.length}"/>${vs.map((v,i)=>`<c:pt idx="${i}"><c:v>${xml(v)}</c:v></c:pt>`).join('')}</c:strCache>`;
  // SpreadsheetML uses 8-digit ARGB; DrawingML uses 6-digit sRGB.
  const colors=[PALETA_BI.primary,PALETA_BI.accent,PALETA_BI.warning,PALETA_BI.danger].map(c=>c.slice(-6));
  const series=g.series.map((s,i)=>`<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:v>${xml(s.nome)}</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="${colors[i%colors.length]}"/></a:solidFill></c:spPr><c:cat><c:strRef><c:f>'${xml(t.nome)}'!$${col(g.cat)}$6:$${col(g.cat)}$${last}</c:f>${strCache(lines.map(r=>t.datas?.includes(g.cat)?typeof val(r[g.cat])==='number'?new Date((Number(val(r[g.cat]))-25569)*86400000).toLocaleDateString('pt-BR',{timeZone:'UTC'}):val(r[g.cat]):val(r[g.cat])))}</c:strRef></c:cat><c:val><c:numRef><c:f>'${xml(t.nome)}'!$${col(s.col)}$6:$${col(s.col)}$${last}</c:f><c:numCache><c:formatCode>0</c:formatCode><c:ptCount val="${lines.length}"/>${lines.map((r,j)=>typeof val(r[s.col])==='number'?`<c:pt idx="${j}"><c:v>${val(r[s.col])}</c:v></c:pt>`:'').join('')}</c:numCache></c:numRef></c:val></c:ser>`).join('');
  const catId=1000+id*2,valId=catId+1;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="${chartNS}" xmlns:a="${mainNS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:lang val="pt-BR"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="pt-BR" sz="1200" b="1"/><a:t>${xml(g.titulo)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="${g.horizontal?'bar':'col'}"/><c:grouping val="${g.stacked?'stacked':'clustered'}"/>${series}<c:gapWidth val="65"/><c:overlap val="${g.stacked?100:0}"/><c:axId val="${catId}"/><c:axId val="${valId}"/></c:barChart><c:catAx><c:axId val="${catId}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="${g.horizontal?'l':'b'}"/><c:tickLblPos val="nextTo"/><c:crossAx val="${valId}"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/></c:catAx><c:valAx><c:axId val="${valId}"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:axPos val="${g.horizontal?'b':'l'}"/><c:majorGridlines/><c:numFmt formatCode="0" sourceLinked="0"/><c:tickLblPos val="nextTo"/><c:crossAx val="${catId}"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea><c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/><c:showDLblsOverMax val="0"/></c:chart></c:chartSpace>`;
}
export async function gerarExcelBI(doc:DocumentoBI):Promise<Uint8Array>{
  const [{default:ExcelJS},{default:JSZip}]=await Promise.all([import('exceljs'),import('jszip')]);
  const wb=new ExcelJS.Workbook();
  wb.creator='SIGA • Samel';wb.title=`BI de Plantões — ${doc.escopo.empresa}`;wb.subject='Fotografia fechada dos atendimentos';wb.description=`BI ${doc.versao} • ${doc.escopo.de} a ${doc.escopo.ate}`;
  wb.calcProperties.fullCalcOnLoad=true;
  wb.views=[{x:0,y:0,width:16000,height:10000,firstSheet:0,activeTab:0,visibility:'visible'}];
  const fmt=(s:string)=>s.split('-').reverse().join('/');
  doc.tabelas.forEach((t,ti)=>{
    const ws=wb.addWorksheet(t.nome,{views:[{state:'frozen',ySplit:5,showGridLines:false}],properties:{tabColor:{argb:PALETA_BI.primary}},pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});
    const end=Math.max(t.colunas.length,5);ws.mergeCells(1,1,1,end);ws.getCell('A1').value=t.titulo;
    ws.getCell('A1').font={name:'Arial',size:18,bold:true,color:{argb:PALETA_BI.paper}};ws.getCell('A1').fill={type:'pattern',pattern:'solid',fgColor:{argb:PALETA_BI.primary}};ws.getRow(1).height=38;
    ws.mergeCells(2,1,2,end);ws.getCell('A2').value=`Período: ${fmt(doc.escopo.de)} a ${fmt(doc.escopo.ate)} | Anterior: ${fmt(doc.anterior.de)} a ${fmt(doc.anterior.ate)} | v1.0`;
    ws.getCell('A2').font={name:'Arial',size:10,color:{argb:PALETA_BI.muted}};ws.getRow(2).height=24;
    ws.mergeCells(3,1,3,end);ws.getCell('A3').value=t.aviso;ws.getCell('A3').alignment={wrapText:true,vertical:'middle'};ws.getCell('A3').font={name:'Arial',size:10,color:{argb:PALETA_BI.muted}};ws.getRow(3).height=32;
    ws.getCell('A4').value={text:'← Dashboard',hyperlink:"#'Dashboard Executivo'!A1"};ws.getCell('A4').font={name:'Arial',size:10,color:{argb:PALETA_BI.primary},underline:true};
    const rows=t.linhas.map(r=>r.map(v=>v===null?'':typeof v==='object'?{...v,formula:v.formula.replace(/\b(MINIFS|MAXIFS)\(/g,'_xlfn.$1(')}:v));
    if(rows.length)ws.addTable({name:`BI_${doc.versao}_${ti+1}`,ref:'A5',headerRow:true,totalsRow:false,style:{theme:'TableStyleMedium4',showRowStripes:true},columns:t.colunas.map(name=>({name,filterButton:true})),rows});
    else { ws.getRow(5).values=t.colunas;if(!t.nome.startsWith('Base'))ws.getCell('A6').value='Sem registros no período.'; }
    ws.getRow(5).height=30;
    ws.columns.forEach((c,i)=>{c.width=ti===0?(i===0?35:22):t.nome==='Dicionário e Critérios'?(i===0?28:110):Math.min(42,Math.max(18,(t.colunas[i]?.length??12)+3));});
    ws.eachRow((row,ri)=>{if(ri<5)return;row.eachCell(c=>{c.font={name:'Arial',size:10,color:{argb:ri===5?PALETA_BI.paper:typeof c.value==='object'&&c.value!==null&&'formula'in c.value?PALETA_BI.ink:PALETA_BI.ink},bold:ri===5};c.alignment={vertical:'middle',wrapText:true};if(ri===5)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:PALETA_BI.primary}};});row.height=t.nome==='Dicionário e Critérios'?52:28;});
    for(const i of t.percentual??[])ws.getColumn(i+1).numFmt='0.0%;(0.0%);"-"';
    for(const i of t.datas??[])ws.getColumn(i+1).numFmt='dd/mm/yyyy';
    for(const i of t.horas??[])ws.getColumn(i+1).numFmt='hh:mm';
    if(ti===0){for(const col of [2,3,4])ws.getColumn(col).numFmt='#,##0;(#,##0);"-"';for(const col of [2,3,4])ws.getCell(10,col).numFmt='0.0';ws.getColumn(5).numFmt='0.0%;(0.0%);"-"';for(const row of [21,22])for(const col of [2,3,4,5])ws.getCell(row,col).numFmt='0.0%;(0.0%);"-"';ws.getRow(16).font={name:'Arial',size:10,bold:true,color:{argb:PALETA_BI.danger}};}
    if(t.nome==='Análise de Horários')ws.addConditionalFormatting({ref:`D6:J${t.linhas.length+5}`,rules:[{type:'colorScale',priority:1,cfvo:[{type:'min'},{type:'max'}],color:[{argb:PALETA_BI.wash},{argb:PALETA_BI.primary}]}]});
    ws.autoFilter={from:{row:5,column:1},to:{row:Math.max(5,t.linhas.length+5),column:t.colunas.length}};
  });
  const dashboard=wb.getWorksheet('Dashboard Executivo');
  if(dashboard){const start=doc.tabelas[0].linhas.length+8;doc.tabelas.slice(1).forEach((t,i)=>{dashboard.getCell(start+i,1).value={text:t.titulo,hyperlink:`#'${t.nome}'!A1`};dashboard.getCell(start+i,1).font={name:'Arial',size:11,color:{argb:PALETA_BI.primary},underline:true};});}
  const raw=await wb.xlsx.writeBuffer();const zip=await JSZip.loadAsync(raw);
  const graphs:GraficoBI[]=[
    {sheet:'Análise Diária',titulo:'Atendimentos por dia e canal',cat:0,series:[{col:3,nome:'Presencial'},{col:4,nome:'WhatsApp'}],stacked:true},
    {sheet:'Análise de Tipos',titulo:'Distribuição por tipo',cat:0,series:[{col:1,nome:'Atendimentos'}]},
    {sheet:'Análise de Assuntos',titulo:'Top 10 assuntos',cat:0,series:[{col:1,nome:'Atendimentos'}],horizontal:true,max:10},
    {sheet:'Análise de Canais',titulo:'Utilização dos canais',cat:0,series:[{col:1,nome:'Atendimentos'}]},
    {sheet:'Análise de Horários',titulo:'Volume por horário',cat:0,series:[{col:1,nome:'Atendimentos'}],max:24},
    {sheet:doc.versao==='completo'?'Recorrência':'Recorrência Agregada',titulo:'Recorrência por cliente',cat:0,series:[{col:1,nome:'Clientes'}]},
  ];
  const available=graphs.map(g=>({g,t:doc.tabelas.find(t=>t.nome===g.sheet)})).filter((v):v is {g:GraficoBI;t:TabelaBI}=>Boolean(v.t?.linhas.length));
  const anchors:string[]=[];let types=await zip.file('[Content_Types].xml')?.async('string')??'';
  const drawingRels:string[]=[];
  available.forEach(({g,t},i)=>{const id=i+1;zip.file(`xl/charts/chart${id}.xml`,chartXml(t,g,id));types=types.replace('</Types>',`<Override PartName="/xl/charts/chart${id}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/></Types>`);
    const col=6+(i%2)*9,row=4+Math.floor(i/2)*19;
    anchors.push(`<xdr:twoCellAnchor><xdr:from><xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${col+9}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row+18}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${id}" name="${xml(g.titulo)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${chartNS}"><c:chart xmlns:c="${chartNS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId${id}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`);
    drawingRels.push(`<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${id}.xml"/>`);
  });
  if(anchors.length){zip.file('xl/drawings/drawing1.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="${drawNS}" xmlns:a="${mainNS}">${anchors.join('')}</xdr:wsDr>`);zip.file('xl/drawings/_rels/drawing1.xml.rels',`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${relNS}">${drawingRels.join('')}</Relationships>`);
    types=types.replace('</Types>','<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>');
    const sheet=await zip.file('xl/worksheets/sheet1.xml')?.async('string');
    // SpreadsheetML requires drawing before tableParts. Excel repairs/rejects the
    // reverse order even when more tolerant readers display the workbook.
    if(sheet){const drawing='<drawing r:id="rIdBIDrawing"/>';zip.file('xl/worksheets/sheet1.xml',sheet.includes('<tableParts')?sheet.replace('<tableParts',`${drawing}<tableParts`):sheet.replace('</worksheet>',`${drawing}</worksheet>`));}
    const path='xl/worksheets/_rels/sheet1.xml.rels';const rels=await zip.file(path)?.async('string')??`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${relNS}"></Relationships>`;
    zip.file(path,rels.replace('</Relationships>','<Relationship Id="rIdBIDrawing" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>'));
  }
  zip.file('[Content_Types].xml',types);return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}
