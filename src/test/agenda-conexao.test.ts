import { beforeEach, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));
import { lerModoAgenda } from "@/lib/agendaCirurgicaApi";
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
it("sem chave usa a consulta autenticada por padrão", () => {
  expect(lerModoAgenda()).toBe("servidor");
  localStorage.setItem("agenda_cirurgica_modo", "direto");
  expect(lerModoAgenda()).toBe("servidor");
});
it("preserva o modo direto explicitamente configurado com chave de sessão", () => {
  localStorage.setItem("agenda_cirurgica_modo", "direto");
  sessionStorage.setItem("agenda_cirurgica_api_key", "chave-ficticia-de-teste");
  expect(lerModoAgenda()).toBe("direto");
});