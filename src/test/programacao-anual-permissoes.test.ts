// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const USER_ID = "00000000-0000-0000-0000-000000000001";

describe("Programação Anual — persistência, permissões e concorrência", () => {
  const db = new PGlite();

  beforeAll(async () => {
    await db.exec(`
      CREATE ROLE authenticated;
      CREATE ROLE service_role;
      CREATE ROLE anon;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$
        SELECT NULLIF(current_setting('test.user_id', true), '')::uuid
      $$;
      CREATE TABLE public.profiles (user_id uuid PRIMARY KEY, display_name text, username text);
      CREATE TABLE public.user_roles (user_id uuid, role text);
      INSERT INTO public.profiles VALUES ('${USER_ID}', 'Júlia Aline Silva Oliveira', 'julia.aline');
      INSERT INTO public.user_roles VALUES ('${USER_ID}', 'enfermeira');
      CREATE FUNCTION public.has_role(u uuid, r text) RETURNS boolean
        LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
        SELECT current_setting('test.role', true) = r
      $$;
      CREATE FUNCTION public.has_any_role(u uuid) RETURNS boolean
        LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
        SELECT u IS NOT NULL AND COALESCE(current_setting('test.role', true), '') <> ''
      $$;
      GRANT USAGE ON SCHEMA auth TO authenticated;
    `);
    await db.exec(readFileSync(new URL("../../drizzle/migrations/0123_programacao_anual_palestras_editavel.sql", import.meta.url), "utf8"));
    await db.exec(readFileSync(new URL("../../drizzle/migrations/0124_programacao_anual_nome_completo.sql", import.meta.url), "utf8"));
    await db.exec(readFileSync(new URL("../../drizzle/migrations/0125_programacao_anual_versao_obrigatoria.sql", import.meta.url), "utf8"));
    await db.query("SELECT set_config('test.user_id', $1, false)", [USER_ID]);
    await db.exec("SET ROLE authenticated");
  });

  afterAll(async () => { await db.close(); });

  const perfil = async (role: string) => {
    await db.query("SELECT set_config('test.role', $1, false)", [role]);
  };

  const itemMes = async (secao: string, mes: number) => {
    const resultado = await db.query(
      "SELECT * FROM public.palestras_programacao_anual WHERE secao=$1 AND mes=$2",
      [secao, mes],
    );
    return resultado.rows[0] as any;
  };

  const payload = (item: any, overrides: Record<string, unknown> = {}) => [{
    id: item.id,
    versao: item.versao,
    titulo: item.titulo,
    tema: item.tema,
    descricao: item.descricao,
    cor_nome: item.cor_nome,
    cor_hex: item.cor_hex,
    ...overrides,
  }];

  it("preserva exatamente os 24 cartões atuais, incluindo datas móveis de cores e temas", async () => {
    await perfil("visualizacao");
    expect((await db.query("SELECT count(*)::int AS total FROM public.palestras_programacao_anual")).rows[0]).toEqual({ total: 24 });
    expect((await itemMes("gestantes", 1)).tema).toBe("Boas-vindas à gestação");
    expect((await itemMes("gestantes", 12)).tema).toBe("Primeiros socorros com o recém-nascido");
    expect((await itemMes("campanhas", 1)).cor_hex).toBe("#f8fafc");
    expect((await itemMes("campanhas", 12)).tema).toBe("Prevenção às IST's");
    expect((await itemMes("campanhas", 11)).cor_nome).toBe("Azul");
  });

  it("Admin, Visualização e Técnico em Enfermagem não conseguem salvar pela função", async () => {
    for (const role of ["admin", "visualizacao", "tec_enfermagem"]) {
      await perfil(role);
      const item = await itemMes("gestantes", 3);
      await expect(db.query(
        "SELECT * FROM public.salvar_programacao_anual(2026, $1::jsonb)",
        [JSON.stringify(payload(item, { tema: "Alteração indevida" }))],
      )).rejects.toThrow(/Somente o perfil Enfermeira/);
      expect((await itemMes("gestantes", 3)).tema).toBe("Importância do pré-natal");
    }
  });

  it("mesmo Enfermeira não altera a tabela ou o histórico por escrita direta", async () => {
    await perfil("enfermeira");
    await expect(db.query("UPDATE public.palestras_programacao_anual SET tema='Direto' WHERE mes=1")).rejects.toThrow(/permission denied/);
    await expect(db.query("UPDATE public.palestras_programacao_historico SET usuario_nome='Outro'")).rejects.toThrow(/permission denied/);
    await expect(db.query("DELETE FROM public.palestras_programacao_historico")).rejects.toThrow(/permission denied/);
  });

  it("Enfermeira salva tema, campanha e cor com nome completo e histórico anterior/atual", async () => {
    await perfil("enfermeira");
    const item = await itemMes("campanhas", 1);
    const resultado = await db.query(
      "SELECT * FROM public.salvar_programacao_anual(2026, $1::jsonb)",
      [JSON.stringify(payload(item, {
        titulo: "Janeiro Branco",
        tema: "Cuidado integral com a saúde mental",
        descricao: "Rodas de conversa e acolhimento.",
        cor_nome: "Verde",
        cor_hex: "#16A34A",
      }))],
    );
    expect(resultado.rows[0]).toMatchObject({
      versao: 2,
      titulo: "Janeiro Branco",
      tema: "Cuidado integral com a saúde mental",
      cor_hex: "#16a34a",
      atualizado_por_nome: "Júlia Aline Silva Oliveira",
    });
    const historico = await db.query("SELECT * FROM public.palestras_programacao_historico WHERE programacao_id=$1", [item.id]);
    expect(historico.rows).toHaveLength(1);
    expect(historico.rows[0]).toMatchObject({
      ano: 2026,
      secao: "campanhas",
      mes: 1,
      usuario_nome: "Júlia Aline Silva Oliveira",
      usuario_perfil: "enfermeira",
      antes: { titulo: "", tema: "Saúde Mental", descricao: "", cor_nome: "Branco", cor_hex: "#f8fafc" },
      depois: { titulo: "Janeiro Branco", tema: "Cuidado integral com a saúde mental", descricao: "Rodas de conversa e acolhimento.", cor_nome: "Verde", cor_hex: "#16a34a" },
    });
  });

  it("exige a versão do cartão mesmo quando a requisição vem de Enfermeira", async () => {
    await perfil("enfermeira");
    const item = await itemMes("gestantes", 4);
    const [semVersao] = payload(item, { tema: "Não pode salvar sem versão" }) as any[];
    delete semVersao.versao;
    await expect(db.query(
      "SELECT * FROM public.salvar_programacao_anual(2026, $1::jsonb)",
      [JSON.stringify([semVersao])],
    )).rejects.toThrow(/versão do cartão é obrigatória/);
    expect((await itemMes("gestantes", 4)).tema).toBe("Vacinação na gestação");
  });

  it("rejeita uma versão antiga sem sobrescrever a alteração mais recente nem duplicar o histórico", async () => {
    await perfil("enfermeira");
    const item = await itemMes("gestantes", 2);
    const primeira = payload(item, { tema: "Pré-natal atualizado pela primeira pessoa" });
    await db.query("SELECT * FROM public.salvar_programacao_anual(2026, $1::jsonb)", [JSON.stringify(primeira)]);
    await expect(db.query(
      "SELECT * FROM public.salvar_programacao_anual(2026, $1::jsonb)",
      [JSON.stringify(payload(item, { tema: "Versão antiga não pode vencer" }))],
    )).rejects.toThrow(/CONFLITO_VERSAO/);
    expect((await itemMes("gestantes", 2)).tema).toBe("Pré-natal atualizado pela primeira pessoa");
    expect((await db.query("SELECT count(*)::int AS total FROM public.palestras_programacao_historico WHERE programacao_id=$1", [item.id])).rows[0]).toEqual({ total: 1 });
  });
});
