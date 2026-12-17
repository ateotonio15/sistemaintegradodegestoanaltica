// @vitest-environment node
import { it,expect,vi,beforeEach } from 'vitest';
import { File as NodeFile } from 'node:buffer';
const mocks=vi.hoisted(()=>({gerar:vi.fn(),upload:vi.fn(),insert:vi.fn(),log:vi.fn()}));
vi.mock('../../supabase/functions/_shared/gerar-relatorio-cliente.ts',()=>({gerarEAnexarRelatorio:mocks.gerar,RelatorioErro:class extends Error{constructor(public code:string,m:string){super(m);}}}));
vi.mock('../../supabase/functions/_shared/robo-faturamento.ts',()=>{
 class ApiError extends Error {constructor(public status:number,public code:string,public title:string,detail:string,public extra?:Record<string,unknown>){super(detail);}}
 const table=(name:string)=>({
  select:()=>({eq:()=>name==='grupos_financeiros_contratos'?{eq:()=>({maybeSingle:async()=>({data:null})})}:Promise.resolve({data:[],error:null})}),
  insert:(data:unknown)=>{mocks.insert(data);return {select:()=>({single:async()=>({data:{id:'source-id'},error:null})})};},
 });
 return {ApiError,autenticar:vi.fn(),bad:(s:string)=>new ApiError(400,'INVALIDO','Inválido',s),db:()=>({from:table,storage:{from:()=>({upload:mocks.upload,remove:vi.fn()})},rpc:async()=>({data:'Faturado'})}),json:(data:unknown,_c:string,status:number)=>new Response(JSON.stringify(data),{status}),localizarEmpresa:async()=>({id:'company-id'}),localizarMovimentacoes:async()=>[{id:'movement-id',empresa_id:'company-id',periodo:'25-30'}],problem:(e:any)=>new Response(JSON.stringify({code:e.code,detail:e.message,...(e.extra??{})}),{status:e.status,headers:{'Content-Type':'application/problem+json'}}),registrarLog:mocks.log,RE_COMPETENCIA:/^\d{4}-\d{2}$/,RE_PERIODO:/^\d{2}-\d{2}$/,resolverUsuarioFaturamento:async()=>({user_id:'9b131010-d0f1-491b-83c7-0cd640aaae0d',username:'j.victor',display_name:'joao victor'}),sha256hex:async()=> 'a'.repeat(64)};
});
const functionPath = '../../supabase/functions/robo-anexar-faturamento/index.ts';
const { handler } = await import(/* @vite-ignore */ functionPath);
beforeEach(()=>{vi.clearAllMocks();vi.stubGlobal('File',NodeFile);mocks.upload.mockResolvedValue({error:null});});
async function request(){const f=new FormData();for(const [k,v] of Object.entries({codigo_contrato:'2473',cnpj:'12345678901234',competencia_movimentacao:'2026-11',periodo:'25-30',competencia_cobranca:'2026-12',lote:'test'}))f.set(k,v);f.set('arquivo',new NodeFile([new Uint8Array([0x50,0x4b,1,2])],'original.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}) as unknown as Blob);return new Request('https://example.test/robo-anexar-faturamento',{method:'POST',body:f});}
it('anexar não gera relatório sozinho e grava como upload manual do usuário fixo',async()=>{const res=await handler(await request());const body=await res.json();expect(res.status).toBe(201);expect(body.anexo_id).toBe('source-id');expect(body.status_faturamento).toBe('Faturado');expect(mocks.gerar).not.toHaveBeenCalled();expect(body).not.toHaveProperty('relatorio_id');expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({uploaded_by:'9b131010-d0f1-491b-83c7-0cd640aaae0d',origem:'normal',lote:'test',competencia_cobranca:'2026-12'}));});
const gerarPath='../../supabase/functions/robo-gerar-relatorio-cliente/index.ts';const sharedPath='../../supabase/functions/_shared/gerar-relatorio-cliente.ts';
const { handler: gerar } = await import(/* @vite-ignore */ gerarPath);
const ID='11111111-2222-4333-8444-555555555555';
const req=(b:unknown)=>new Request('https://example.test/robo-gerar-relatorio-cliente',{method:'POST',body:JSON.stringify(b)});
const { RelatorioErro } = await import(/* @vite-ignore */ sharedPath);
it('gera e devolve 201 com os totais',async()=>{mocks.gerar.mockResolvedValue({relatorio_id:'rel',nome_arquivo:'FATURAMENTO X - DEZEMBRO2026.xlsx',total_original:10,total_relatorio:10,substituiu_anterior:true});const res=await gerar(req({anexo_id:ID}));const b=await res.json();expect(res.status).toBe(201);expect(b).toMatchObject({relatorio_anexo_id:'rel',total_original:10,total_relatorio:10,substituiu_anterior:true});expect(mocks.gerar).toHaveBeenCalledWith(expect.anything(),ID,'9b131010-d0f1-491b-83c7-0cd640aaae0d');});
it.each([['ANEXO_NAO_ENCONTRADO',404],['NAO_XLSX',415],['CONTRATO_NAO_SUPORTADO',422]])('%s vira %i',async(code,st)=>{mocks.gerar.mockRejectedValue(new (RelatorioErro as any)(code,'x'));const res=await gerar(req({anexo_id:ID}));expect(res.status).toBe(st);expect((await res.json()).code).toBe(code);});
it('totais divergentes trazem a diferença',async()=>{mocks.gerar.mockRejectedValue(new (RelatorioErro as any)('TOTAIS_DIVERGENTES','Inclusão, abatimento ou exclusão não se anulam: diferença de R$ 20,00'));const res=await gerar(req({anexo_id:ID}));const b=await res.json();expect(res.status).toBe(422);expect(b.code).toBe('TOTAIS_DIVERGENTES');expect(b.detail).toContain('R$ 20,00');expect(b.diferenca).toBe('20,00');});
it('anexo_id inválido é 400',async()=>{expect((await gerar(req({anexo_id:'x'}))).status).toBe(400);});
