import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { md5 } from 'npm:@noble/hashes@1.8.0/legacy';
import { prepararBaseBI, montarDocumentoBI, classificarBI, periodoAnterior, podeExportarCompletoBI, diasPeriodoBI } from '../_shared/plantao-bi.generated.js';
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
  if(req.method!=='POST')return json({error:'Método não permitido'},405);
  try{
    const auth=req.headers.get('Authorization');const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY');
    if(!auth?.startsWith('Bearer ')||!url||!key)return json({error:'Não autorizado'},401);
    const client=createClient(url,key,{global:{headers:{Authorization:auth}}});
    const {data:userData,error:authError}=await client.auth.getUser();
    if(authError||!userData.user)return json({error:'Sessão inválida'},401);
    const body=await req.json();
    if(!/^[0-9a-f-]{36}$/i.test(body.empresaId??'')||!['completo','gerencial'].includes(body.versao))return json({error:'Selecione uma empresa e uma versão válida.'},400);
    diasPeriodoBI(body.de,body.ate);
    const {data:roles,error:roleError}=await client.from('user_roles').select('role').eq('user_id',userData.user.id);
    if(roleError)throw roleError;
    if(body.versao==='completo'&&!podeExportarCompletoBI((roles??[]).map(r=>r.role)))return json({error:'BI Completo disponível somente para Admin e Executivo.'},403);
    const {data:empresa,error:empError}=await client.from('plantoes_empresas').select('id,nome').eq('id',body.empresaId).single();
    if(empError||!empresa)return json({error:'Empresa não disponível para esta conta.'},403);
    const escopo={empresaId:empresa.id,empresa:empresa.nome,de:body.de,ate:body.ate};
    const anterior=periodoAnterior(body.de,body.ate);
    const buscar=async(de:string,ate:string)=>{
      const rows=[];
      for(let i=0;;i+=1000){
        const {data,error}=await client.from('plantoes_atendimentos').select('id,hora,nome_cliente,cpf,assunto,resolvido,observacao,motivo,especialidade,classificacao_origem,created_at,plantao:plantoes!inner(data,empresa_id,empresa:plantoes_empresas(nome))').eq('plantao.empresa_id',empresa.id).gte('plantao.data',de).lte('plantao.data',ate).order('id').range(i,i+999);
        if(error)throw error;rows.push(...(data??[]));if(!data||data.length<1000)break;
      }
      return rows;
    };
    const [raw,rawAnt]=await Promise.all([buscar(body.de,body.ate),buscar(anterior.de,anterior.ate)]);
    // Dictionary lookup only for texts already read through the caller's RLS.
    // Approved labels are presentation-only: no attendance row is updated here.
    const chave=(r: {assunto:string|null;observacao:string|null})=>Array.from(md5(new TextEncoder().encode(`${r.assunto??''}\u001f${r.observacao??''}`))).map(x=>x.toString(16).padStart(2,'0')).join('');
    const keys=[...new Set([...raw,...rawAnt].filter(r=>r.classificacao_origem!=='manual').map(chave))];
    const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if(keys.length&&serviceKey){
      const dictionary=createClient(url,serviceKey);
      const labels=new Map();
      for(let i=0;i<keys.length;i+=200){const {data,error}=await dictionary.from('plantao_bi_dicionario').select('chave,motivo,especialidade').in('chave',keys.slice(i,i+200));if(error)throw error;for(const row of data??[])labels.set(row.chave,row);}
      for(const row of [...raw,...rawAnt]){if(row.classificacao_origem==='manual')continue;const approved=labels.get(chave(row));if(approved){row.motivo=approved.motivo;row.especialidade=approved.especialidade;row.classificacao_origem='manual';}}
    }
    const atual=prepararBaseBI(raw,escopo,classificarBI),ant=prepararBaseBI(rawAnt,{...escopo,de:anterior.de,ate:anterior.ate},classificarBI);
    const doc=montarDocumentoBI(atual.rows,ant.rows,escopo,body.versao,{analisados:atual.rows.length,duplicados:atual.duplicados,foraEscopo:atual.foraEscopo,revisao:atual.revisao},anterior);
    return json(doc);
  }catch(error){console.error('Falha BI Plantões:',error instanceof Error?error.name:'erro');return json({error:'Não foi possível preparar o BI. Verifique as datas e tente novamente.'},400);}
});
