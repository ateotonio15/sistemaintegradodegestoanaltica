import { beforeEach,expect,it,vi } from "vitest";
import { renderHook,waitFor } from "@testing-library/react";
const mock = vi.hoisted(() => ({ auth: { user: {id:"test"} as {id:string} | null,isAdmin:false,isFinanceiro:false },rpc:vi.fn(),invalidate:vi.fn() }));
vi.mock("@/hooks/useAuth",() => ({useAuth:() => mock.auth}));
vi.mock("@/integrations/supabase/client",() => ({supabase:{rpc:mock.rpc}}));
vi.mock("@tanstack/react-query",() => ({useQueryClient:() => ({invalidateQueries:mock.invalidate})}));
import { useAtivarContratosPendentes } from "@/hooks/useAtivarContratosPendentes";
beforeEach(() => {vi.clearAllMocks();mock.auth={user:{id:"test"},isAdmin:false,isFinanceiro:false};mock.rpc.mockResolvedValue({data:1,error:null});});
it("não chama ativação para outros perfis nem sem sessão",() => {
  const {rerender}=renderHook(() => useAtivarContratosPendentes());
  expect(mock.rpc).not.toHaveBeenCalled();
  mock.auth.user=null;mock.auth.isAdmin=true;rerender();
  expect(mock.rpc).not.toHaveBeenCalled();
});
for (const role of ["isAdmin","isFinanceiro"] as const) {
  it(`ativa apenas uma vez após carregar o perfil ${role}`,async () => {
    const {rerender}=renderHook(() => useAtivarContratosPendentes());
    expect(mock.rpc).not.toHaveBeenCalled();
    mock.auth[role]=true;rerender();
    await waitFor(() => expect(mock.invalidate).toHaveBeenCalled());
    rerender();expect(mock.rpc).toHaveBeenCalledTimes(1);
  });
}