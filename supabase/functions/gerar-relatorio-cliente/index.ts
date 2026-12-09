import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { gerarEAnexarRelatorio } from '../_shared/gerar-relatorio-cliente.ts';
const bodySchema = z.object({anexo_id:z.string().uuid()}).strict();
const json = (data: unknown,status=200) => new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
export async function handler(req: Request) {
  if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  if(req.method!=='POST') return json({error:'Somente POST.'},405);
  const url=Deno.env.get('SUPABASE_URL'),anon=Deno.env.get('SUPABASE_ANON_KEY'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url || !anon || !key) return json({error:'Serviço não configurado.'},500);
  const auth=req.headers.get('Authorization');
  if(!auth?.startsWith('Bearer ')) return json({error:'Não autorizado.'},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
  const {data:{user},error:eu}=await userClient.auth.getUser(auth.slice(7));
  if(eu || !user) return json({error:'Não autorizado.'},401);
  const admin=createClient(url,key,{auth:{persistSession:false}});
  const {data:roles,error:er}=await admin.from('user_roles').select('role').eq('user_id',user.id).in('role',['admin','financeiro']);
  if(er || !roles?.length) return json({error:'Sem permissão para gerar relatório.'},403);
  let parsed; try { parsed=bodySchema.safeParse(await req.json()); } catch {return json({error:'Corpo inválido.'},400);}
  if(!parsed.success) return json({error:'Informe um anexo válido.'},400);
  const {data:source,error:es}=await userClient.from('anexos_financeiro').select('id').eq('id',parsed.data.anexo_id).single();
  if(es || !source) return json({error:'Anexo não encontrado ou sem acesso.'},404);
  try { return json(await gerarEAnexarRelatorio(admin,source.id,user.id)); }
  catch(e) { return json({error:e instanceof Error ? e.message : 'Falha ao gerar relatório.'},422); }
}
if(import.meta.main) Deno.serve(handler);
