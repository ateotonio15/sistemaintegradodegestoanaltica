// @vitest-environment node
import { it,expect } from 'vitest';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
it('pacote de regras do servidor coincide com as regras testadas do cliente',async()=>{const r=await build({entryPoints:['src/lib/plantao-bi/server-entry.ts'],outfile:'supabase/functions/_shared/plantao-bi.generated.js',write:false,bundle:true,format:'esm',platform:'neutral',target:'es2022'});expect(r.outputFiles?.[0].text).toBe(readFileSync('supabase/functions/_shared/plantao-bi.generated.js','utf8'));});
