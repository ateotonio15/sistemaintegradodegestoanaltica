// @vitest-environment node
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const uid = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
const company = "00000000-0000-4000-8000-000000000010";
const db = new PGlite();
beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated;
    CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION public.has_role(u uuid,r text) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT current_setting('test.role',true)=r $$;
    CREATE TABLE public.empresas(id uuid PRIMARY KEY, responsavel_user_id uuid, responsavel_contrato text, nome text);
    CREATE TABLE public.empresa_usuarios(empresa_id uuid,user_id uuid);
    CREATE TABLE public.lock_desbloqueios(user_id uuid,lock_key text,expira_em timestamptz);
    CREATE FUNCTION public._lock_liberado(k text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
      SELECT EXISTS(SELECT 1 FROM public.lock_desbloqueios WHERE user_id=auth.uid() AND lock_key=k AND expira_em>now()) $$;
    CREATE TABLE public.reajustes_anuais(id int PRIMARY KEY,empresa_id uuid,valor int);
    CREATE TABLE public.movimentacoes(id int PRIMARY KEY,empresa_id uuid,valor int);
    CREATE TABLE public.reajustes_historico(id int PRIMARY KEY,empresa_id uuid);
    CREATE TABLE public.email_rastreamentos(id uuid);
    INSERT INTO public.empresas VALUES('${company}','${uid}','Responsável original','Empresa');
    INSERT INTO public.empresa_usuarios VALUES('${company}','${uid}');
    INSERT INTO public.reajustes_anuais VALUES(1,'${company}',10);
    INSERT INTO public.movimentacoes VALUES(1,'${company}',10);
    INSERT INTO public.reajustes_historico VALUES(1,'${company}');
    GRANT USAGE ON SCHEMA auth TO authenticated,service_role;
    GRANT SELECT,UPDATE ON public.empresas TO authenticated;
    GRANT SELECT ON public.empresa_usuarios TO authenticated;
    GRANT ALL ON public.reajustes_anuais,public.movimentacoes,public.reajustes_historico TO authenticated,service_role;
    ALTER TABLE public.empresa_usuarios ENABLE ROW LEVEL SECURITY;
    CREATE POLICY own_link ON public.empresa_usuarios FOR SELECT TO authenticated USING(user_id=auth.uid());
    ALTER TABLE public.reajustes_anuais ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.movimentacoes ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.reajustes_historico ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Administradoras manage reajustes_anuais" ON public.reajustes_anuais FOR ALL TO authenticated USING(false) WITH CHECK(false);
    CREATE POLICY "Comum responsavel manage reajustes_anuais" ON public.reajustes_anuais FOR ALL TO authenticated USING(false) WITH CHECK(false);
    CREATE POLICY "User view linked movimentacoes" ON public.movimentacoes FOR SELECT TO authenticated USING(false);
    CREATE POLICY "User update linked movimentacoes" ON public.movimentacoes FOR UPDATE TO authenticated USING(false);
    CREATE POLICY "Hist reajuste leitura" ON public.reajustes_historico FOR SELECT TO authenticated USING(false);
    CREATE POLICY internal_read ON public.reajustes_anuais FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'comum') OR public.has_role(auth.uid(),'administradoras') OR public.has_role(auth.uid(),'financeiro'));
    CREATE POLICY admin_all ON public.reajustes_anuais FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
    CREATE POLICY finance_read ON public.movimentacoes FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'financeiro'));
  `);
  await db.exec(readFileSync("drizzle/migrations/0150_seguranca_responsavel_vinculo_portal.sql", "utf8"));
  await db.exec(readFileSync("drizzle/migrations/0152_preservar_remocao_vinculo_responsavel.sql", "utf8"));
  await db.exec(`CREATE TRIGGER guard_responsavel BEFORE UPDATE ON public.empresas FOR EACH ROW EXECUTE FUNCTION public.guard_empresa_responsavel_lock();`);
  await db.exec(`CREATE TRIGGER sync_responsavel AFTER INSERT OR UPDATE ON public.empresas FOR EACH ROW EXECUTE FUNCTION public.sync_empresa_responsavel();`);
}, 30_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec("RESET ROLE; DELETE FROM public.lock_desbloqueios; DELETE FROM public.empresa_usuarios;");
  await db.query("INSERT INTO public.empresa_usuarios VALUES($1,$2)", [company,uid]);
  await db.query("SELECT set_config('test.uid',$1,false),set_config('test.role','comum',false)", [uid]);
  await db.exec("SET ROLE authenticated;");
});
const removeLink = async () => { await db.exec("RESET ROLE; DELETE FROM public.empresa_usuarios; SET ROLE authenticated;"); };
it("nome do responsável não muda sem PIN mesmo mantendo o usuário", async () => {
  await expect(db.query("UPDATE public.empresas SET responsavel_contrato='Outra pessoa'")).rejects.toThrow("Libere o cadeado");
});
it("usuário responsável também não muda sem PIN", async () => {
  await expect(db.query("UPDATE public.empresas SET responsavel_user_id=$1",[other])).rejects.toThrow("Libere o cadeado");
});
it("não bloqueia alterações de outros campos", async () => {
  expect((await db.query("UPDATE public.empresas SET nome='Empresa atualizada' RETURNING id")).rows).toHaveLength(1);
});
it("desbloqueio atual do próprio usuário permite a alteração", async () => {
  await db.exec(`RESET ROLE; INSERT INTO public.lock_desbloqueios VALUES('${uid}','responsavel_contrato',now()+interval '30 minutes'); SET ROLE authenticated;`);
  expect((await db.query("UPDATE public.empresas SET responsavel_contrato=responsavel_contrato RETURNING id")).rows).toHaveLength(1);
  await db.exec("BEGIN");
  expect((await db.query("UPDATE public.empresas SET responsavel_contrato='Alterado com PIN' RETURNING id")).rows).toHaveLength(1);
  await db.exec("ROLLBACK");
});
it("desbloqueio expirado ou de outra pessoa não libera o campo", async () => {
  await db.exec(`RESET ROLE; INSERT INTO public.lock_desbloqueios VALUES('${uid}','responsavel_contrato',now()-interval '1 minute'),('${other}','responsavel_contrato',now()+interval '30 minutes'); SET ROLE authenticated;`);
  await expect(db.query("UPDATE public.empresas SET responsavel_contrato='Bloqueado'")).rejects.toThrow("Libere o cadeado");
});
for (const role of ["comum","administradoras"]) {
  it(`${role} pode alterar reajuste vinculado e perde escrita sem vínculo, sem apagar responsável`, async () => {
    await db.query("SELECT set_config('test.role',$1,false)",[role]);
    expect((await db.query("UPDATE public.reajustes_anuais SET valor=11 WHERE id=1 RETURNING id")).rows).toHaveLength(1);
    await removeLink();
    expect((await db.query("UPDATE public.reajustes_anuais SET valor=12 WHERE id=1 RETURNING id")).rows).toEqual([]);
    await expect(db.query(`INSERT INTO public.reajustes_anuais VALUES(2,'${company}',12)`)).rejects.toThrow("row-level security");
    expect((await db.query("SELECT responsavel_user_id,responsavel_contrato FROM public.empresas")).rows[0]).toEqual({responsavel_user_id:uid,responsavel_contrato:"Responsável original"});
    // The existing profile-wide read rule is intentionally preserved.
    expect((await db.query("SELECT id FROM public.reajustes_anuais")).rows).toHaveLength(1);
  });
}
it("responsável sem vínculo não lê movimentações nem histórico; vínculo restaurado recupera acesso", async () => {
  for (const table of ["movimentacoes","reajustes_historico"]) expect((await db.query(`SELECT id FROM public.${table}`)).rows).toHaveLength(1);
  await removeLink();
  for (const table of ["movimentacoes","reajustes_historico"]) expect((await db.query(`SELECT id FROM public.${table}`)).rows).toEqual([]);
  await db.exec(`RESET ROLE; INSERT INTO public.empresa_usuarios VALUES('${company}','${uid}'); SET ROLE authenticated;`);
  expect((await db.query("SELECT id FROM public.movimentacoes")).rows).toHaveLength(1);
});
it("outro usuário não aproveita o vínculo do responsável", async () => {
  await db.query("SELECT set_config('test.uid',$1,false)",[other]);
  expect((await db.query("SELECT id FROM public.movimentacoes")).rows).toEqual([]);
});
it("editar outro campo não recria o vínculo removido nem muda o responsável", async () => {
  await removeLink();
  await db.query("UPDATE public.empresas SET nome='Empresa sem novo vínculo'");
  expect((await db.query("SELECT * FROM public.empresa_usuarios")).rows).toEqual([]);
  expect((await db.query("SELECT id FROM public.movimentacoes")).rows).toEqual([]);
  expect((await db.query("SELECT responsavel_user_id FROM public.empresas")).rows).toEqual([{responsavel_user_id:uid}]);
});
it("trocar o responsável com desbloqueio mantém a sincronização do novo vínculo", async () => {
  await db.exec(`RESET ROLE; INSERT INTO public.lock_desbloqueios VALUES('${uid}','responsavel_contrato',now()+interval '30 minutes'); SET ROLE authenticated; BEGIN;`);
  await db.query("UPDATE public.empresas SET responsavel_user_id=$1",[other]);
  await db.exec("RESET ROLE");
  expect((await db.query("SELECT user_id FROM public.empresa_usuarios")).rows).toEqual([{user_id:other}]);
  await db.exec("ROLLBACK");
});
it("Admin e Financeiro mantêm acessos gerais, e service_role não depende do vínculo", async () => {
  await removeLink();
  await db.query("SELECT set_config('test.role','admin',false)");
  expect((await db.query("UPDATE public.reajustes_anuais SET valor=20 RETURNING id")).rows).toHaveLength(1);
  expect((await db.query("SELECT id FROM public.reajustes_historico")).rows).toHaveLength(1);
  await db.query("SELECT set_config('test.role','financeiro',false)");
  expect((await db.query("SELECT id FROM public.movimentacoes")).rows).toHaveLength(1);
  expect((await db.query("SELECT id FROM public.reajustes_historico")).rows).toHaveLength(1);
  await db.exec("RESET ROLE; SET ROLE service_role;");
  for (const table of ["movimentacoes","reajustes_anuais","reajustes_historico"]) expect((await db.query(`SELECT id FROM public.${table}`)).rows).toHaveLength(1);
});