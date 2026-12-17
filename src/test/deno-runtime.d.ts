// Tipos mínimos para os testes Vitest que importam módulos executados no Deno.
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

declare module "npm:@supabase/supabase-js@2" {
  export const createClient: (...args: any[]) => any;
}
