import { criarHandler } from "../_shared/robo-retroativas.ts";
export const handler = criarHandler("robo-marcar-retroativa-cobrada", "POST");
if (import.meta.main) Deno.serve(handler);
