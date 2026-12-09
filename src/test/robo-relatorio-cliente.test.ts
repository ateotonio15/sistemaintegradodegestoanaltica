// @vitest-environment node
import { it,expect,vi,beforeEach } from 'vitest';
import { File as NodeFile } from 'node:buffer';
const mocks=vi.hoisted(()=>({gerar:vi.fn(),upload:vi.fn(),insert:vi.fn(),log:vi.fn()}));
vi.mock('../../supabase/functions/_shared/gerar-relatorio-cliente.ts',()=>({gerarEAnexarRelatorio:mocks.gerar}));
vi.mock('../../supabase/functions/_shared/robo-faturamento.ts',()=>{
 class ApiError extends Error {constructor(public status:number,public code:string,public title:string,detail:string){super(detail);}}
 const table=(name:string)=>({
  select:()=>({eq:()=>name==='grupos_financeiros_contratos'?{eq:()=>({maybeSingle:async()=>({data:null})})}:Promise.resolve({data:[],error:null})}),
  insert:(data:unknown)=>{mocks.insert(data);return {select:()=>({single:async()=>({data:{id:'source-id'},error:null})})};},
 });
 return {ApiError,autenticar:vi.fn(),bad:(s:string)=>new ApiError(400,'INVALIDO','Inválido',s),db:()=>({from:table,storage:{from:()=>({upload:mocks.upload,remove:vi.fn()})},rpc:async()=>({data:'Faturado'})}),json:(data:unknown,_c:string,status:number)=>new Response(JSON.stringify(data),{status}),localizarEmpresa:async()=>({id:'company-id'}),localizarMovimentacoes:async()=>[{id:'movement-id',empresa_id:'company-id',periodo:'25-30'}],problem:(e:Error)=>new Response(JSON.stringify({error:e.message}),{status:400}),registrarLog:mocks.log,RE_COMPETENCIA:/^\d{4}-\d{2}$/,RE_PERIODO:/^\d{2}-\d{2}$/,sha256hex:async()=> 'a'.repeat(64)};
});
const functionPath = '../../supabase/functions/robo-anexar-faturamento/index.ts';
const { handler } = await import(/* @vite-ignore */ functionPath);
beforeEach(()=>{vi.clearAllMocks();vi.stubGlobal('File',NodeFile);mocks.upload.mockResolvedValue({error:null});});
async function request(){const f=new FormData();for(const [k,v] of Object.entries({codigo_contrato:'2473',cnpj:'12345678901234',competencia_movimentacao:'2026-11',periodo:'25-30',competencia_cobranca:'2026-12',lote:'test'}))f.set(k,v);f.set('arquivo',new NodeFile([new Uint8Array([0x50,0x4b,1,2])],'original.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}) as unknown as Blob);return new Request('https://example.test/robo-anexar-faturamento',{method:'POST',body:f});}
it('robô gera depois de gravar o original e devolve id sem alterar status',async()=>{mocks.gerar.mockResolvedValue({relatorio_id:'report-id'});const res=await handler(await request());const body=await res.json();expect(res.status).toBe(201);expect(body.relatorio_id).toBe('report-id');expect(body.status_faturamento).toBe('Faturado');expect(mocks.insert.mock.invocationCallOrder[0]).toBeLessThan(mocks.gerar.mock.invocationCallOrder[0]);expect(mocks.gerar).toHaveBeenCalledWith(expect.anything(),'source-id',null);});
it('diferença não apaga original nem altera status e devolve motivo',async()=>{mocks.gerar.mockRejectedValue(new Error('Inclusão, abatimento ou exclusão não se anulam: diferença de R$ 20,00'));const res=await handler(await request());const body=await res.json();expect(res.status).toBe(201);expect(body.relatorio_id).toBeNull();expect(body.motivo_nao_gerado).toContain('diferença de R$ 20,00');expect(body.anexo_id).toBe('source-id');expect(body.status_faturamento).toBe('Faturado');expect(mocks.insert).toHaveBeenCalledTimes(1);});
it('contrato pró-rata retorna motivo com original preservado',async()=>{mocks.gerar.mockRejectedValue(new Error('Geração disponível somente para contratos NÃO-PRORATA.'));const body=await (await handler(await request())).json();expect(body.relatorio_id).toBeNull();expect(body.motivo_nao_gerado).toContain('NÃO-PRORATA');expect(body.anexo_id).toBe('source-id');});
