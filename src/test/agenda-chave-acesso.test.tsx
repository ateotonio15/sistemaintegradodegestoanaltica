import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));

import { ChaveAgendaDialog } from "@/components/agenda/ChaveAgendaDialog";
import { lerModoAgenda, salvarChaveDireta, salvarModoAgenda, temChaveAgenda } from "@/lib/agendaCirurgicaApi";

const CHAVE = "agenda_cirurgica_api_key";
const MODO = "agenda_cirurgica_modo";

const abrir = () => {
  const qc = new QueryClient();
  const spy = vi.spyOn(qc, "invalidateQueries");
  render(
    <QueryClientProvider client={qc}>
      <ChaveAgendaDialog open onOpenChange={() => {}} />
    </QueryClientProvider>,
  );
  return spy;
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

it("guarda a chave apenas na sessão do navegador", () => {
  expect(temChaveAgenda()).toBe(false);
  salvarChaveDireta("chave-ficticia-de-teste");
  expect(sessionStorage.getItem(CHAVE)).toBe("chave-ficticia-de-teste");
  expect(localStorage.getItem(CHAVE)).toBeNull();
  expect(temChaveAgenda()).toBe(true);
});

it("só usa o modo direto com a chave informada", () => {
  salvarModoAgenda("direto");
  expect(lerModoAgenda()).toBe("servidor");
  salvarChaveDireta("chave-ficticia-de-teste");
  expect(lerModoAgenda()).toBe("direto");
  salvarChaveDireta("");
  expect(lerModoAgenda()).toBe("servidor");
});

it("informar a chave na janela grava na sessão e refaz as consultas", async () => {
  const spy = abrir();
  fireEvent.change(screen.getByLabelText("Chave de acesso da agenda cirúrgica"), {
    target: { value: "chave-ficticia-de-teste" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Usar nesta sessão" }));
  await waitFor(() => expect(sessionStorage.getItem(CHAVE)).toBe("chave-ficticia-de-teste"));
  expect(localStorage.getItem(CHAVE)).toBeNull();
  expect(localStorage.getItem(MODO)).toBe("direto");
  expect(spy).toHaveBeenCalled();
});

it("remover a chave volta para a consulta pelo servidor", async () => {
  salvarChaveDireta("chave-ficticia-de-teste");
  salvarModoAgenda("direto");
  abrir();
  fireEvent.click(screen.getByRole("button", { name: "Remover chave" }));
  await waitFor(() => expect(sessionStorage.getItem(CHAVE)).toBeNull());
  expect(lerModoAgenda()).toBe("servidor");
});
