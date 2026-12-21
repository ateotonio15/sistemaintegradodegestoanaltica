// @vitest-environment node
import { afterAll, beforeAll, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite();
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('test.uid',true),'')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE FUNCTION public.has_role(u uuid,r text) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT true $$;`);
  await db.exec(readFileSync("drizzle/migrations/0101_assinatura_modelos.sql", "utf8"));
  await db.exec(readFileSync("drizzle/migrations/0162_assinatura_modelos_por_usuario.sql", "utf8"));
}, 30000);
afterAll(async () => db.close());
async function como(n: number, query: string) {
  await db.exec(`SET ROLE authenticated; SET test.uid='${uid(n)}'`);
  try { return await db.query(query); } finally { await db.exec("RESET ROLE"); }
}
it("cada usuário salva modelos com o mesmo formato sem compartilhar a posição", async () => {
  for (const n of [1, 2]) {
    const r = await como(n, "INSERT INTO assinatura_modelos(nome,impressao,pos_x,pos_y) VALUES ('Carta','igual',0.5,0.8) RETURNING criado_por");
    expect(r.rows).toEqual([{ criado_por: uid(n) }]);
    expect((await como(n, "SELECT criado_por FROM assinatura_modelos")).rows).toEqual([{ criado_por: uid(n) }]);
  }
});
it("não permite salvar em nome de outro usuário nem alterar seu modelo", async () => {
  await expect(como(1, `INSERT INTO assinatura_modelos(nome,impressao,pos_x,pos_y,criado_por) VALUES ('Outro','outra',0.5,0.8,'${uid(2)}')`)).rejects.toThrow(/row-level security/);
  expect((await como(1, `UPDATE assinatura_modelos SET nome='Invadido' WHERE criado_por='${uid(2)}' RETURNING id`)).rows).toEqual([]);
  expect((await como(2, "SELECT nome FROM assinatura_modelos")).rows).toEqual([{ nome: "Carta" }]);
});
it("permite posições com nomes diferentes no mesmo formato", async () => {
  await como(1, "INSERT INTO assinatura_modelos(nome,impressao,pos_x,pos_y) VALUES ('Segunda posição','igual',0.7,0.6)");
  expect((await como(1, "SELECT nome FROM assinatura_modelos ORDER BY nome")).rows).toEqual([{ nome: "Carta" }, { nome: "Segunda posição" }]);
});