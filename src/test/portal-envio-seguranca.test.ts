// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ smtp: vi.fn(), insert: vi.fn(), remove: vi.fn(), clients: vi.fn(), cc: "" }));
vi.mock("npm:@supabase/supabase-js@2", () => ({ createClient: mock.clients }));
vi.mock("npm:@supabase/supabase-js@2/cors", () => ({ corsHeaders: { "Access-Control-Allow-Origin": "*" } }));
vi.mock("npm:zod@3", async () => ({ z: (await import("zod")).z }));
vi.mock("../../supabase/functions/_shared/smtp.ts", () => ({ enviarSmtp: mock.smtp }));
let handler: (req: Request) => Promise<Response>;
const uid = "00000000-0000-4000-8000-000000000001";
const empresaId = "00000000-0000-4000-8000-000000000002";
beforeEach(async () => {
  vi.clearAllMocks();
  mock.cc = "";
  vi.stubGlobal("Deno", { env: { get: () => "https://example.test" }, serve: vi.fn() });
  mock.smtp.mockResolvedValue(undefined);
  const tables: Record<string, unknown> = {
    user_roles: [{ role: "comum" }],
    portal_acessos: { id: "acesso", usuario: "rh.empresa", senha_inicial: "teste", email_destino: "destino@empresa.test", get cc() { return mock.cc; } },
    empresas: { id: empresaId, nome: "Empresa", codigo_contrato: "673", status_empresa: "Ativa", email_empresa: "fallback@empresa.test" },
    movimentacao_relatorios: [{ destinatarios: "movimentacoes@empresa.test" }],
    config_email_remetente_usuario: null, config_email_relatorios: null,
    email_rastreamentos: { id: "rastreio" },
    grupos_financeiros_contratos: [],
  };
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: uid } } }) },
    storage: { from: () => ({ download: async () => ({ data: new Blob(["%PDF-1"]), error: null }) }) },
    from: (table: string) => {
      const result = () => ({ data: tables[table], error: null });
      const q: any = { then: (resolve: any) => Promise.resolve(result()).then(resolve) };
      for (const name of ["select", "eq", "neq", "order", "limit", "update", "in"]) q[name] = () => q;
      q.insert = (row: unknown) => { mock.insert(table, row); return q; };
      q.delete = () => { mock.remove(table); return q; };
      q.single = q.maybeSingle = async () => result();
      return q;
    },
  };
  mock.clients.mockReturnValue(client);
  const path = "../../supabase/functions/enviar-acesso-portal/index.ts";
  handler = (await import(/* @vite-ignore */ path)).handler;
});
const request = (anexos: unknown[] = []) => new Request("https://example.test", { method: "POST", headers: { Authorization: "Bearer test", "Content-Type": "application/json" }, body: JSON.stringify({ empresa_id: empresaId, assunto: "Assunto livre", corpo: "Mensagem livre para a empresa.", fechamento: "Fechamento livre", anexos }) });
it("grava a identidade autenticada e preserva texto e destinatário explícito", async () => {
  expect((await handler(request())).status).toBe(200);
  expect(mock.insert).toHaveBeenCalledWith("email_rastreamentos", expect.objectContaining({ user_id: uid, empresa_id: empresaId }));
  expect(mock.smtp).toHaveBeenCalledWith(expect.objectContaining({ para: ["destino@empresa.test"], assunto: "Assunto livre", texto: expect.stringContaining("Mensagem livre para a empresa.") }));
});
it("não expõe erro SMTP e elimina o rastreio da tentativa falha", async () => {
  mock.smtp.mockRejectedValue(new Error("SMTP credencial e host privados"));
  const response = await handler(request());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ error: "Não foi possível enviar o e-mail. Tente novamente mais tarde." });
  expect(mock.remove).toHaveBeenCalledWith("email_rastreamentos");
});
it("recusa Word antes de chamar SMTP", async () => {
  const response = await handler(request([{ nome: "layout.docx", base64: btoa("PK arquivo") }]));
  expect(response.status).toBe(400);
  expect(mock.smtp).not.toHaveBeenCalled();
  expect(mock.insert).not.toHaveBeenCalled();
});
it("envia a cópia salva sem duplicar endereços nem o destinatário principal", async () => {
  mock.cc = "COPIA@empresa.test; copia@empresa.test, destino@empresa.test\nsegunda@empresa.test";
  expect((await handler(request())).status).toBe(200);
  expect(mock.smtp).toHaveBeenCalledWith(expect.objectContaining({ para: ["destino@empresa.test"], cc: ["copia@empresa.test", "segunda@empresa.test"] }));
});
it("mantém o envio sem cópia quando o campo está vazio", async () => {
  await handler(request());
  expect(mock.smtp).toHaveBeenCalledWith(expect.objectContaining({ cc: [] }));
});
it("recusa Cc inválido antes de enviar qualquer mensagem", async () => {
  mock.cc = "copia@empresa.test, invalido";
  const response = await handler(request());
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: 'Informe um e-mail válido em "Com cópia (Cc)".' });
  expect(mock.smtp).not.toHaveBeenCalled();
});