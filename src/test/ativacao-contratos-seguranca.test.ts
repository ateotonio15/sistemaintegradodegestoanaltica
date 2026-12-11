// @vitest-environment node
import { afterAll,beforeAll,expect,it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite();
beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated; CREATE SCHEMA auth; CREATE SCHEMA cron;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULLIF(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION public.has_any_role(u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
    CREATE FUNCTION public.has_role(u uuid,r text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.role',true)=r $$;
    CREATE TABLE public.activation_events(id int);
    CREATE FUNCTION public.ativar_contratos_pendentes() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
    BEGIN
      IF auth.uid() IS NOT NULL AND NOT (public.has_any_role(auth.uid())) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
      INSERT INTO public.activation_events VALUES(1); RETURN 1;
    END; $$;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    GRANT SELECT ON public.activation_events TO authenticated;
    CREATE TABLE cron.job(jobname text,schedule text,command text);
    CREATE FUNCTION cron.schedule(n text,s text,c text) RETURNS integer LANGUAGE plpgsql AS $$ BEGIN INSERT INTO cron.job VALUES(n,s,c); RETURN 1; END; $$;
  `);
  await db.exec(readFileSync("drizzle/migrations/0151_ativacao_contratos_financeiro_diaria.sql","utf8"));
}, 30_000);
afterAll(async () => { await db.close(); });
it("somente Admin e Financeiro conseguem ativar com usuário", async () => {
  await db.query("SELECT set_config('test.uid','00000000-0000-4000-8000-000000000001',false)");
  await db.exec("SET ROLE authenticated");
  for (const role of ["comum","administradoras","executivo","visualizacao","enfermeira"]) {
    await db.query("SELECT set_config('test.role',$1,false)",[role]);
    await expect(db.query("SELECT public.ativar_contratos_pendentes()")).rejects.toThrow("Sem permissão");
  }
  expect((await db.query("SELECT * FROM public.activation_events")).rows).toEqual([]);
  for (const role of ["admin","financeiro"]) {
    await db.query("SELECT set_config('test.role',$1,false)",[role]);
    expect((await db.query("SELECT public.ativar_contratos_pendentes() AS total")).rows).toEqual([{total:1}]);
  }
});
it("rotina sem usuário continua ativando e existe agendamento diário", async () => {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('test.uid','',false),set_config('test.role','',false)");
  expect((await db.query("SELECT public.ativar_contratos_pendentes() AS total")).rows).toEqual([{total:1}]);
  expect((await db.query("SELECT * FROM cron.job")).rows).toEqual([{jobname:"ativar-contratos-pendentes-diario",schedule:"0 8 * * *",command:"SELECT public.ativar_contratos_pendentes();"}]);
});