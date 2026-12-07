import { describe, expect, it } from 'vitest';
import { conviteSchema, conviteVisivel, type ConviteConfig } from '@/lib/convite-config';
const convite: ConviteConfig = { id: true, ativo: true, titulo: 'Confraternização de Final de Ano', mensagem: 'Convite', inicio: '2026-12-01', fim: '2026-12-07', perfis: ['comum', 'executivo', 'executivo_externo'], avatar: 'elfo', imagem_path: null, avatar_path: null };
describe('período e público dos convites', () => {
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
