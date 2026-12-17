import { z } from 'zod';
export const PERFIS_CONVITE = {
 admin: 'Administrador', comum: 'Cadastro', executivo: 'Executivo', executivo_externo: 'Executivo externo',
 visualizacao: 'Visualização', enfermeira: 'Enfermeira', financeiro: 'Financeiro', diretora: 'Diretoria',
 vendas: 'Vendas', administradoras: 'Administradoras', coordenadora: 'Coordenadora', diretora_saude: 'Diretora de Saúde',
 admin_interno: 'Administrador interno', tec_enfermagem: 'Técnico de Enfermagem',
} as const;
export const conviteSchema = z.object({
 id: z.literal(true), ativo: z.boolean(), titulo: z.string().trim().min(1).max(160), mensagem: z.string().max(500),
 dia_evento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(), local_evento: z.string().trim().max(300).optional(),
 inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
 perfis: z.array(z.enum(Object.keys(PERFIS_CONVITE) as [keyof typeof PERFIS_CONVITE, ...(keyof typeof PERFIS_CONVITE)[]])),
 avatar: z.enum(['elfo', 'megafone', 'imagem']), imagem_path: z.string().nullable(), avatar_path: z.string().nullable(),
}).refine(c => c.fim >= c.inicio, 'A data final deve ser igual ou posterior à inicial.')
.refine(c => c.avatar !== 'imagem' || !!c.avatar_path, 'Selecione a imagem do avatar.')
.refine(c => !c.ativo || c.perfis.length > 0, 'Selecione pelo menos um perfil.');
export type ConviteConfig = z.infer<typeof conviteSchema>;
export function conviteVisivel(config: ConviteConfig | null | undefined, role: string | null | undefined, agora = new Date()) {
 if (!config || !role || !config.ativo) return false;
 const partes = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Manaus', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(agora);
 const valor = (tipo: string) => partes.find(p => p.type === tipo)?.value ?? '';
 const dia = `${valor('year')}-${valor('month')}-${valor('day')}`;
 return dia >= config.inicio && dia <= config.fim && config.perfis.some(p => p === role);
}
