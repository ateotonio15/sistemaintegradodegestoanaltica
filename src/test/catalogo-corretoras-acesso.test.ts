// @vitest-environment node
import { afterAll, beforeAll, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated; CREATE ROLE service_role; CREATE ROLE anon;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('test.uid',true),'')::uuid $$;
    CREATE TABLE profiles(user_id uuid, display_name text, username text);
    CREATE TABLE user_roles(user_id uuid, role text);
    CREATE TABLE empresa_usuarios(user_id uuid, papel text);
    CREATE TABLE corretora_usuarios(user_id uuid);
    GRANT SELECT ON empresa_usuarios,corretora_usuarios TO authenticated;
    CREATE FUNCTION public.has_role(u uuid,r text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=u AND role=r) $$;
    INSERT INTO profiles VALUES ('${uid(1)}','Cadastro','cadastro'),('${uid(2)}','Empresa','empresa'),('${uid(3)}','Corretora','corretora'),('${uid(4)}','Executiva','executiva'),('${uid(5)}','Admin','admin');
    INSERT INTO user_roles VALUES ('${uid(1)}','comum'),('${uid(2)}','comum'),('${uid(3)}','comum'),('${uid(4)}','executivo'),('${uid(5)}','admin');
    INSERT INTO empresa_usuarios VALUES ('${uid(2)}','admin_empresa');
    INSERT INTO corretora_usuarios VALUES ('${uid(3)}');
  `);
  await db.exec(readFileSync("drizzle/migrations/0160_responsaveis_cadastro_internos.sql", "utf8"));
  await db.exec(readFileSync("drizzle/migrations/0161_catalogo_corretoras.sql", "utf8"));
}, 30000);
afterAll(async () => { await db.close(); });
async function como(n: number, query: string) {
  await db.exec(`SET ROLE authenticated; SET test.uid='${uid(n)}'`);
  try { return await db.query(query); } finally { await db.exec("RESET ROLE"); }
}
it("Cadastro interno salva código e nome no catálogo compartilhado", async () => {
  const resultado = await como(1, "INSERT INTO catalogo_corretoras VALUES (987654,'CORRETORA TESTE') RETURNING codigo,nome");
  expect(resultado.rows).toEqual([{ codigo: 987654, nome: "CORRETORA TESTE" }]);
  expect((await como(4, "SELECT nome FROM catalogo_corretoras WHERE codigo=987654")).rows).toEqual([{ nome: "CORRETORA TESTE" }]);
});
it("Administrador pode cadastrar", async () => {
  expect((await como(5, "INSERT INTO catalogo_corretoras VALUES (987655,'ADMIN TESTE') RETURNING codigo")).rows).toEqual([{ codigo: 987655 }]);
});
it("o banco impede código já existente", async () => {
  await expect(como(1, "INSERT INTO catalogo_corretoras VALUES (223,'OUTRA')")).rejects.toThrow(/duplicate key/);
  expect((await como(1, "SELECT nome FROM catalogo_corretoras WHERE codigo=223")).rows).toEqual([{ nome: "IWR (HRS)" }]);
});
it("acessos de empresa e corretora não podem criar nem ler o catálogo interno", async () => {
  for (const n of [2, 3]) {
    await expect(como(n, `INSERT INTO catalogo_corretoras VALUES (${987660 + n},'EXTERNO')`)).rejects.toThrow(/row-level security/);
    expect((await como(n, "SELECT codigo FROM catalogo_corretoras")).rows).toEqual([]);
  }
});
it("Executiva consulta mas não cadastra", async () => {
  await expect(como(4, "INSERT INTO catalogo_corretoras VALUES (987670,'EXECUTIVA')")).rejects.toThrow(/row-level security/);
});