import { criarHandler } from "../_shared/robo-retroativas.ts";
export const handler = criarHandler("robo-listar-retroativas", "GET");
if (import.meta.main) Deno.serve(handler);
