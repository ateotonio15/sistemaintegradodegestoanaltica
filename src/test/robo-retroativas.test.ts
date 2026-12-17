// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), auth: vi.fn(), resolver: vi.fn(), db: vi.fn() }));
vi.mock('../../supabase/functions/_shared/robo-faturamento.ts', () => {
  class ApiError extends Error { constructor(public status: number, public code: string, public title: string, detail: string, public extra?: Record<string, unknown>) { super(detail); } }
  return { ApiError, bad: (s: string) => new ApiError(400,'PARAMETRO_INVALIDO','Inválido',s),
    autenticar: mocks.auth, db: mocks.db, resolverUsuarioFaturamento: mocks.resolver,
    json: (data: unknown) => new Response(JSON.stringify(data)),
    problem: (e: any) => new Response(JSON.stringify({code:e.code,...e.extra}),{status:e.status}),
    localizarEmpresa: vi.fn(), registrarLog: vi.fn(), sha256hex: vi.fn(), RE_COMPETENCIA: /^\d{4}-(0[1-9]|1[0-2])$/ };
});
import { apresentar, corpo, criarHandler, filtros } from '../../supabase/functions/_shared/robo-retroativas';
const ID = '22f60047-2cd8-4e93-bb16-e9b3b86f2e7c';
const charge = { id: ID, competencia:'2026-11',valor_centavos:443327,descricao:'linha 1\nlinha 2',confirmado:false,conferencia_status:'divergente',financeiro_movimentacoes:{mes_referencia:'2026-11',periodo:'25-30'} };
const company = {codigo_contrato:'2529',cnpj:'05.290.642/0001-96',nome:'GERBERA COSMETICOS LTDA'};
const present = (c = charge) => apresentar(c,company,[],[]);
beforeEach(() => { vi.clearAllMocks(); mocks.auth.mockResolvedValue(new URL('https://example.test')); mocks.resolver.mockResolvedValue({user_id:'configured-user'}); mocks.db.mockReturnValue({rpc:mocks.rpc, from: () => {
  const q: any = { maybeSingle: async () => ({ data: null, error: null }) };
  for (const method of ['select','eq','neq']) q[method] = () => q;
  return q;
}}); });
describe('Retroativas HMAC', () => {
  it('status padrão não cobrado, competência opcional', () => expect(filtros(new URL('https://example.test?codigo_contrato=2529'))).toEqual({codigo:'2529',competencia:null,status:'nao_cobrado'}));
  it('aceita os três filtros', () => { for (const status of ['nao_cobrado','cobrado','todos']) expect(filtros(new URL(`https://example.test?codigo_contrato=2529&status=${status}`)).status).toBe(status); });
  it('rejeita competência inválida', () => expect(() => filtros(new URL('https://example.test?codigo_contrato=2529&competencia_cobranca=2026-13'))).toThrow());
  it('rejeita contrato ausente', () => expect(() => filtros(new URL('https://example.test'))).toThrow());
  it('preserva competência cadastrada sem deslocar para dezembro', () => expect(present().competencia_cobranca).toBe('2026-11'));
  it('mantém descrição completa com quebras de linha', () => expect(present().descricao).toBe('linha 1\nlinha 2'));
  it('CNPJ só dígitos e período da movimentação', () => { expect(present().cnpj).toBe('05290642000196'); expect(present().periodo).toBe('25-30'); });
  it('divergência não implica cobrança nem conferência aprovada', () => { expect(present().divergente).toBe(true); expect(present().conferida).toBe(false); expect(present().status_cobranca).toBe('nao_cobrado'); });
  it('confirmação remove badge divergente como a tela', () => expect(present({...charge,confirmado:true}).divergente).toBe(false));
  it('não inventa parcelas nem beneficiários', () => { expect(present().parcela_atual).toBeNull(); expect(present().parcelas_total).toBeNull(); expect(present()).not.toHaveProperty('beneficiarios'); });
  it('só lista anexos vinculados à própria cobrança', () => { const data = apresentar(charge,company,[{id:'pdf',cobranca_retroativa_id:ID,nome_arquivo:'GERBERA.pdf'},{id:'other',cobranca_retroativa_id:'other'}],[]); expect(data.anexos.map(a => a.id)).toEqual(['pdf']); });
  it('inclui valores por beneficiário sem inventar CPF', () => expect(apresentar(charge,company,[],[{codigo_beneficiario:'123',beneficiario_nome:'Beneficiário',valor_final_centavos:23333}]).beneficiarios).toEqual([{carteirinha:'123',cpf:null,nome:'Beneficiário',valor_centavos:23333}]));
  it('centavos precisam ser inteiros', () => expect(() => corpo({retroativa_id:ID,lote:'23791',seq_mensalidade:'789350',valor_centavos:12.34})).toThrow());
  it('não exige valores positivos: devoluções preservadas', () => expect(corpo({retroativa_id:ID,lote:'23791',seq_mensalidade:'789350',valor_centavos:-100}).valor).toBe(-100));
  it('409 divergente com ambos os valores', async () => { mocks.rpc.mockResolvedValue({data:{code:'VALOR_DIVERGENTE',valor_retroativa_centavos:443327,valor_informado_centavos:123456},error:null}); const r = await send(123456); expect(r.status).toBe(409); expect(await r.json()).toEqual({code:'VALOR_DIVERGENTE',valor_retroativa_centavos:443327,valor_informado_centavos:123456}); });
  it('confirmar usa usuário configurado e guarda lote/sequência', async () => { mocks.rpc.mockResolvedValue({data:{retroativa_id:ID,ja_cobrada:false},error:null}); expect((await send(443327)).status).toBe(200); expect(mocks.rpc).toHaveBeenCalledWith('confirmar_retroativa_com_usuario',{p_id:ID,p_usuario:'configured-user',p_lote:'23791',p_seq_mensalidade:'789350',p_valor_centavos:443327}); });
  it('já cobrada retorna 200 idempotente', async () => { mocks.rpc.mockResolvedValue({data:{retroativa_id:ID,ja_cobrada:true},error:null}); const r = await send(443327); expect(r.status).toBe(200); expect((await r.json()).ja_cobrada).toBe(true); });
  it('não chama gravação se HMAC falhar', async () => { mocks.auth.mockRejectedValue(new Error('rejected')); await send(443327); expect(mocks.rpc).not.toHaveBeenCalled(); });
});
function send(valor_centavos: number) { return criarHandler('robo-marcar-retroativa-cobrada','POST')(new Request('https://example.test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({retroativa_id:ID,lote:'23791',seq_mensalidade:'789350',valor_centavos})})); }
