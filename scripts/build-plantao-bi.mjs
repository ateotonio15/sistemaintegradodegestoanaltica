import { build } from 'esbuild';
await build({entryPoints:['src/lib/plantao-bi/server-entry.ts'],outfile:'supabase/functions/_shared/plantao-bi.generated.js',bundle:true,format:'esm',platform:'neutral',target:'es2022'});
