import { CalendarDays, MapPin } from 'lucide-react';
import { formatDateBR } from '@/lib/date-utils';
import type { ConviteConfig } from '@/lib/convite-config';

export function ConviteDetalhes({ config }: { config: ConviteConfig }) {
 return <div className="space-y-3 text-sm">
  {config.mensagem && <p className="whitespace-pre-wrap break-words text-muted-foreground">{config.mensagem}</p>}
  {config.dia_evento && <p className="flex items-start gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary"/><span><strong>Dia:</strong> {formatDateBR(config.dia_evento)}</span></p>}
  {config.local_evento && <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary"/><span className="whitespace-pre-wrap break-words"><strong>Local:</strong> {config.local_evento}</span></p>}
 </div>;
}