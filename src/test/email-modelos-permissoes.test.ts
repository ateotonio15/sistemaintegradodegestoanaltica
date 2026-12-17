// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

describe("leitura de modelos para envio", () => {
  const db = new PGlite();
  beforeAll(async () => {
    await db.exec(`
      CREATE ROLE authenticated;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-0000-0000-000000000001'::uuid $$;
      CREATE FUNCTION public.has_role(u uuid, r text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.profile', true) = r $$;
      GRANT USAGE ON SCHEMA auth TO authenticated;
      CREATE TABLE public.email_modelos (id integer, status text);
      INSERT INTO public.email_modelos VALUES (1, 'ativo'), (2, 'inativo');
      GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_modelos TO authenticated;
      ALTER TABLE public.email_modelos ENABLE ROW LEVEL SECURITY;
      CREATE POLICY "Criar modelos" ON public.email_modelos FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'comum'));
      CREATE POLICY "Editar modelos" ON public.email_modelos FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'comum'));
    `);
    await db.exec(readFileSync(new URL("../../drizzle/migrations/0122_administradoras_leitura_modelos_ativos.sql", import.meta.url), "utf8"));
    await db.exec("SET ROLE authenticated");
  });
  afterAll(async () => { await db.close(); });
  const perfil = async (role: string) => { await db.query("SELECT set_config('test.profile', $1, false)", [role]); };
  it("Administradoras lê apenas modelos ativos", async () => {
    await perfil("administradoras");
    expect((await db.query("SELECT id FROM public.email_modelos ORDER BY id")).rows).toEqual([{ id: 1 }]);
  });
  it("Administradoras não cria nem edita modelos", async () => {
    await perfil("administradoras");
    await expect(db.query("INSERT INTO public.email_modelos VALUES (3, 'ativo')")).rejects.toThrow(/row-level security/);
    expect((await db.query("UPDATE public.email_modelos SET status='inativo' WHERE id=1 RETURNING id")).rows).toEqual([]);
    expect((await db.query("SELECT id FROM public.email_modelos")).rows).toEqual([{ id: 1 }]);
  });
  it("Admin e Cadastro continuam consultando ativos e inativos", async () => {
    for (const role of ["admin", "comum"]) {
      await perfil(role);
      expect((await db.query("SELECT id FROM public.email_modelos ORDER BY id")).rows).toEqual([{ id: 1 }, { id: 2 }]);
    }
  });
  it("não amplia leitura para Financeiro", async () => {
    await perfil("financeiro");
    expect((await db.query("SELECT id FROM public.email_modelos")).rows).toEqual([]);
  });
});