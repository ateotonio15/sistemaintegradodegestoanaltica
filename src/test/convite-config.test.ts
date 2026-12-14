import { describe, expect, it } from 'vitest';
import { conviteSchema, conviteVisivel, type ConviteConfig } from '@/lib/convite-config';
const convite: ConviteConfig = { id: true, ativo: true, titulo: 'Confraternização de Final de Ano', mensagem: 'Convite', inicio: '2026-12-01', fim: '2026-12-07', perfis: ['comum', 'executivo', 'executivo_externo'], avatar: 'elfo', imagem_path: null, avatar_path: null };
describe('período e público dos convites', () => {
 it('guarda texto, dia e local sem mudar o período de exibição', () => {
 const config = conviteSchema.parse({ ...convite, mensagem: 'Esperamos vocês!\nVenham celebrar.', dia_evento: '2026-12-18', local_evento: 'Quadra da escola de samba' });
 expect(config.mensagem).toBe('Esperamos vocês!\nVenham celebrar.');
 expect(config.dia_evento).toBe('2026-12-18');
 expect(config.local_evento).toBe('Quadra da escola de samba');
 expect(conviteVisivel(config, 'comum', new Date('2026-12-07T12:00:00Z'))).toBe(true);
 expect(conviteVisivel(config, 'comum', new Date('2026-12-18T12:00:00Z'))).toBe(false);
 });
 it('permite convite sem dia e sem local', () => {
 expect(conviteSchema.safeParse({ ...convite, dia_evento: null, local_evento: '' }).success).toBe(true);
 });
 it('mantém o convite até o último segundo de 07/12 em Manaus', () => {
 expect(conviteVisivel(convite, 'comum', new Date('2026-12-08T03:59:59Z'))).toBe(true);
 expect(conviteVisivel(convite, 'comum', new Date('2026-12-08T04:00:00Z'))).toBe(false);
 });
 it('permite outro período futuro sem reaproveitar o encerramento antigo', () => {
 const futuro = { ...convite, inicio: '2027-01-10', fim: '2027-01-12' };
 expect(conviteVisivel(futuro, 'executivo', new Date('2027-01-09T12:00:00Z'))).toBe(false);
 expect(conviteVisivel(futuro, 'executivo', new Date('2027-01-10T12:00:00Z'))).toBe(true);
 });
 it('respeita somente os perfis escolhidos', () => {
 const config = { ...convite, perfis: ['financeiro'] as ConviteConfig['perfis'] };
 expect(conviteVisivel(config, 'financeiro', new Date('2026-12-07T22:00:00Z'))).toBe(true);
 expect(conviteVisivel(config, 'comum', new Date('2026-12-07T22:00:00Z'))).toBe(false);
 });
 it('desligar o convite impede exibição', () => {
 expect(conviteVisivel({ ...convite, ativo: false }, 'comum', new Date('2026-12-07T22:00:00Z'))).toBe(false);
 });
 it('exige imagem para o avatar personalizado', () => {
 expect(conviteSchema.safeParse({ ...convite, avatar: 'imagem' }).success).toBe(false);
 expect(conviteSchema.safeParse({ ...convite, avatar: 'imagem', avatar_path: 'avatar/teste.png' }).success).toBe(true);
 });
 it('não permite período invertido ou convite ativo sem perfis', () => {
 expect(conviteSchema.safeParse({ ...convite, fim: '2026-11-30' }).success).toBe(false);
 expect(conviteSchema.safeParse({ ...convite, perfis: [] }).success).toBe(false);
 });
});
