// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

describe("triagens individuais do Executivo", () => {
  const db = new PGlite();
  const uid = "00000000-0000-0000-0000-000000000001";
  beforeAll(async () => {
    await db.exec(`
      CREATE ROLE authenticated;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${uid}'::uuid $$;
      CREATE TYPE public.app_role AS ENUM ('admin','diretora','enfermeira','tec_enfermagem','executivo','executivo_externo','comum','financeiro');
      CREATE FUNCTION public.has_role(u uuid, r public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.profile', true) = r::text $$;
      CREATE TABLE public.empresas (id uuid, executiva_user_id uuid);
      INSERT INTO public.empresas VALUES ('00000000-0000-0000-0000-000000000010','${uid}'), ('00000000-0000-0000-0000-000000000020','00000000-0000-0000-0000-000000000002'), ('00000000-0000-0000-0000-000000000030',NULL);
      CREATE TABLE public.triagens (id integer, empresa_id uuid, created_by uuid, acao_id uuid);
      INSERT INTO public.triagens VALUES (1,'00000000-0000-0000-0000-000000000010',NULL,NULL), (2,'00000000-0000-0000-0000-000000000020','${uid}',NULL), (3,'00000000-0000-0000-0000-000000000030',NULL,NULL);
      GRANT USAGE ON SCHEMA auth TO authenticated;
      GRANT SELECT, INSERT, UPDATE, DELETE ON public.triagens TO authenticated;
      ALTER TABLE public.triagens ENABLE ROW LEVEL SECURITY;
    `);
    await db.exec(readFileSync(new URL("../../drizzle/migrations/0132_triagens_leitura_executivo_vinculado.sql", import.meta.url), "utf8"));
    await db.exec(`CREATE POLICY triagens_select ON public.triagens FOR SELECT TO authenticated USING (public.can_access_triagem_row(auth.uid(),empresa_id,created_by,acao_id)); SET ROLE authenticated;`);
  });
  afterAll(async () => { await db.close(); });
  const perfil = async (role: string) => { await db.query("SELECT set_config('test.profile',$1,false)", [role]); };
  it("Executivo lê somente a empresa pela qual é responsável, mesmo tendo criado outra triagem", async () => {
    await perfil("executivo");
    expect((await db.query("SELECT id FROM public.triagens ORDER BY id")).rows).toEqual([{ id: 1 }]);
  });
  it("leitura não permite cadastrar, alterar ou excluir", async () => {
    await perfil("executivo");
    await expect(db.query("INSERT INTO public.triagens(id) VALUES (4)")).rejects.toThrow(/row-level security/);
    expect((await db.query("UPDATE public.triagens SET id=4 WHERE id=1 RETURNING id")).rows).toEqual([]);
    expect((await db.query("DELETE FROM public.triagens WHERE id=1 RETURNING id")).rows).toEqual([]);
  });
  it("preserva leitura de Admin, Diretora e Enfermagem", async () => {
    for (const role of ["admin","diretora","enfermeira","tec_enfermagem"]) {
      await perfil(role);
      expect((await db.query("SELECT count(*)::int AS total FROM public.triagens")).rows).toEqual([{ total: 3 }]);
    }
  });
  it("não libera dados individuais para Executivo Externo, Cadastro ou Financeiro", async () => {
    for (const role of ["executivo_externo","comum","financeiro"]) {
      await perfil(role);
      expect((await db.query("SELECT id FROM public.triagens")).rows).toEqual([]);
    }
  });
});